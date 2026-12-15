using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public record Formacion(
    string Titulo,
    string Universidad,
    string Pais,
    DateOnly? Inicio,
    DateOnly? Fin,
    int? RespaldoId = null
);

public record Trabajo(
    string Institucion,
    string Cargo,
    DateOnly? Inicio,
    DateOnly? Fin,
    bool Actualmente,
    string Funciones,
    string Areas
);

public record SolicitudFicha(
    string Nombre,
    string Telefono,
    string Ciudad,
    string Departamento,
    string Direccion,
    string Matricula,
    string Entidad,
    int Anios,
    string Presentacion,
    string Idiomas,
    string Modalidad,
    string Horarios,
    bool Disponible,
    int[] Areas,
    Formacion[] Estudios,
    Trabajo[] Empleos,
    string[] Respuestas,
    bool Veracidad,
    bool Condiciones
);

public record Decision(string Estado, string Motivo, DateTime? Version = null);

public record Visibilidad(bool Publicada, bool Disponible, string Horarios);

public static class Postulaciones
{
    public static void Map(RouteGroupBuilder a)
    {
        var propia = a.MapGroup("/postulacion")
            .RequireAuthorization(p => p.RequireRole("Cliente", "Abogado"));
        propia.MapGet("", async (ClaimsPrincipal u, Datos d) =>
        {
            var f = await d.Completas()
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.PersonaId == u.Id());
            return f == null ? Results.Ok((object?)null) : Results.Ok(await Detalle(f, d));
        });
        propia.MapPost("/iniciar", async (ClaimsPrincipal u, Datos d) =>
        {
            var f = await d.Set<Ficha>().SingleOrDefaultAsync(x => x.PersonaId == u.Id());
            if (f == null)
            {
                var p = (await d.FindAsync<Persona>(u.Id()))!;
                f = new Ficha
                {
                    PersonaId = p.Id,
                    Nombre = p.Nombre,
                    Ciudad = p.Ciudad,
                };
                d.Add(f);
                await d.SaveChangesAsync();
            }
            return new { f.Id };
        });
        propia.MapPost("/reeditar", async (ClaimsPrincipal u, Datos d) =>
        {
            var f = await Mia(u, d);
            Exigir(f.Estado == "Aprobada", "Solo puedes reabrir una ficha aprobada.");
            f.Estado = "Borrador";
            f.Publicada = false;
            return Results.NoContent();
        });
        propia
            .MapPut("/publicacion", async (ClaimsPrincipal u, Datos d, Visibilidad v) =>
            {
                var f = await Mia(u, d);
                Exigir(f.Estado == "Aprobada", "Tu ficha debe estar aprobada.");
                f.Publicada = v.Publicada;
                f.Disponible = v.Disponible;
                f.Horarios = Texto(v.Horarios, 180, false);
                return Results.NoContent();
            })
            .RequireAuthorization(p => p.RequireRole("Abogado"));
        propia.MapPut("", async (ClaimsPrincipal u, Datos d, SolicitudFicha v, bool? enviar) =>
        {
            var f = await d.Completas().SingleOrDefaultAsync(x => x.PersonaId == u.Id())
                ?? throw new Regla("Primero inicia tu postulación.", 404);
            Editable(f);
            bool fin = enviar == true;
            f.Nombre = Texto(v.Nombre, 120, fin);
            f.Telefono = Texto(v.Telefono, 30, fin);
            f.Ciudad = Texto(v.Ciudad, 70, fin);
            f.Departamento = Texto(v.Departamento, 70, fin);
            f.Direccion = Texto(v.Direccion, 180, fin && v.Modalidad != "Virtual");
            f.Matricula = Texto(v.Matricula, 60, fin);
            f.Entidad = Texto(v.Entidad, 120, fin);
            Exigir(v.Anios is >= 0 and <= 65, "La experiencia debe estar entre 0 y 65 años.");
            f.Anios = v.Anios;
            f.Presentacion = Texto(v.Presentacion, 1600, fin);
            f.Idiomas = Texto(v.Idiomas, 140, fin);
            f.Horarios = Texto(v.Horarios, 180, fin);
            f.Modalidad = Texto(v.Modalidad, 16);
            Exigir(f.Modalidad is "Virtual" or "Presencial" or "Ambas", "Modalidad inválida.");
            f.Disponible = v.Disponible;
            f.Veracidad = v.Veracidad;
            f.Condiciones = v.Condiciones;
            var areas = (v.Areas ?? []).Distinct().ToArray();
            Exigir(
                areas.Length <= 20
                    && await d.Set<Especialidad>().CountAsync(x => areas.Contains(x.Id) && x.Activa)
                        == areas.Length,
                "Elige especialidades activas."
            );
            var estudios = v.Estudios ?? [];
            var empleos = v.Empleos ?? [];
            var respuestas = v.Respuestas ?? [];
            Exigir(
                estudios.Length <= 20 && empleos.Length <= 30 && respuestas.Length <= 6,
                "Revisa la cantidad de registros."
            );
            if (fin)
            {
                Exigir(
                    areas.Length > 0
                        && estudios.Length > 0
                        && respuestas.Length == 6
                        && v.Condiciones
                        && v.Veracidad,
                    "Completa especialidades, formación, preguntas y declaraciones."
                );
                Exigir(
                    System.Text.RegularExpressions.Regex.IsMatch(f.Telefono, @"^[+0-9 ()-]{7,30}$"),
                    "Revisa el número de teléfono."
                );
                var tipos = await d.Set<Documento>()
                    .Where(x => x.FichaId == f.Id)
                    .Select(x => x.Tipo)
                    .ToListAsync();
                Exigir(
                    new[] { "Foto", "Titulo", "CV", "Matricula" }.All(tipos.Contains),
                    "Adjunta fotografía, título, currículum y respaldo de matrícula."
                );
            }
            var respaldos = await d.Set<Documento>()
                .Where(x =>
                    x.FichaId == f.Id && (x.Tipo == "Titulo" || x.Tipo.StartsWith("Certificado"))
                )
                .Select(x => new { x.Id, x.Tipo })
                .ToListAsync();
            Exigir(
                estudios.All(e =>
                    !e.RespaldoId.HasValue || respaldos.Any(doc => doc.Id == e.RespaldoId)
                ),
                "El respaldo académico no pertenece a esta postulación."
            );
            f.Respuestas = respuestas.Select(s => Texto(s, 1200, fin)).ToList();
            d.RemoveRange(f.Areas);
            d.RemoveRange(f.Estudios);
            d.RemoveRange(f.Empleos);
            await d.SaveChangesAsync();
            f.Areas = areas
                .Select((id, i) => new Area { EspecialidadId = id, Principal = i == 0 })
                .ToList();
            f.Estudios = estudios
                .Select(
                    (e, i) =>
                    {
                        Fechas(e.Inicio, e.Fin, fin, true);
                        return new Estudio
                        {
                            RespaldoId = e.RespaldoId
                                ?? (
                                    i == 0
                                        ? respaldos.FirstOrDefault(x => x.Tipo == "Titulo")?.Id
                                        : null
                                ),
                            Titulo = Texto(e.Titulo, 140, fin),
                            Universidad = Texto(e.Universidad, 140, fin),
                            Pais = Texto(e.Pais, 80, fin),
                            Inicio = e.Inicio,
                            Fin = e.Fin,
                        };
                    }
                )
                .ToList();
            f.Empleos = empleos
                .Select(e =>
                {
                    Fechas(e.Inicio, e.Actualmente ? null : e.Fin, fin, !e.Actualmente);
                    return new Empleo
                    {
                        Institucion = Texto(e.Institucion, 140, fin),
                        Cargo = Texto(e.Cargo, 140, fin),
                        Funciones = Texto(e.Funciones, 1000, fin),
                        Areas = Texto(e.Areas, 240, fin),
                        Inicio = e.Inicio,
                        Fin = e.Actualmente ? null : e.Fin,
                        Actualmente = e.Actualmente,
                    };
                })
                .ToList();
            f.Actualizada = DateTime.UtcNow;
            if (fin)
            {
                f.Estado = "Pendiente";
                foreach (
                    var id in await d
                        .UserRoles.Where(r =>
                            d.Roles.Any(s => s.Id == r.RoleId && s.Name == "Administrador")
                        )
                        .Select(r => r.UserId)
                        .ToListAsync()
                )
                    d.Avisar(id, "Nueva postulación de " + f.Nombre + ".");
            }
            return new { f.Estado };
        });
        a.MapPost("/documentos", Subir)
            .RequireAuthorization(p => p.RequireRole("Cliente", "Abogado"));
        a.MapGet(
                "/documentos/{id:int}",
                async (int id, ClaimsPrincipal u, Datos d, bool? descargar) =>
                {
                    var file = await d.Set<Documento>()
                        .Where(x =>
                            x.Id == id
                            && (
                                x.PropietarioId == u.Id()
                                || (x.FichaId != null && u.IsInRole("Administrador"))
                                || d.Set<Caso>()
                                    .Any(c =>
                                        c.Id == x.CasoId
                                        && (c.ClienteId == u.Id() || c.Ficha.PersonaId == u.Id())
                                    )
                            )
                        )
                        .FirstOrDefaultAsync()
                        ?? throw new Regla("Archivo no disponible.", 404);
                    return Results.File(
                        file.Datos,
                        file.Mime,
                        descargar == true ? file.Nombre : null
                    );
                }
            )
            .RequireAuthorization();
    }

    static void Fechas(DateOnly? i, DateOnly? f, bool requerido, bool requiereFin)
    {
        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);
        Exigir(
            (!requerido || i.HasValue && (!requiereFin || f.HasValue))
                && !(i > hoy || f > hoy || i > f),
            "Revisa las fechas de formación o experiencia."
        );
    }

    static async Task<Ficha> Mia(ClaimsPrincipal u, Datos d) =>
        await d.Set<Ficha>().SingleOrDefaultAsync(x => x.PersonaId == u.Id())
        ?? throw new Regla("Primero inicia tu postulación.", 404);

    static void Editable(Ficha f) =>
        Exigir(
            f.Estado is "Borrador" or "Requiere correcciones",
            "La postulación está cerrada a cambios.",
            409
        );

    public static async Task<object> Detalle(Ficha f, Datos d) =>
        new
        {
            f.Id,
            f.Estado,
            f.Publicada,
            f.Nombre,
            f.Persona.Email,
            f.Persona.Activo, f.Actualizada,
            f.Telefono,
            f.Ciudad,
            f.Departamento,
            f.Direccion,
            f.Matricula,
            f.Entidad,
            f.Anios,
            f.Presentacion,
            f.Idiomas,
            f.Modalidad,
            f.Horarios,
            f.Disponible,
            f.Estudios,
            f.Empleos,
            f.Respuestas,
            f.Veracidad,
            f.Condiciones,
            areas = f
                .Areas.OrderByDescending(x => x.Principal)
                .ThenBy(x => x.EspecialidadId)
                .Select(x => x.EspecialidadId),
            documentos = await d.Set<Documento>()
                .Where(x => x.FichaId == f.Id)
                .Select(x => new
                {
                    x.Id,
                    x.Nombre,
                    x.Tipo,
                })
                .ToListAsync(),
            revisiones = await d.Set<Revision>()
                .Where(x => x.FichaId == f.Id)
                .OrderByDescending(x => x.Id)
                .Select(x => new
                {
                    x.Fecha,
                    x.Estado,
                    x.Motivo,
                    responsable = x.Responsable.Nombre,
                })
                .ToListAsync(),
        };

    static async Task<object> Subir(HttpRequest req, ClaimsPrincipal u, Datos d)
    {
        Exigir(req.HasFormContentType, "Selecciona un archivo.");
        var form = await req.ReadFormAsync();
        var file = form.Files.GetFile("archivo");
        var tipo = form["tipo"].ToString();
        Exigir(
            file != null && file.Length > 0 && file.Length <= 5 * 1024 * 1024,
            "Adjunta un archivo de hasta 5 MB."
        );
        Exigir(
            tipo is "Adjunto" or "Titulo" or "Foto" or "CV" or "Matricula" or "Adicional"
                || System.Text.RegularExpressions.Regex.IsMatch(
                    tipo,
                    @"^Certificado([1-9]|1[0-9]|20)$"
                ),
            "Tipo de documento inválido."
        );
        Ficha? ficha = null;
        Documento? obj = null;
        if (tipo != "Adjunto")
        {
            ficha = await Mia(u, d);
            Editable(ficha);
            obj = await d.Set<Documento>()
                .SingleOrDefaultAsync(x => x.FichaId == ficha.Id && x.Tipo == tipo);
        }
        else
            Exigir(u.IsInRole("Cliente"), "Solo el cliente puede adjuntar archivos.", 403);
        using var ms = new MemoryStream();
        await file!.CopyToAsync(ms);
        var bytes = ms.ToArray();
        var mime =
            bytes.AsSpan().StartsWith("%PDF-"u8) ? "application/pdf"
            : bytes.AsSpan().StartsWith(new byte[] { 255, 216, 255 }) ? "image/jpeg"
            : bytes.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })
                ? "image/png"
            : "";
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        Exigir(
            (mime, ext)
                is
                    ("application/pdf", ".pdf")
                    or
                    ("image/png", ".png")
                    or
                    ("image/jpeg", ".jpg" or ".jpeg"),
            "El contenido debe coincidir con un PDF, JPG o PNG."
        );
        Exigir(tipo != "CV" || mime == "application/pdf", "El currículum debe ser PDF.");
        Exigir(tipo != "Foto" || mime.StartsWith("image/"), "La fotografía debe ser JPG o PNG.");
        if (obj == null)
        {
            obj = new Documento
            {
                PropietarioId = u.Id(),
                Tipo = tipo,
                FichaId = ficha?.Id,
            };
            d.Add(obj);
        }
        obj.Mime = mime;
        obj.Nombre = tipo + "-" + Guid.NewGuid().ToString("N")[..12] + ext;
        obj.Datos = bytes;
        await d.SaveChangesAsync();
        return new
        {
            obj.Id,
            obj.Tipo,
            obj.Nombre,
        };
    }
}
