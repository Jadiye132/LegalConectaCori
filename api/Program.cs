using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<Datos>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("LegalConecta"))
);
builder
    .Services.AddIdentity<Persona, IdentityRole<int>>(o =>
    {
        o.User.RequireUniqueEmail = true;
        o.Password.RequiredLength = 10;
        o.Lockout.MaxFailedAccessAttempts = 6;
    })
    .AddEntityFrameworkStores<Datos>()
    .AddDefaultTokenProviders();
builder.Services.ConfigureApplicationCookie(o =>
{
    o.Cookie.Name = "LegalConecta.Sesion";
    o.Cookie.HttpOnly = true;
    o.Cookie.SameSite = SameSiteMode.Strict;
    o.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    o.Events.OnRedirectToLogin = c =>
    {
        c.Response.StatusCode = 401;
        return Task.CompletedTask;
    };
    o.Events.OnRedirectToAccessDenied = c =>
    {
        c.Response.StatusCode = 403;
        return Task.CompletedTask;
    };
    o.Events.OnValidatePrincipal = async c =>
    {
        var users = c.HttpContext.RequestServices.GetRequiredService<UserManager<Persona>>();
        var p = c.Principal is null ? null : await users.GetUserAsync(c.Principal);
        if (
            p is null
            || !p.Activo
            || p.SecurityStamp != c.Principal!.FindFirstValue("AspNet.Identity.SecurityStamp")
        )
        {
            c.RejectPrincipal();
            return;
        }
        c.ReplacePrincipal(
            await c
                .HttpContext.RequestServices.GetRequiredService<SignInManager<Persona>>()
                .CreateUserPrincipalAsync(p)
        );
    };
});
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = 28 * 1024 * 1024);
builder.Services.AddAuthorization();
builder.Services.AddHostedService<CierreDeLlamadas>();
var app = builder.Build();
if (args.Contains("--demo"))
{
    if (!app.Environment.IsDevelopment())
        throw new InvalidOperationException("La demostración se prepara en Development.");
    using var scope = app.Services.CreateScope();
    await Semilla.Crear(scope.ServiceProvider);
    return;
}
app.Use(
    async (ctx, next) =>
    {
        ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
        ctx.Response.Headers.CacheControl = "no-store";
        if (
            ctx.Request.Method != "GET"
            && ctx.Request.Path.StartsWithSegments("/api")
            && ctx.Request.Headers["X-LegalConecta"] != "web"
        )
        {
            ctx.Response.StatusCode = 403;
            await ctx.Response.WriteAsJsonAsync(new { error = "Solicitud no autorizada." });
            return;
        }
        try
        {
            await next();
        }
        catch (Exception ex) when (!ctx.Response.HasStarted)
        {
            var (status, msg) = ex switch
            {
                Regla r => (r.Status, r.Message),
                BadHttpRequestException b => (
                    b.StatusCode,
                    "Revisa el formato de los datos enviados."
                ),
                InvalidDataException => (
                    400,
                    "El archivo supera el límite o tiene formato incorrecto."
                ),
                DbUpdateException or SqlException { Number: 1205 } => (
                    409,
                    "Los datos cambiaron o ya existen. Actualiza e intenta nuevamente."
                ),
                _ => (500, "No se pudo completar la operación."),
            };
            if (status >= 500)
                app.Logger.LogError(ex, "Error de la API");
            ctx.Response.StatusCode = status;
            await ctx.Response.WriteAsJsonAsync(new { error = msg });
        }
    }
);
app.UseAuthentication();
app.UseAuthorization();
var api = app.MapGroup("/api");
api.AddEndpointFilter(
    async (context, next) =>
    {
        var http = context.HttpContext;
        if (http.Request.Method == "GET")
            return await next(context);
        var db = http.RequestServices.GetRequiredService<Datos>();
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var result = await next(context);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return result;
    }
);
Cuentas.Map(api);
Directorio.Map(api);
Postulaciones.Map(api);
Casos.Map(api);
Colaboracion.Map(api);
Telefonia.Map(api);
Administracion.Map(api);
app.Run();

public class Regla(string mensaje, int status = 400) : Exception(mensaje)
{
    public int Status => status;
}

public static class Reglas
{
    public static int Id(this ClaimsPrincipal p) =>
        int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public static void Exigir(bool condicion, string texto, int status = 400)
    {
        if (!condicion)
            throw new Regla(texto, status);
    }

    public static string Texto(string? valor, int max, bool requerido = true)
    {
        var s = valor?.Trim() ?? "";
        Exigir(
            s.Length <= max && (!requerido || s.Length > 0),
            "Completa los campos obligatorios y revisa su longitud."
        );
        return s;
    }

    public static void Avisar(this Datos d, int usuario, string texto) =>
        d.Add(new Aviso { PersonaId = usuario, Texto = texto });

    public static IQueryable<Ficha> Publicas(this Datos d) =>
        d.Set<Ficha>().Where(f => f.Publicada && f.Estado == "Aprobada" && f.Persona.Activo);

    public static IQueryable<Ficha> Completas(this Datos d) =>
        d.Set<Ficha>()
            .Include(x => x.Persona)
            .Include(x => x.Areas)
                .ThenInclude(x => x.Especialidad)
            .Include(x => x.Estudios)
            .Include(x => x.Empleos)
            .AsSplitQuery();
}
