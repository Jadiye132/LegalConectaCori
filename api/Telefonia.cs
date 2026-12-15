using System.Data;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using static Reglas;

public record Oferta(int CasoId, bool Video, string Sdp);

public record RespuestaRtc(string Sdp);

public class LlamadaActiva
{
    public Guid Id { get; set; }
    public int CasoId { get; set; }
    public int Origen { get; set; }
    public int Destino { get; set; }
    public bool Video { get; set; }
    public string Oferta { get; set; } = "";
    public string? Respuesta { get; set; }
    public DateTime? Contestada { get; set; }
    public DateTime OrigenHasta { get; set; }
    public DateTime DestinoHasta { get; set; }
}

public static class Telefonia
{
    // Los dos participantes pueden colgar o renovar al mismo tiempo.
    // Serializar antes de leer evita que aparezcan dos eventos para una llamada.
    internal static Task Bloquear(Datos d) =>
        d.Database.ExecuteSqlRawAsync(
            """
            DECLARE @r int;
            EXEC @r=sys.sp_getapplock @Resource=N'LegalConecta:llamadas',
                @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=8000;
            IF @r < 0 THROW 51001, 'No se pudo sincronizar la llamada.', 1;
            """
        );

    static IQueryable<LlamadaActiva> Mias(Datos d, int uid) =>
        d.Set<LlamadaActiva>().Where(s => s.Origen == uid || s.Destino == uid);

    internal static void Finalizar(Datos d, LlamadaActiva s, DateTime fin, bool rechazada = false)
    {
        var prefijo = s.Video ? "Videollamada" : "Llamada";
        var resultado =
            s.Contestada.HasValue ? "finalizada"
            : rechazada ? "rechazada"
            : "perdida";
        d.Add(
            new Mensaje
            {
                CasoId = s.CasoId,
                AutorId = s.Origen,
                VideoLlamada = s.Video,
                Texto = $"{prefijo} {resultado}",
                Fecha = fin,
                Segundos = s.Contestada is DateTime inicio
                    ? Math.Max(0, (int)(fin - inicio).TotalSeconds)
                    : null,
            }
        );
        d.Avisar(s.Destino, $"{prefijo} {resultado} en el caso #{s.CasoId}.");
        d.Remove(s);
    }

