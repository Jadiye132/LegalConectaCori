using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public record NuevoCaso(
    int FichaId,
    int EspecialidadId,
    string Asunto,
    string Descripcion,
    string Ciudad,
    string Modalidad,
    string Contacto,
    int[] Adjuntos
);

public record Escrito(string Texto);

public record Calificacion(int Puntos, string Texto);

public static class Casos
{
    static IQueryable<Caso> Mios(Datos d, ClaimsPrincipal u)
    {
        int uid = u.Id();
        return d.Set<Caso>().Where(c => c.ClienteId == uid || c.Ficha.PersonaId == uid);
    }

    internal static async Task<Caso> Leer(int id, Datos d, ClaimsPrincipal u) =>
        await Mios(d, u)
            .Include(c => c.Cliente)
            .Include(c => c.Ficha)
            .Include(c => c.Especialidad)
            .SingleOrDefaultAsync(c => c.Id == id)
        ?? throw new Regla("Caso no disponible.", 404);

    public static void Map(RouteGroupBuilder api)
    {
        var a = api.MapGroup("/casos")
            .RequireAuthorization(p => p.RequireRole("Cliente", "Abogado"));
        a.MapGet("", (Datos d, ClaimsPrincipal u) =>
            Mios(d, u)
                .OrderByDescending(x => x.Id)
                .Select(x => new
                {
                    x.Id,
                    x.Asunto,
                    x.Estado,
                    x.Fecha,
                    cliente = x.Cliente.Nombre,
                    abogado = x.Ficha.Nombre,
                    especialidad = x.Especialidad.Nombre,
                })
                .ToListAsync()
        );
        a.MapPost("", async (NuevoCaso v, ClaimsPrincipal u, Datos d) =>
            {
                var uid = u.Id();
                var f = await d.Publicas()
                    .SingleOrDefaultAsync(x =>
                        x.Id == v.FichaId
                        && x.Disponible
                        && x.PersonaId != uid
                        && x.Areas.Any(s =>
                            s.EspecialidadId == v.EspecialidadId && s.Especialidad.Activa
                        )
                    )
                    ?? throw new Regla("El profesional o el área ya no están disponibles.");
                Exigir(
                    v.Modalidad is "Presencial" or "Virtual"
                        && (f.Modalidad == "Ambas" || f.Modalidad == v.Modalidad),
                    "Elige una modalidad ofrecida."
                );
                var c = new Caso
                {
                    FichaId = f.Id,
                    ClienteId = uid,
                    EspecialidadId = v.EspecialidadId,
                    Asunto = Texto(v.Asunto, 150),
                    Descripcion = Texto(v.Descripcion, 4000),
                    Ciudad = Texto(v.Ciudad, 70),
                    Contacto = Texto(v.Contacto, 200),
                    Modalidad = v.Modalidad,
                };
                var ids = (v.Adjuntos ?? []).Distinct().ToArray();
                Exigir(ids.Length <= 5, "Máximo cinco adjuntos.");
                var docs = await d.Set<Documento>()
                    .Where(x =>
                        ids.Contains(x.Id)
                        && x.PropietarioId == uid
                        && x.Tipo == "Adjunto"
                        && x.CasoId == null
                    )
                    .ToListAsync();
                Exigir(docs.Count == ids.Length, "Adjunto no disponible.");
                d.Add(c);
                await d.SaveChangesAsync();
                foreach (var doc in docs)
                    doc.CasoId = c.Id;
                d.Add(
                    new Cambio
                    {
                        CasoId = c.Id,
                        AutorId = uid,
                        Estado = c.Estado,
                        Texto = "Solicitud enviada.",
                    }
                );
                d.Avisar(f.PersonaId, "Nueva solicitud: " + c.Asunto);
                return new { c.Id };
            })
            .RequireAuthorization(p => p.RequireRole("Cliente"));
        a.MapGet("/{id:int}", async (int id, ClaimsPrincipal u, Datos d) =>
        {
            var c = await Leer(id, d, u);
            var esAbogado = c.Ficha.PersonaId == u.Id();
            return new
            {
                c.Id,
                c.Asunto,
                c.Descripcion,
                c.Ciudad,
                c.Contacto,
                c.Modalidad,
                c.Estado,
                c.Fecha,
                c.FichaId,
                cliente = c.Cliente.Nombre,
                correoCliente = c.Cliente.Email,
                abogado = c.Ficha.Nombre,
                especialidad = c.Especialidad.Nombre,
                esAbogado,
                notaPrivada = esAbogado ? c.NotaPrivada : null,
                documentos = await d.Set<Documento>()
                    .Where(x => x.CasoId == id)
                    .Select(x => new
                    {
                        x.Id,
                        x.Nombre,
                        x.Tipo,
                    })
                    .ToListAsync(),
                historial = await d.Set<Cambio>()
                    .Where(x => x.CasoId == id)
                    .OrderBy(x => x.Id)
                    .ToListAsync(),
                mensajes = await d.Set<Mensaje>()
                    .Where(x => x.CasoId == id)
                    .OrderBy(x => x.Id)
                    .Select(x => new
                    {
                        x.Texto,
                        x.Fecha,
                        autor = x.Autor.Nombre,
                    })
                    .ToListAsync(),
                resena = await d.Set<Resena>().FirstOrDefaultAsync(x => x.CasoId == id),
            };
        });
        a.MapPost("/{id:int}/estado", async (int id, Decision v, ClaimsPrincipal u, Datos d) =>
        {
            var c = await Leer(id, d, u);
            bool abogado = c.Ficha.PersonaId == u.Id();
            var permitido = abogado
                ? (c.Estado, v.Estado)
                    is
                        ("Pendiente", "Aceptado" or "Rechazado")
                        or
                        ("Aceptado", "En curso")
                        or
                        ("En curso", "Finalizado")
                : c.Estado == "Pendiente" && v.Estado == "Cancelado";
            Exigir(permitido, "La transición no está permitida.", 409);
            var texto = Texto(v.Motivo, 1500, v.Estado == "Rechazado");
            c.Estado = v.Estado;
            d.Add(
                new Cambio
                {
                    CasoId = id,
                    AutorId = u.Id(),
                    Estado = c.Estado,
                    Texto = texto,
                }
            );
            d.Avisar(abogado ? c.ClienteId : c.Ficha.PersonaId, $"Caso #{id}: {c.Estado}.");
            return Results.NoContent();
        });
        a.MapPut("/{id:int}/nota", async (int id, Escrito v, ClaimsPrincipal u, Datos d) =>
        {
            var c = await Leer(id, d, u);
            Exigir(c.Ficha.PersonaId == u.Id(), "Acceso denegado.", 403);
            c.NotaPrivada = Texto(v.Texto, 2000, false);
            return Results.NoContent();
        });
        a.MapPost("/{id:int}/mensajes", async (int id, Escrito v, ClaimsPrincipal u, Datos d) =>
        {
            var c = await Leer(id, d, u);
            Exigir(c.Estado is "Aceptado" or "En curso", "El hilo está cerrado.", 409);
            d.Add(
                new Mensaje
                {
                    CasoId = id,
                    AutorId = u.Id(),
                    Texto = Texto(v.Texto, 2000),
                }
            );
            d.Avisar(
                u.Id() == c.ClienteId ? c.Ficha.PersonaId : c.ClienteId,
                $"Nuevo mensaje en el caso #{id}."
            );
            return Results.NoContent();
        });
        a.MapPost("/{id:int}/resena", async (int id, Calificacion v, ClaimsPrincipal u, Datos d) =>
        {
            var c = await Leer(id, d, u);
            Exigir(
                c.ClienteId == u.Id() && c.Ficha.PersonaId != u.Id(),
                "Solo el cliente del caso puede calificar.",
                403
            );
            Exigir(
                c.Estado == "Finalizado" && !await d.Set<Resena>().AnyAsync(r => r.CasoId == id),
                "Solo puedes reseñar una vez un caso finalizado.",
                409
            );
            Exigir(v.Puntos is >= 1 and <= 5, "Elige entre una y cinco estrellas.");
            d.Add(
                new Resena
                {
                    CasoId = id,
                    Puntos = v.Puntos,
                    Texto = Texto(v.Texto, 1400),
                }
            );
            d.Avisar(c.Ficha.PersonaId, "Recibiste una reseña.");
            return Results.NoContent();
        });
        api.MapPost(
                "/resenas/{id:int}/respuesta",
                async (int id, Escrito v, ClaimsPrincipal u, Datos d) =>
                {
                    var r = await d.Set<Resena>()
                        .Include(x => x.Caso)
                        .SingleOrDefaultAsync(x =>
                            x.Id == id && x.Caso.Ficha.PersonaId == u.Id() && !x.Oculta
                        )
                        ?? throw new Regla("Reseña no disponible.", 404);
                    Exigir(r.Respuesta == "", "La reseña ya tiene respuesta.", 409);
                    r.Respuesta = Texto(v.Texto, 1000);
                    d.Avisar(r.Caso.ClienteId, "El profesional respondió a tu reseña.");
                    return Results.NoContent();
                }
            )
            .RequireAuthorization(p => p.RequireRole("Abogado"));
        api.MapPost("/resenas/{id:int}/reportar", async (int id, Datos d) =>
            {
                var r = await d.Set<Resena>()
                    .SingleOrDefaultAsync(x =>
                        x.Id == id
                        && !x.Oculta
                        && x.Caso.Ficha.Publicada
                        && x.Caso.Ficha.Persona.Activo
                    )
                    ?? throw new Regla("Reseña no disponible.", 404);
                r.Reportada = true;
                return Results.NoContent();
            })
            .RequireAuthorization();
        api.MapGet("/mis-resenas", (Datos d, ClaimsPrincipal u) =>
                d.Set<Resena>()
                    .Where(r => r.Caso.ClienteId == u.Id() || r.Caso.Ficha.PersonaId == u.Id())
                    .OrderByDescending(r => r.Fecha)
                    .Select(r => new
                    {
                        r.Id,
                        r.CasoId,
                        r.Puntos,
                        r.Texto,
                        r.Respuesta,
                        r.Oculta,
                        r.Caso.Asunto,
                    })
                    .ToListAsync()
            )
            .RequireAuthorization();
    }
}
