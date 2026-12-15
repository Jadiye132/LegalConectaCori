using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public class ArchivoSala
{
    public int Id { get; set; }
    public int CasoId { get; set; }

    [MaxLength(150)]
    public string Nombre { get; set; } = "";

    [MaxLength(60)]
    public string Mime { get; set; } = "";
    public byte[] Datos { get; set; } = [];
}

public class Cuota
{
    public int Id { get; set; }
    public int CasoId { get; set; }
    public int Orden { get; set; }

    [MaxLength(90)]
    public string Concepto { get; set; } = "";

    [Precision(12, 2)]
    public decimal Importe { get; set; }
    public int QrId { get; set; }
    public int? ReciboId { get; set; }
    public DateTime? Enviada { get; set; }
    public DateTime? Confirmada { get; set; }

    [MaxLength(250)]
    public string Observacion { get; set; } = "";
}

public static class Colaboracion
{
    public static async Task<Caso> Acceso(Datos d, ClaimsPrincipal u, int id, bool escribir = false)
    {
        var c = await Casos.Leer(id, d, u);
        Exigir(
            c.Estado is "Aceptado" or "En curso" || (!escribir && c.Estado == "Finalizado"),
            "El chat se habilita al aceptar la solicitud. Al finalizar se conserva el historial.",
            409
        );
        return c;
    }