    public static void Map(RouteGroupBuilder api)
    {
        var g = api.MapGroup("/llamadas")
            .RequireAuthorization(p => p.RequireRole("Cliente", "Abogado"));
        g.AddEndpointFilter(
            async (ctx, next) =>
            {
                if (ctx.HttpContext.Request.Method != "GET")
                    await Bloquear(ctx.HttpContext.RequestServices.GetRequiredService<Datos>());
                return await next(ctx);
            }
        );

        async Task<IResult> Leer(Datos d, ClaimsPrincipal u, Guid? activa)
        {
            var uid = u.Id();
            var s = await Mias(d, uid).FirstOrDefaultAsync();
            if (s == null)
                return Results.Json((object?)null);
            var c = await Casos.Leer(s.CasoId, d, u);
            var ahora = DateTime.UtcNow;
            if (
                s.OrigenHasta <= ahora
                || s.DestinoHasta <= ahora
                || c.Estado is not ("Aceptado" or "En curso")
            )
                return Results.Json((object?)null);
            if (activa == s.Id)
            {
                if (uid == s.Origen)
                    s.OrigenHasta = ahora.AddSeconds(60);
                else if (s.Contestada.HasValue)
                    s.DestinoHasta = ahora.AddSeconds(60);
            }
            return Results.Json(
                new
                {
                    s.Id,
                    s.CasoId,
                    s.Video,
                    entrante = uid == s.Destino,
                    nombre = c.ClienteId == uid ? c.Ficha.Nombre : c.Cliente.Nombre,
                    oferta = uid == s.Destino ? s.Oferta : null,
                    respuesta = uid == s.Origen
                        ? s.Respuesta
                        : (s.Contestada.HasValue ? "aceptada" : null),
                }
            );
        }

        g.MapGet("", (Datos d, ClaimsPrincipal u) => Leer(d, u, null));
        g.MapPost("/sincronizar", (Datos d, ClaimsPrincipal u, Guid activa) => Leer(d, u, activa));
        g.MapGet("/ice", (IConfiguration cfg) =>
            cfg.GetSection("Llamadas:IceServers")
                .GetChildren()
                .Select(s => new
                {
                    urls = s["Urls"],
                    username = s["Username"],
                    credential = s["Credential"],
                })
                .Where(s => !string.IsNullOrEmpty(s.urls))
        );
        g.MapPost("", async (Oferta v, Datos d, ClaimsPrincipal u) =>
        {
            var c = await Colaboracion.Acceso(d, u, v.CasoId, true);
            Exigir(v.Sdp?.Length is > 0 and < 100000, "Oferta de llamada inválida.");
            var uid = u.Id();
            var otro = c.ClienteId == uid ? c.Ficha.PersonaId : c.ClienteId;
            Exigir(
                !await d.Set<LlamadaActiva>()
                    .AnyAsync(s =>
                        s.Origen == uid || s.Destino == uid || s.Origen == otro || s.Destino == otro
                    ),
                "Uno de los participantes ya está en una llamada.",
                409
            );
            var fin = DateTime.UtcNow.AddSeconds(45);
            var s = new LlamadaActiva
            {
                Id = Guid.NewGuid(),
                CasoId = c.Id,
                Origen = uid,
                Destino = otro,
                Video = v.Video,
                Oferta = v.Sdp!,
                OrigenHasta = fin,
                DestinoHasta = fin,
            };
            d.Add(s);
            return new { s.Id };
        });
        g.MapPost(
            "/{id:guid}/respuesta",
            async (Guid id, RespuestaRtc v, Datos d, ClaimsPrincipal u) =>
            {
                var s = await Mias(d, u.Id()).SingleOrDefaultAsync(s => s.Id == id)
                    ?? throw new Regla("La llamada terminó.", 404);
                Exigir(s.Destino == u.Id(), "Acceso denegado.", 403);
                await Colaboracion.Acceso(d, u, s.CasoId, true);
                var ahora = DateTime.UtcNow;
                Exigir(
                    !s.Contestada.HasValue && s.DestinoHasta > ahora && s.OrigenHasta > ahora,
                    "La llamada terminó o ya fue atendida.",
                    409
                );
                Exigir(v.Sdp?.Length is > 0 and < 100000, "Respuesta de llamada inválida.");
                s.Respuesta = v.Sdp;
                s.Contestada = ahora;
                s.DestinoHasta = ahora.AddSeconds(60);
                return Results.NoContent();
            }
        );
        g.MapDelete("/{id:guid}", async (Guid id, Datos d, ClaimsPrincipal u, bool? rechazar) =>
        {
            var s = await Mias(d, u.Id()).SingleOrDefaultAsync(s => s.Id == id);
            if (s != null)
                Finalizar(d, s, DateTime.UtcNow, rechazar == true && s.Destino == u.Id());
            return Results.NoContent();
        });
    }
}

public sealed class CierreDeLlamadas(IServiceScopeFactory scopes, ILogger<CierreDeLlamadas> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var reloj = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (await reloj.WaitForNextTickAsync(ct))
        {
            try
            {
                using var scope = scopes.CreateScope();
                var d = scope.ServiceProvider.GetRequiredService<Datos>();
                await using var tx = await d.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    ct
                );
                await Telefonia.Bloquear(d);
                var ahora = DateTime.UtcNow;
                var vencidas = await d.Set<LlamadaActiva>()
                    .Where(s => s.OrigenHasta <= ahora || s.DestinoHasta <= ahora)
                    .ToListAsync(ct);
                foreach (var s in vencidas)
                    Telefonia.Finalizar(d, s, ahora);
                await d.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                log.LogWarning(ex, "No se pudo actualizar el historial de llamadas.");
            }
        }
    }
}
