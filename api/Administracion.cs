using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public record EspecialEntrada(string Nombre, bool Activa);

public record Activacion(bool Activo);

public static class Administracion
{
    public static void Map(RouteGroupBuilder api)
    {
        var a = api.MapGroup("/admin").RequireAuthorization(p => p.RequireRole("Administrador"));
        a.MapGet("/resumen", async (Datos d) =>
            new
            {
                pendientes = await d.Set<Ficha>().CountAsync(f => f.Estado == "Pendiente"),
                aprobados = await d.Set<Ficha>().CountAsync(f => f.Estado == "Aprobada"),
                clientes = await d.UserRoles.CountAsync(r =>
                    d.Roles.Any(s => s.Id == r.RoleId && s.Name == "Cliente")
                ),
                casos = await d.Set<Caso>()
                    .GroupBy(c => c.Estado)
                    .Select(g => new { estado = g.Key, cantidad = g.Count() })
                    .ToListAsync(),
            }
        );
        a.MapGet("/postulaciones", (Datos d) =>
            d.Set<Ficha>()
                .OrderByDescending(x => x.Actualizada)
                .Select(x => new
                {
                    x.Id,
                    x.Nombre,
                    x.Estado,
                    x.Ciudad,
                    x.Actualizada,
                    x.Persona.Email,
                })
                .ToListAsync()
        );
        a.MapGet("/postulaciones/{id:int}", async (int id, Datos d) =>
            await Postulaciones.Detalle(
                await d.Completas().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id)
                    ?? throw new Regla("Postulación no disponible.", 404),
                d
            )
        );
        a.MapPost(
            "/postulaciones/{id:int}",
            async (
                int id,
                Decision v,
                ClaimsPrincipal u,
                Datos d,
                UserManager<Persona> um,
                RoleManager<IdentityRole<int>> rm
            ) =>
            {
                var f = await d.Set<Ficha>()
                    .Include(x => x.Persona)
                    .SingleOrDefaultAsync(x => x.Id == id)
                    ?? throw new Regla("Postulación no disponible.", 404);
                Exigir(
                    f.Estado == "Pendiente",
                    "Solo puedes revisar una postulación pendiente.",
                    409
                );
                Exigir(
                    v.Estado is "Aprobada" or "Requiere correcciones" or "Rechazada",
                    "Decisión inválida."
                );
                var motivo = Texto(v.Motivo, 1000, v.Estado != "Aprobada");
                f.Estado = v.Estado;
                f.Publicada = v.Estado == "Aprobada";
                f.Actualizada = DateTime.UtcNow;
                if (f.Publicada && !await um.IsInRoleAsync(f.Persona, "Abogado"))
                {
                    await Cuentas.Rol(rm, "Abogado");
                    Cuentas.Validar(await um.RemoveFromRoleAsync(f.Persona, "Cliente"));
                    Cuentas.Validar(await um.AddToRoleAsync(f.Persona, "Abogado"));
                }
                d.Add(
                    new Revision
                    {
                        FichaId = id,
                        ResponsableId = u.Id(),
                        Estado = v.Estado,
                        Motivo = motivo,
                    }
                );
                d.Avisar(f.PersonaId, "Postulación: " + v.Estado + ". " + motivo);
                return Results.NoContent();
            }
        );
        a.MapGet("/usuarios", (Datos d) =>
            (
                from p in d.Users
                join ur in d.UserRoles on p.Id equals ur.UserId
                join r in d.Roles on ur.RoleId equals r.Id
                orderby p.Nombre
                select new
                {
                    p.Id,
                    p.Nombre,
                    p.Email,
                    p.Ciudad,
                    p.Activo,
                    p.Demo,
                    rol = r.Name,
                }
            ).ToListAsync()
        );
        a.MapPut(
            "/usuarios/{id:int}",
            async (int id, Activacion v, Datos d, UserManager<Persona> um) =>
            {
                var p = await d.Users.FindAsync(id)
                    ?? throw new Regla("Usuario no disponible.", 404);
                Exigir(
                    !await um.IsInRoleAsync(p, "Administrador"),
                    "La gestión de cuentas se aplica a clientes y abogados."
                );
                p.Activo = v.Activo;
                Cuentas.Validar(await um.UpdateSecurityStampAsync(p));
                d.Avisar(id, v.Activo ? "Tu cuenta fue reactivada." : "Tu cuenta fue suspendida.");
                return Results.NoContent();
            }
        );
        a.MapGet("/especialidades", (Datos d) =>
            d.Set<Especialidad>().OrderBy(x => x.Nombre).ToListAsync()
        );
        a.MapPost("/especialidades", async (EspecialEntrada v, Datos d) =>
        {
            var e = new Especialidad { Nombre = Texto(v.Nombre, 80), Activa = v.Activa };
            d.Add(e);
            await d.SaveChangesAsync();
            return new { e.Id };
        });
        a.MapPut("/especialidades/{id:int}", async (int id, EspecialEntrada v, Datos d) =>
        {
            var e = await d.FindAsync<Especialidad>(id)
                ?? throw new Regla("Especialidad no disponible.", 404);
            var nombre = Texto(v.Nombre, 80);
            if (nombre != e.Nombre || v.Activa != e.Activa)
            {
                var afectados = await d.Set<Ficha>()
                    .Where(f => f.Areas.Any(a => a.EspecialidadId == id))
                    .Select(f => f.PersonaId)
                    .ToListAsync();
                foreach (var uid in afectados)
                    d.Avisar(
                        uid,
                        $"Especialidad actualizada: {nombre} ({(v.Activa ? "activa" : "inactiva")})."
                    );
            }
            e.Nombre = nombre;
            e.Activa = v.Activa;
            return Results.NoContent();
        });
        a.MapGet("/resenas", (Datos d) =>
            d.Set<Resena>()
                .Where(x => x.Reportada || x.Oculta)
                .OrderByDescending(x => x.Fecha)
                .Select(x => new
                {
                    x.Id,
                    x.Texto,
                    x.Puntos,
                    x.Motivo,
                    x.Oculta,
                    x.Reportada,
                    cliente = x.Caso.Cliente.Nombre,
                    abogado = x.Caso.Ficha.Nombre,
                })
                .ToListAsync()
        );
        a.MapPost("/resenas/{id:int}", async (int id, Decision v, Datos d) =>
        {
            var r = await d.Set<Resena>()
                .Include(x => x.Caso)
                    .ThenInclude(c => c.Ficha)
                .SingleOrDefaultAsync(x => x.Id == id && (x.Reportada || x.Oculta))
                ?? throw new Regla("Reseña no disponible.", 404);
            Exigir(v.Estado is "Ocultar" or "Publicar", "Decisión inválida.");
            r.Oculta = v.Estado == "Ocultar";
            r.Reportada = false;
            r.Motivo = Texto(v.Motivo, 500, r.Oculta);
            var txt = r.Oculta ? "Reseña oculta: " + r.Motivo : "Reseña publicada tras revisión.";
            d.Avisar(r.Caso.ClienteId, txt);
            d.Avisar(r.Caso.Ficha.PersonaId, txt);
            return Results.NoContent();
        });
    }
}
