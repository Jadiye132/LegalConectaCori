using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public static class Directorio
{
    public static void Map(RouteGroupBuilder a)
    {
        a.MapGet("/especialidades", (Datos d) =>
            d.Set<Especialidad>().Where(x => x.Activa).OrderBy(x => x.Nombre).ToListAsync()
        );
        a.MapGet("/ciudades", (Datos d) =>
            d.Publicas().Select(x => x.Ciudad).Distinct().Order().ToListAsync()
        );
        a.MapGet(
            "/abogados",
            async (
                Datos d,
                string? q,
                int? especialidad,
                string? ciudad,
                string? modalidad,
                bool? disponible,
                string? orden,
                int? pagina,
                bool? favoritos,
                ClaimsPrincipal u
            ) =>
            {
                var query = d.Publicas();
                if (!string.IsNullOrWhiteSpace(q))
                {
                    q = q.Trim();
                    query = query.Where(x =>
                        x.Nombre.Contains(q)
                        || x.Presentacion.Contains(q)
                        || x.Areas.Any(y =>
                            y.Especialidad.Activa && y.Especialidad.Nombre.Contains(q)
                        )
                    );
                }
                if (especialidad > 0)
                    query = query.Where(x =>
                        x.Areas.Any(y => y.EspecialidadId == especialidad && y.Especialidad.Activa)
                    );
                if (!string.IsNullOrWhiteSpace(ciudad))
                    query = query.Where(x => x.Ciudad == ciudad);
                if (!string.IsNullOrWhiteSpace(modalidad))
                    query = query.Where(x => x.Modalidad == modalidad || x.Modalidad == "Ambas");
                if (disponible == true)
                    query = query.Where(x => x.Disponible);
                if (favoritos == true)
                {
                    Exigir(u.Identity?.IsAuthenticated == true, "Inicia sesión.", 401);
                    var uid = u.Id();
                    query = query.Where(x =>
                        d.Set<Favorito>().Any(f => f.FichaId == x.Id && f.PersonaId == uid)
                    );
                }
                var total = await query.CountAsync();
                var rows = query.Select(x => new
                {
                    x.Id,
                    x.Nombre,
                    x.Ciudad,
                    x.Anios,
                    x.Presentacion,
                    x.Horarios,
                    x.Modalidad,
                    x.Disponible,
                    x.Persona.Demo,
                    areas = x
                        .Areas.Where(y => y.Especialidad.Activa)
                        .OrderByDescending(y => y.Principal)
                        .ThenBy(y => y.EspecialidadId)
                        .Select(y => y.Especialidad.Nombre)
                        .ToArray(),
                    promedio = d.Set<Resena>()
                        .Where(r => r.Caso.FichaId == x.Id && !r.Oculta)
                        .Average(r => (double?)r.Puntos),
                    cantidad = d.Set<Resena>().Count(r => r.Caso.FichaId == x.Id && !r.Oculta),
                });
                var sorted = orden switch
                {
                    "nombre" => rows.OrderBy(x => x.Nombre),
                    "experiencia" => rows.OrderByDescending(x => x.Anios),
                    _ => rows.OrderByDescending(x => x.promedio),
                };
                int page = Math.Clamp(pagina ?? 1, 1, Math.Max(1, (total + 5) / 6));
                return new
                {
                    total,
                    pagina = page,
                    items = await sorted
                        .ThenBy(x => x.Id)
                        .Skip((page - 1) * 6)
                        .Take(6)
                        .ToListAsync(),
                };
            }
        );
        a.MapGet("/abogados/{id:int}/foto", async (int id, Datos d) =>
        {
            var pic = await d.Set<Documento>()
                .Where(x =>
                    x.FichaId == id && x.Tipo == "Foto" && d.Publicas().Any(y => y.Id == id)
                )
                .Select(x => new { x.Datos, x.Mime })
                .FirstOrDefaultAsync();
            return pic == null ? Results.NotFound() : Results.File(pic.Datos, pic.Mime);
        });
        a.MapGet("/abogados/{id:int}", async (int id, ClaimsPrincipal u, Datos d) =>
        {
            var x = await d.Completas()
                .AsNoTracking()
                .SingleOrDefaultAsync(x =>
                    x.Id == id && x.Estado == "Aprobada" && x.Publicada && x.Persona.Activo
                )
                ?? throw new Regla("Perfil no disponible.", 404);
            var rev = await d.Set<Resena>()
                .Where(r => r.Caso.FichaId == id && !r.Oculta)
                .OrderByDescending(r => r.Fecha)
                .Select(r => new
                {
                    r.Id,
                    r.Puntos,
                    r.Texto,
                    r.Respuesta,
                    r.Fecha,
                    nombre = r.Caso.Cliente.Nombre,
                })
                .ToListAsync();
            var uid = u.Identity?.IsAuthenticated == true ? u.Id() : 0;
            return new
            {
                x.Id,
                x.Nombre,
                x.Ciudad,
                x.Modalidad,
                x.Anios,
                x.Presentacion,
                x.Idiomas,
                x.Horarios,
                x.Direccion,
                x.Disponible,
                x.Persona.Demo,
                favorito = await d.Set<Favorito>()
                    .AnyAsync(f => f.PersonaId == uid && f.FichaId == id),
                areas = x
                    .Areas.Where(y => y.Especialidad.Activa)
                    .OrderByDescending(y => y.Principal)
                    .Select(y => new { id = y.EspecialidadId, y.Especialidad.Nombre }),
                estudios = x.Estudios.Select(e => new
                {
                    e.Id,
                    e.Titulo,
                    e.Universidad,
                    e.Pais,
                    e.Inicio,
                    e.Fin,
                }),
                x.Empleos,
                promedio = rev.Select(r => (double?)r.Puntos).Average(),
                cantidad = rev.Count,
                resenas = rev.Select(r => new
                {
                    r.Id,
                    r.Puntos,
                    r.Texto,
                    r.Respuesta,
                    r.Fecha,
                    cliente = Publico(r.nombre),
                }),
            };
        });
        a.MapPost("/abogados/{id:int}/favorito", async (int id, ClaimsPrincipal u, Datos d) =>
            {
                Exigir(await d.Publicas().AnyAsync(x => x.Id == id), "Perfil no disponible.", 404);
                var fav = await d.FindAsync<Favorito>(u.Id(), id);
                if (fav == null)
                    d.Add(new Favorito { PersonaId = u.Id(), FichaId = id });
                else
                    d.Remove(fav);
                return new { favorito = fav == null };
            })
            .RequireAuthorization(p => p.RequireRole("Cliente"));
    }

    static string Publico(string nombre)
    {
        var partes = nombre.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return partes.Length < 2 ? nombre : partes[0] + " " + partes[^1][0] + ".";
    }
}
