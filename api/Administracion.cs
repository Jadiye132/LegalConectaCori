using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public record EspecialEntrada(string Nombre, bool Activa);

public record Activacion(bool? Activo, string? Motivo);

public record AltaCuenta(
    string Nombre,
    string Email,
    string Ciudad,
    string Password,
    bool Postulante
);

public record EdicionCuenta(string Nombre, string Ciudad, string Email);

public record EdicionDirectorio(string Presentacion, string Horarios, bool Disponible);

public static class Administracion
{
    static void Registrar(Datos d, ClaimsPrincipal u, string modulo, int id, string referencia, string accion, string motivo = "")
    {
        d.Add(new EventoAdmin
        {
            ResponsableId = u.Id(), Modulo = modulo, RegistroId = id,
            Referencia = referencia, Accion = accion, Motivo = motivo
        });
    }

    static async Task<Persona> Gestionable(int id, Datos d, UserManager<Persona> um)
    {
        var p = await d.Users.FindAsync(id) ?? throw new Regla("Usuario no disponible.", 404);
        Exigir(
            !await um.IsInRoleAsync(p, "Administrador"),
            "Esta cuenta de administración está protegida.",
            403
        );
        return p;
    }

    static string Correo(string valor)
    {
        var email = Texto(valor, 200);
        Exigir(new EmailAddressAttribute().IsValid(email), "Escribe un correo válido.");
        return email;
    }

