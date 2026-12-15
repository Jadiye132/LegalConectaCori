using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Mail;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public record Acceso(string Email, string Password, string? Nombre);

public record PerfilEntrada(string Nombre, string Ciudad);

public record CorreoEntrada(string Email);

public record ClaveEntrada(string Email, string Token, string Password);

public static class Cuentas
{
    public static void Map(RouteGroupBuilder a)
    {
        a.MapPost(
            "/registro",
            async (
                Acceso v,
                UserManager<Persona> um,
                RoleManager<IdentityRole<int>> rm,
                SignInManager<Persona> sm
            ) =>
            {
                var email = Texto(v.Email, 200);
                Exigir(new EmailAddressAttribute().IsValid(email), "Escribe un correo válido.");
                var p = new Persona
                {
                    Email = email,
                    UserName = email,
                    Nombre = Texto(v.Nombre, 120),
                };
                var r = await um.CreateAsync(p, v.Password ?? "");
                Validar(r);
                await Rol(rm, "Cliente");
                Validar(await um.AddToRoleAsync(p, "Cliente"));
                await sm.SignInAsync(p, false);
                return Results.Ok(new { p.Id });
            }
        );
        a.MapPost("/sesion", async (Acceso v, UserManager<Persona> um, SignInManager<Persona> sm, Datos d) =>
        {
            var p = await um.FindByEmailAsync(Texto(v.Email, 200));
            // Comprobar credenciales sin emitir una cookie para cuentas bloqueadas.
            if (p is { Activo: false } && (await sm.CheckPasswordSignInAsync(p, v.Password ?? "", true)).Succeeded)
            {
                var motivo = await d.Set<EventoAdmin>()
                    .Where(x => x.Modulo == "Usuarios" && x.RegistroId == p.Id && x.Accion == "Bloqueo")
                    .OrderByDescending(x => x.Id).Select(x => x.Motivo).FirstOrDefaultAsync();
                return Results.Json(new { error = "Tu cuenta está bloqueada. " + (motivo ?? "Consulta con administración.") }, statusCode: 403);
            }
            if (
                p == null
                || !p.Activo
                || !(await sm.PasswordSignInAsync(p, v.Password ?? "", false, true)).Succeeded
            )
                return Results.Json(
                    new { error = "Revisa tu correo y contraseña o el estado de tu cuenta." },
                    statusCode: 401
                );
            return Results.Ok(new { p.Id });
        });
        a.MapPost("/salir", async (SignInManager<Persona> sm) =>
        {
            await sm.SignOutAsync();
            return Results.NoContent();
        });
        a.MapGet("/yo", async (ClaimsPrincipal u, UserManager<Persona> um) =>
            {
                var p = (await um.GetUserAsync(u))!;
                return new
                {
                    p.Id,
                    p.Nombre,
                    p.Email,
                    p.Ciudad,
                    p.Demo,
                    rol = (await um.GetRolesAsync(p)).Single(),
                };
            })
            .RequireAuthorization();
        a.MapPut("/yo", async (PerfilEntrada v, ClaimsPrincipal u, UserManager<Persona> um) =>
            {
                var p = (await um.GetUserAsync(u))!;
                p.Nombre = Texto(v.Nombre, 120);
                p.Ciudad = Texto(v.Ciudad, 70, false);
                Validar(await um.UpdateAsync(p));
                return Results.NoContent();
            })
            .RequireAuthorization();
        a.MapPost(
            "/recuperar",
            async (
                CorreoEntrada v,
                UserManager<Persona> um,
                IConfiguration cfg,
                IWebHostEnvironment env
            ) =>
            {
                var p = await um.FindByEmailAsync(Texto(v.Email, 200));
                if (p is { Activo: true })
                {
                    var token = await um.GeneratePasswordResetTokenAsync(p);
                    var link =
                        cfg["FrontendUrl"]!.TrimEnd('/')
                        + "/#restablecer?email="
                        + Uri.EscapeDataString(p.Email!)
                        + "&token="
                        + Uri.EscapeDataString(token);
                    using var mail = new MailMessage(
                        cfg["Mail:From"]!,
                        p.Email!,
                        "Recupera tu acceso a LegalConecta",
                        "Abre este enlace para elegir una nueva contraseña:\n" + link
                    );
                    using var smtp = new SmtpClient();
                    if (string.IsNullOrWhiteSpace(cfg["Mail:Host"]) && env.IsDevelopment())
                    {
                        var dir = Path.Combine(env.ContentRootPath, "correo-local");
                        Directory.CreateDirectory(dir);
                        smtp.DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory;
                        smtp.PickupDirectoryLocation = dir;
                    }
                    else
                    {
                        smtp.Host = cfg["Mail:Host"]
                            ?? throw new Regla("Falta configurar el correo.", 503);
                        smtp.Port = cfg.GetValue<int>("Mail:Port");
                        smtp.EnableSsl = cfg.GetValue<bool>("Mail:Tls");
                        if (cfg["Mail:Usuario"] is string user)
                            smtp.Credentials = new NetworkCredential(user, cfg["Mail:Password"]);
                    }
                    await smtp.SendMailAsync(mail);
                }
                return new
                {
                    mensaje = "Si la cuenta está activa, recibirás las instrucciones de recuperación.",
                };
            }
        );
        a.MapPost("/restablecer", async (ClaveEntrada v, UserManager<Persona> um) =>
        {
            var p = await um.FindByEmailAsync(Texto(v.Email, 200))
                ?? throw new Regla("El enlace no es válido.");
            Validar(await um.ResetPasswordAsync(p, v.Token, v.Password));
            return Results.NoContent();
        });
        a.MapGet("/avisos", (ClaimsPrincipal u, Datos d) =>
                d.Set<Aviso>()
                    .Where(x => x.PersonaId == u.Id())
                    .OrderByDescending(x => x.Id)
                    .ToListAsync()
            )
            .RequireAuthorization();
        a.MapPost("/avisos/leidos", async (ClaimsPrincipal u, Datos d) =>
            {
                await d.Set<Aviso>()
                    .Where(x => x.PersonaId == u.Id() && !x.Leido)
                    .ExecuteUpdateAsync(s => s.SetProperty(x => x.Leido, true));
                return Results.NoContent();
            })
            .RequireAuthorization();
    }

    public static async Task Rol(RoleManager<IdentityRole<int>> rm, string nombre)
    {
        if (!await rm.RoleExistsAsync(nombre))
            Validar(await rm.CreateAsync(new IdentityRole<int>(nombre)));
    }

    public static void Validar(IdentityResult r)
    {
        if (r.Succeeded)
            return;
        var c = r.Errors.First().Code;
        throw new Regla(
            c.StartsWith("Password")
                ? "Usa al menos 10 caracteres con mayúscula, minúscula, número y símbolo."
            : c.StartsWith("Duplicate") ? "El correo o el registro ya existe."
            : c == "InvalidToken" ? "El enlace venció o ya fue utilizado."
            : "Revisa los datos de la cuenta."
        );
    }
}