    static string Formato(byte[] b, string ext)
    {
        var s = b.AsSpan();
        if (ext == ".png" && s.StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }))
            return "image/png";
        if (ext is ".jpg" or ".jpeg" && s.StartsWith(new byte[] { 255, 216, 255 }))
            return "image/jpeg";
        if (
            ext == ".webp"
            && s.Length >= 12
            && s.StartsWith("RIFF"u8)
            && s[8..].StartsWith("WEBP"u8)
        )
            return "image/webp";
        if (ext == ".pdf" && s.StartsWith("%PDF-"u8))
            return "application/pdf";
        if (
            ext == ".wav"
            && s.Length >= 12
            && s.StartsWith("RIFF"u8)
            && s[8..].StartsWith("WAVE"u8)
        )
            return "audio/wav";
        if (ext is ".ogg" or ".oga" or ".opus" && s.StartsWith("OggS"u8))
            return "audio/ogg";
        if (
            ext == ".mp3"
            && (s.StartsWith("ID3"u8) || (b.Length > 1 && b[0] == 255 && (b[1] & 224) == 224))
        )
            return "audio/mpeg";
        if (ext is ".weba" or ".webm" && s.StartsWith(new byte[] { 26, 69, 223, 163 }))
            return ext == ".weba" ? "audio/webm" : "video/webm";
        if (ext is ".m4a" or ".mp4" && s.Length > 12 && s[4..].StartsWith("ftyp"u8))
            return ext == ".m4a" ? "audio/mp4" : "video/mp4";
        if (ext == ".txt" && !s.Contains((byte)0))
            return "text/plain";
        throw new Regla(
            "Formato no admitido. Usa JPG, PNG, WebP, PDF, TXT, MP3, WAV, OGG, M4A, MP4 o WebM."
        );
    }

    static async Task<ArchivoSala> Archivo(
        IFormFile? f,
        int caso,
        bool imagen = false,
        bool recibo = false
    )
    {
        if (f == null || f.Length is <= 0 or > 20 * 1024 * 1024)
            throw new Regla("Elige un archivo de hasta 20 MB.");
        var nombre = Texto(Path.GetFileName(f.FileName.Replace('\\', '/')), 150);
        using var ms = new MemoryStream();
        await f.CopyToAsync(ms);
        var bytes = ms.ToArray();
        var mime = Formato(bytes, Path.GetExtension(nombre).ToLowerInvariant());
        if (mime == "video/webm" && f.ContentType.StartsWith("audio/webm"))
            mime = "audio/webm";
        Exigir(!imagen || mime.StartsWith("image/"), "El QR debe ser una imagen JPG, PNG o WebP.");
        Exigir(
            !recibo || mime.StartsWith("image/") || mime == "application/pdf",
            "Usa una imagen o PDF para el comprobante."
        );
        return new ArchivoSala
        {
            Nombre = nombre,
            CasoId = caso,
            Datos = bytes,
            Mime = mime,
        };
    }

    public static void Map(RouteGroupBuilder api)
    {
        var g = api.MapGroup("/casos/{id:int}/sala")
            .RequireAuthorization(p => p.RequireRole("Cliente", "Abogado"));
        api.MapGet("/chats", async (Datos d, ClaimsPrincipal u) =>
            {
                var uid = u.Id();
                var hilos = await d.Set<Caso>()
                    .Where(c =>
                        (c.ClienteId == uid || c.Ficha.PersonaId == uid)
                        && (
                            c.Estado == "Aceptado"
                            || c.Estado == "En curso"
                            || c.Estado == "Finalizado"
                        )
                    )
                    .Select(c => new
                    {
                        c.Id,
                        c.Asunto,
                        c.Estado,
                        nombre = c.ClienteId == uid ? c.Ficha.Nombre : c.Cliente.Nombre,
                        nuevos = d.Set<Mensaje>()
                            .Count(m =>
                                m.CasoId == c.Id
                                && m.AutorId != uid
                                && m.Id > (c.ClienteId == uid ? c.ClienteLeido : c.AbogadoLeido)
                            ),
                        ultimo = d.Set<Mensaje>()
                            .Where(m => m.CasoId == c.Id)
                            .OrderByDescending(m => m.Id)
                            .Select(m => new
                            {
                                m.Id,
                                m.AutorId,
                                m.Texto,
                                m.Fecha,
                                m.VideoLlamada,
                                m.Segundos,
                                archivo = m.Archivo == null ? null : m.Archivo.Nombre,
                            })
                            .FirstOrDefault(),
                    })
                    .ToListAsync();
                return hilos.OrderByDescending(h => h.ultimo?.Id ?? 0).ThenByDescending(h => h.Id);
            })
            .RequireAuthorization(p => p.RequireRole("Cliente", "Abogado"));
        g.MapPost("/leido/{hasta:int}", async (int id, int hasta, Datos d, ClaimsPrincipal u) =>
        {
            var c = await Acceso(d, u, id);
            Exigir(
                await d.Set<Mensaje>().AnyAsync(m => m.CasoId == id && m.Id == hasta),
                "Mensaje no disponible.",
                404
            );
            if (c.ClienteId == u.Id())
                c.ClienteLeido = Math.Max(c.ClienteLeido, hasta);
            else
                c.AbogadoLeido = Math.Max(c.AbogadoLeido, hasta);
            return Results.NoContent();
        });
        g.MapGet("", async (int id, int? desde, Datos d, ClaimsPrincipal u) =>
        {
            var c = await Acceso(d, u, id);
            var mensajes = await d.Set<Mensaje>()
                .Where(m => m.CasoId == id && m.Id > (desde ?? 0))
                .OrderBy(m => m.Id)
                .Take(100)
                .Select(m => new
                {
                    m.Id,
                    m.Texto,
                    m.Fecha,
                    m.AutorId,
                    m.VideoLlamada,
                    m.Segundos,
                    autor = m.Autor.Nombre,
                    archivo = m.Archivo == null
                        ? null
                        : new
                        {
                            m.Archivo.Id,
                            m.Archivo.Nombre,
                            m.Archivo.Mime,
                        },
                })
                .ToListAsync();
            return new
            {
                c.Asunto,
                leidoPorOtro = c.ClienteId == u.Id() ? c.AbogadoLeido : c.ClienteLeido,
                c.Estado,
                esAbogado = c.Ficha.PersonaId == u.Id(),
                interlocutor = c.ClienteId == u.Id() ? c.Ficha.Nombre : c.Cliente.Nombre,
                mensajes,
            };
        });
        g.MapPost("/archivo", async (int id, HttpRequest req, Datos d, ClaimsPrincipal u) =>
        {
            var c = await Acceso(d, u, id, true);
            var limite =
                req.HttpContext.Features.Get<Microsoft.AspNetCore.Http.Features.IHttpMaxRequestBodySizeFeature>();
            if (limite is { IsReadOnly: false })
                limite.MaxRequestBodySize = 201L * 1024 * 1024;
            var form = await req.ReadFormAsync();
            var archivos = form.Files.GetFiles("archivo");
            Exigir(
                archivos.Count is >= 1 and <= 10 && archivos.Count == form.Files.Count,
                "Selecciona entre 1 y 10 archivos."
            );
            var texto = Texto(form["texto"], 2000, false);
            foreach (var f in archivos)
            {
                d.Add(
                    new Mensaje
                    {
                        CasoId = id,
                        AutorId = u.Id(),
                        Archivo = await Archivo(f, id),
                        Texto = texto,
                    }
                );
                texto = "";
            }
            d.Avisar(
                c.ClienteId == u.Id() ? c.Ficha.PersonaId : c.ClienteId,
                $"Archivo compartido en el caso #{id}."
            );
            return Results.NoContent();
        });
        g.MapGet(
            "/archivos/{archivo:int}",
            async (int id, int archivo, bool? descargar, Datos d, ClaimsPrincipal u) =>
            {
                await Acceso(d, u, id);
                var f = await d.Set<ArchivoSala>()
                    .AsNoTracking()
                    .SingleOrDefaultAsync(x => x.Id == archivo && x.CasoId == id)
                    ?? throw new Regla("Archivo no disponible.", 404);
                return Results.File(
                    f.Datos,
                    f.Mime,
                    descargar == true || f.Mime == "text/plain" ? f.Nombre : null,
                    enableRangeProcessing: true
                );
            }
        );
        g.MapGet("/pagos", async (int id, Datos d, ClaimsPrincipal u) =>
        {
            await Acceso(d, u, id);
            return await d.Set<Cuota>()
                .Where(q => q.CasoId == id)
                .OrderBy(q => q.Orden)
                .ToListAsync();
        });
        g.MapPost("/plan", async (int id, HttpRequest req, Datos d, ClaimsPrincipal u) =>
        {
            var c = await Acceso(d, u, id, true);
            Exigir(c.Ficha.PersonaId == u.Id(), "Solo el abogado puede proponer el plan.", 403);
            Exigir(!await d.Set<Cuota>().AnyAsync(q => q.CasoId == id), "El plan ya existe.", 409);
            var f = await req.ReadFormAsync();
            var conceptos = f["concepto"];
            var importes = f["importe"];
            Exigir(
                conceptos.Count is >= 1 and <= 12 && conceptos.Count == importes.Count,
                "Incluye entre 1 y 12 cuotas."
            );
            // One QR may be reused when the lawyer charges every stage to the same account.
            var principal = await Archivo(f.Files.GetFile("qr"), id, imagen: true);
            d.Add(principal);
            await d.SaveChangesAsync();
            for (var i = 0; i < conceptos.Count; i++)
            {
                Exigir(
                    decimal.TryParse(
                        importes[i],
                        System.Globalization.NumberStyles.AllowDecimalPoint,
                        System.Globalization.CultureInfo.InvariantCulture,
                        out var importe
                    )
                        && importe > 0
                        && importe <= 99999999
                        && decimal.Round(importe, 2) == importe,
                    "Cada importe debe ser positivo, con hasta dos decimales."
                );
                var qr = principal;
                if (f.Files.GetFile($"qr{i}") is { } otro)
                {
                    qr = await Archivo(otro, id, imagen: true);
                    d.Add(qr);
                    await d.SaveChangesAsync();
                }
                d.Add(
                    new Cuota
                    {
                        CasoId = id,
                        Orden = i + 1,
                        Concepto = Texto(conceptos[i], 90),
                        Importe = importe,
                        QrId = qr.Id,
                    }
                );
            }
            d.Avisar(c.ClienteId, $"Plan de pagos disponible en el caso #{id}.");
            return Results.NoContent();
        });
        g.MapPost(
            "/pagos/{cuota:int}/{accion}",
            async (int id, int cuota, string accion, HttpRequest req, ClaimsPrincipal u, Datos d) =>
            {
                var c = await Acceso(d, u, id);
                var q = await d.Set<Cuota>()
                    .SingleOrDefaultAsync(x => x.Id == cuota && x.CasoId == id)
                    ?? throw new Regla("Cuota no disponible.", 404);
                Exigir(q.Confirmada == null, "La cuota ya fue confirmada.", 409);
                if (accion == "comprobante")
                {
                    Exigir(
                        c.ClienteId == u.Id(),
                        "Solo el cliente puede enviar el comprobante.",
                        403
                    );
                    Exigir(
                        q.ReciboId == null
                            && !await d.Set<Cuota>()
                                .AnyAsync(x =>
                                    x.CasoId == id && x.Orden < q.Orden && x.Confirmada == null
                                ),
                        "Espera la confirmación de la cuota anterior o la revisión del comprobante.",
                        409
                    );
                    var archivo = await Archivo(
                        (await req.ReadFormAsync()).Files.GetFile("archivo"),
                        id,
                        recibo: true
                    );
                    d.Add(archivo);
                    await d.SaveChangesAsync();
                    q.ReciboId = archivo.Id;
                    q.Enviada = DateTime.UtcNow;
                    q.Observacion = "";
                    d.Avisar(c.Ficha.PersonaId, $"Comprobante recibido para el caso #{id}.");
                }
                else
                {
                    Exigir(
                        c.Ficha.PersonaId == u.Id(),
                        "Solo el abogado puede revisar un pago.",
                        403
                    );
                    Exigir(
                        q.ReciboId != null && accion is "confirmar" or "devolver",
                        "No hay un comprobante por revisar.",
                        409
                    );
                    if (accion == "confirmar")
                        q.Confirmada = DateTime.UtcNow;
                    else
                    {
                        q.Observacion = Texto((await req.ReadFormAsync())["motivo"], 250);
                        var anterior = q.ReciboId;
                        q.ReciboId = null;
                        q.Enviada = null;
                        await d.SaveChangesAsync();
                        await d.Set<ArchivoSala>()
                            .Where(a => a.Id == anterior && a.CasoId == id)
                            .ExecuteDeleteAsync();
                    }
                    d.Avisar(c.ClienteId, $"Comprobante revisado en el caso #{id}.");
                }
                return Results.NoContent();
            }
        );
    }
}