    public static void Map(RouteGroupBuilder api)
    {
        var a = api.MapGroup("/admin").RequireAuthorization(p => p.RequireRole("Administrador"));
        a.MapGet("/actividad", async (Datos d, string? modulo, int? registro, string? q, int? pagina) =>
        {
            var baseQuery = d.Set<EventoAdmin>().AsNoTracking().AsQueryable();
            if (!string.IsNullOrWhiteSpace(modulo))
                baseQuery = baseQuery.Where(x => x.Modulo == modulo);
            if (registro.HasValue)
                baseQuery = baseQuery.Where(x => x.RegistroId == registro.Value);
            if (!string.IsNullOrWhiteSpace(q))
            {
                var texto = Texto(q,120);
                baseQuery = baseQuery.Where(x => x.Referencia.Contains(texto) ||
                    x.Responsable.Nombre.Contains(texto) || x.Accion.Contains(texto) || x.Motivo.Contains(texto));
            }
            int pos = Math.Clamp(pagina ?? 1, 1, 1000000);
            return new
            {
                total = await baseQuery.CountAsync(),
                items = await baseQuery.OrderByDescending(x => x.Id).Skip((pos - 1) * 12).Take(12)
                    .Select(x => new { x.Id, x.Fecha, x.Modulo, x.RegistroId, x.Referencia, x.Accion, x.Motivo,
                        responsable = x.Responsable.Nombre, x.ResponsableId }).ToListAsync()
            };
        });
        a.MapGet("/resumen", async (Datos d) =>
            new
            {
                bloqueadas = await d.Users.CountAsync(x => !x.Activo),
                reportes = await d.Set<Resena>().CountAsync(x => x.Reportada),
                enEspera = await d.Set<Ficha>().Where(x => x.Estado == "Pendiente")
                    .OrderBy(x => x.Actualizada).Select(x => new { x.Id, x.Nombre, x.Ciudad, x.Actualizada, x.Matricula, x.Persona.Activo }).Take(5).ToListAsync(),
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
                    x.Matricula, x.Persona.Activo,
                    documentos = d.Set<Documento>().Count(z => z.FichaId == x.Id),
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
                Exigir(v.Version == null || v.Version.Value == f.Actualizada, "La ficha cambió desde que la abriste. Recarga el expediente y revisa los datos actualizados.", 409);
                Exigir(v.Estado != "Aprobada" || f.Persona.Activo, "Desbloquea la cuenta antes de aprobar esta postulación.", 409);
                Exigir(v.Estado == "Aprobada" || !string.IsNullOrWhiteSpace(v.Motivo), "Escribe el motivo para el postulante.");
                var motivo = Texto(v.Motivo, 1000, v.Estado != "Aprobada");
                Registrar(d, u, "Postulaciones", id, f.Nombre, v.Estado, motivo);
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
        a.MapGet("/abogados", (Datos d) =>
            d.Set<Ficha>()
                .Where(x => x.Estado == "Aprobada")
                .OrderBy(x => x.Nombre)
                .Select(x => new
                {
                    x.Id,
                    x.Nombre,
                    x.Ciudad,
                    x.Horarios,
                    x.Presentacion,
                    x.Disponible,
                    x.Publicada,
                    x.Persona.Email,
                    x.Persona.Activo,
                    x.Matricula,
                    x.Anios,
                    areas = x
                        .Areas.OrderByDescending(y => y.Principal)
                        .Select(y => y.Especialidad.Nombre)
                        .ToList(),
                })
                .ToListAsync()
        );
        a.MapPut("/abogados/{id:int}", async (int id, EdicionDirectorio v, Datos d, ClaimsPrincipal u) =>
        {
            var f = await d.Set<Ficha>()
                .SingleOrDefaultAsync(x => x.Id == id && x.Estado == "Aprobada")
                ?? throw new Regla("Solo se pueden editar perfiles aprobados.", 409);
            Registrar(d,u,"Abogados",id,f.Nombre,"Perfil editado",v.Disponible?"Disponible para nuevos casos":"Agenda cerrada");
            f.Presentacion = Texto(v.Presentacion, 1600);
            f.Horarios = Texto(v.Horarios, 180);
            f.Disponible = v.Disponible;
            f.Actualizada = DateTime.UtcNow;
            d.Avisar(
                f.PersonaId,
                "Administración actualizó tu ficha profesional. Revisa la presentación y el horario."
            );
            return Results.NoContent();
        });
        a.MapPost(
            "/usuarios",
            async (
                AltaCuenta v, ClaimsPrincipal u,
                UserManager<Persona> um,
                RoleManager<IdentityRole<int>> rm,
                Datos d
            ) =>
            {
                var email = Correo(v.Email);
                var p = new Persona
                {
                    Nombre = Texto(v.Nombre, 120),
                    Ciudad = Texto(v.Ciudad, 70, false),
                    Email = email,
                    UserName = email,
                };
                Cuentas.Validar(await um.CreateAsync(p, v.Password ?? ""));
                await Cuentas.Rol(rm, "Cliente");
                Cuentas.Validar(await um.AddToRoleAsync(p, "Cliente"));
                // La aprobación sigue requiriendo documentos y revisión profesional.
                if (v.Postulante)
                    d.Add(
                        new Ficha
                        {
                            PersonaId = p.Id,
                            Nombre = p.Nombre,
                            Ciudad = p.Ciudad,
                        }
                    );
                Registrar(d,u,"Usuarios",p.Id,p.Nombre,"Alta",v.Postulante?"Cuenta con ficha en borrador":"Cuenta de cliente");
                return new { p.Id };
            }
        );
        a.MapPut(
            "/usuarios/{id:int}/datos",
            async (int id, EdicionCuenta v, Datos d, UserManager<Persona> um, ClaimsPrincipal u) =>
            {
                var p = await Gestionable(id, d, um);
                p.Nombre = Texto(v.Nombre, 120);
                Registrar(d,u,"Usuarios",id,p.Nombre,"Datos actualizados");
                p.Ciudad = Texto(v.Ciudad, 70, false);
                var email = Correo(v.Email);
                if (!string.Equals(email, p.Email, StringComparison.OrdinalIgnoreCase))
                {
                    Exigir(!p.Demo, "El correo identifica la cuenta de demostración.");
                    p.UserName = email;
                    p.Email = email;
                    p.EmailConfirmed = false;
                    Cuentas.Validar(await um.UpdateSecurityStampAsync(p));
                }
                else
                    Cuentas.Validar(await um.UpdateAsync(p));
                return Results.NoContent();
            }
        );
        a.MapDelete("/usuarios/{id:int}", async (int id, Datos d, UserManager<Persona> um, ClaimsPrincipal u) =>
        {
            var p = await Gestionable(id, d, um);
            Exigir(
                !p.Demo
                    && !await d.Set<Ficha>().AnyAsync(f => f.PersonaId == id)
                    && !await d.Set<Caso>().AnyAsync(c => c.ClienteId == id)
                    && !await d.Set<Documento>().AnyAsync(x => x.PropietarioId == id)
                    && !await d.Set<Favorito>().AnyAsync(x => x.PersonaId == id),
                "Esta cuenta es de demostración o tiene registros vinculados. Puedes suspenderla para conservar su historial.",
                409
            );
            await d.Set<Aviso>().Where(x => x.PersonaId == id).ExecuteDeleteAsync();
            await d.UserRoles.Where(x => x.UserId == id).ExecuteDeleteAsync();
            Cuentas.Validar(await um.DeleteAsync(p));
            Registrar(d,u,"Usuarios",id,p.Nombre,"Cuenta eliminada");
            return Results.NoContent();
        });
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
                    ficha = d.Set<Ficha>().Where(x => x.PersonaId == p.Id).Select(x => (int?)x.Id).FirstOrDefault(),
                    motivoBloqueo = p.Activo ? null : d.Set<EventoAdmin>().Where(x => x.Modulo == "Usuarios" && x.RegistroId == p.Id && x.Accion == "Bloqueo")
                        .OrderByDescending(x => x.Id).Select(x => x.Motivo).FirstOrDefault(),
                }
            ).ToListAsync()
        );
        a.MapPut(
            "/usuarios/{id:int}",
            async (int id, Activacion v, Datos d, UserManager<Persona> um, ClaimsPrincipal u) =>
            {
                var p = await Gestionable(id, d, um);
                Exigir(v.Activo.HasValue, "Indica la acción solicitada.");
                bool activar = v.Activo == true;
                Exigir(p.Activo != activar, "La cuenta ya tiene ese estado. Actualiza la lista.", 409);
                Exigir(activar || !string.IsNullOrWhiteSpace(v.Motivo), "Escribe el motivo del bloqueo.");
                var motivo = Texto(v.Motivo, 600, !activar);
                Registrar(d,u,"Usuarios",id,p.Nombre,activar ? "Desbloqueo" : "Bloqueo",motivo);
                p.Activo = activar;
                Cuentas.Validar(await um.UpdateSecurityStampAsync(p));
                d.Avisar(id, (activar ? "Cuenta desbloqueada. " : "Cuenta bloqueada. ") + motivo);
                return Results.NoContent();
            }
        );
        a.MapGet("/especialidades", (Datos d) =>
            d.Set<Especialidad>()
                .OrderBy(x => x.Nombre)
                .Select(x => new
                {
                    x.Id,
                    x.Nombre,
                    x.Activa,
                    fichas = d.Set<Area>().Count(y => y.EspecialidadId == x.Id),
                    casos = d.Set<Caso>().Count(y => y.EspecialidadId == x.Id),
                })
                .ToListAsync()
        );
        a.MapPost("/especialidades", async (EspecialEntrada v, Datos d, ClaimsPrincipal u) =>
        {
            var nombre = Texto(v.Nombre, 80);
            Exigir(
                !await d.Set<Especialidad>().AnyAsync(x => x.Nombre == nombre),
                "Ya existe una especialidad con ese nombre.",
                409
            );
            var e = new Especialidad { Nombre = nombre, Activa = v.Activa };
            d.Add(e);
            await d.SaveChangesAsync();
            Registrar(d,u,"Especialidades",e.Id,nombre,"Especialidad creada");
            return new { e.Id };
        });
        a.MapPut("/especialidades/{id:int}", async (int id, EspecialEntrada v, Datos d, ClaimsPrincipal u) =>
        {
            var e = await d.FindAsync<Especialidad>(id)
                ?? throw new Regla("Especialidad no disponible.", 404);
            var nombre = Texto(v.Nombre, 80);
            Exigir(
                !await d.Set<Especialidad>().AnyAsync(x => x.Id != id && x.Nombre == nombre),
                "Ya existe una especialidad con ese nombre.",
                409
            );
            if (nombre != e.Nombre || v.Activa != e.Activa)
            {
                Registrar(d,u,"Especialidades",id,nombre,v.Activa != e.Activa ? (v.Activa?"Activación":"Desactivación"):"Cambio de nombre",e.Nombre != nombre ? "Antes se llamaba " + e.Nombre : "");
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
        a.MapDelete("/especialidades/{id:int}", async (int id, Datos d, ClaimsPrincipal u) =>
        {
            var e = await d.FindAsync<Especialidad>(id)
                ?? throw new Regla("Especialidad no disponible.", 404);
            Exigir(
                !await d.Set<Area>().AnyAsync(x => x.EspecialidadId == id)
                    && !await d.Set<Caso>().AnyAsync(x => x.EspecialidadId == id),
                "Esta especialidad tiene fichas o casos. Desactívala para conservar su historial.",
                409
            );
            Registrar(d,u,"Especialidades",id,e.Nombre,"Especialidad eliminada");
            d.Remove(e);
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
        a.MapPost("/resenas/{id:int}", async (int id, Decision v, Datos d, ClaimsPrincipal u) =>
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
            Registrar(d,u,"Reseñas",id,"Reseña " + id,r.Oculta?"Ocultada":"Publicada",r.Motivo);
            var txt = r.Oculta ? "Reseña oculta: " + r.Motivo : "Reseña publicada tras revisión.";
            d.Avisar(r.Caso.ClienteId, txt);
            d.Avisar(r.Caso.Ficha.PersonaId, txt);
            return Results.NoContent();
        });
    }
}
