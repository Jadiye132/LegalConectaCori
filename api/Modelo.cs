using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

public class Persona : IdentityUser<int>
{
    [MaxLength(120)]
    public string Nombre { get; set; } = "";

    [MaxLength(70)]
    public string Ciudad { get; set; } = "";
    public bool Activo { get; set; } = true;
    public bool Demo { get; set; }
}

public class Especialidad
{
    public int Id { get; set; }

    [MaxLength(80)]
    public string Nombre { get; set; } = "";
    public bool Activa { get; set; } = true;
}

public class Ficha
{
    public int Id { get; set; }
    public int PersonaId { get; set; }
    public Persona Persona { get; set; } = null!;

    [MaxLength(24)]
    public string Estado { get; set; } = "Borrador";
    public bool Publicada { get; set; }
    public bool Disponible { get; set; } = true;

    [MaxLength(120)]
    public string Nombre { get; set; } = "";

    [MaxLength(30)]
    public string Telefono { get; set; } = "";

    [MaxLength(70)]
    public string Ciudad { get; set; } = "";

    [MaxLength(70)]
    public string Departamento { get; set; } = "";

    [MaxLength(180)]
    public string Direccion { get; set; } = "";

    [MaxLength(60)]
    public string Matricula { get; set; } = "";

    [MaxLength(120)]
    public string Entidad { get; set; } = "";
    public int Anios { get; set; }

    [MaxLength(1600)]
    public string Presentacion { get; set; } = "";

    [MaxLength(140)]
    public string Idiomas { get; set; } = "";

    [MaxLength(16)]
    public string Modalidad { get; set; } = "Ambas";

    [MaxLength(180)]
    public string Horarios { get; set; } = "";
    public List<string> Respuestas { get; set; } = [];
    public bool Veracidad { get; set; }
    public bool Condiciones { get; set; }
    public DateTime Actualizada { get; set; } = DateTime.UtcNow;
    public List<Area> Areas { get; set; } = [];
    public List<Estudio> Estudios { get; set; } = [];
    public List<Empleo> Empleos { get; set; } = [];
}

public class Area
{
    public int FichaId { get; set; }
    public int EspecialidadId { get; set; }
    public Especialidad Especialidad { get; set; } = null!;
    public bool Principal { get; set; }
}

public class Estudio
{
    public int? RespaldoId { get; set; }
    public int Id { get; set; }
    public int FichaId { get; set; }

    [MaxLength(140)]
    public string Titulo { get; set; } = "";

    [MaxLength(140)]
    public string Universidad { get; set; } = "";

    [MaxLength(80)]
    public string Pais { get; set; } = "";
    public DateOnly? Inicio { get; set; }
    public DateOnly? Fin { get; set; }
}

public class Empleo
{
    public int Id { get; set; }
    public int FichaId { get; set; }

    [MaxLength(140)]
    public string Institucion { get; set; } = "";

    [MaxLength(140)]
    public string Cargo { get; set; } = "";
    public DateOnly? Inicio { get; set; }
    public DateOnly? Fin { get; set; }
    public bool Actualmente { get; set; }

    [MaxLength(1000)]
    public string Funciones { get; set; } = "";

    [MaxLength(240)]
    public string Areas { get; set; } = "";
}

public class Revision
{
    public int Id { get; set; }
    public int FichaId { get; set; }
    public int ResponsableId { get; set; }
    public Persona Responsable { get; set; } = null!;

    [MaxLength(24)]
    public string Estado { get; set; } = "";

    [MaxLength(1000)]
    public string Motivo { get; set; } = "";
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

public class Caso
{
    public int ClienteLeido { get; set; }
    public int AbogadoLeido { get; set; }
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public Persona Cliente { get; set; } = null!;
    public int FichaId { get; set; }
    public Ficha Ficha { get; set; } = null!;
    public int EspecialidadId { get; set; }
    public Especialidad Especialidad { get; set; } = null!;

    [MaxLength(150)]
    public string Asunto { get; set; } = "";

    [MaxLength(4000)]
    public string Descripcion { get; set; } = "";

    [MaxLength(70)]
    public string Ciudad { get; set; } = "";

    [MaxLength(20)]
    public string Modalidad { get; set; } = "";

    [MaxLength(200)]
    public string Contacto { get; set; } = "";

    [MaxLength(16)]
    public string Estado { get; set; } = "Pendiente";

    [MaxLength(2000)]
    public string NotaPrivada { get; set; } = "";
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

public class Cambio
{
    public int Id { get; set; }
    public int CasoId { get; set; }
    public int AutorId { get; set; }

    [MaxLength(16)]
    public string Estado { get; set; } = "";

    [MaxLength(1500)]
    public string Texto { get; set; } = "";
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

public class Mensaje
{
    public bool? VideoLlamada { get; set; }
    public int? Segundos { get; set; }
    public int? ArchivoId { get; set; }
    public ArchivoSala? Archivo { get; set; }
    public int Id { get; set; }
    public int CasoId { get; set; }
    public int AutorId { get; set; }
    public Persona Autor { get; set; } = null!;

    [MaxLength(2000)]
    public string Texto { get; set; } = "";
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

public class Documento
{
    public int Id { get; set; }
    public int PropietarioId { get; set; }
    public int? CasoId { get; set; }
    public int? FichaId { get; set; }

    [MaxLength(40)]
    public string Tipo { get; set; } = "";

    [MaxLength(150)]
    public string Nombre { get; set; } = "";

    [MaxLength(60)]
    public string Mime { get; set; } = "";
    public byte[] Datos { get; set; } = [];
}

public class Favorito
{
    public int PersonaId { get; set; }
    public int FichaId { get; set; }
}

public class Resena
{
    public int Id { get; set; }
    public int CasoId { get; set; }
    public Caso Caso { get; set; } = null!;
    public int Puntos { get; set; }

    [MaxLength(1400)]
    public string Texto { get; set; } = "";

    [MaxLength(1000)]
    public string Respuesta { get; set; } = "";
    public bool Reportada { get; set; }
    public bool Oculta { get; set; }

    [MaxLength(500)]
    public string Motivo { get; set; } = "";
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

public class Aviso
{
    public int Id { get; set; }
    public int PersonaId { get; set; }

    [MaxLength(1200)]
    public string Texto { get; set; } = "";
    public bool Leido { get; set; }
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

// Los identificadores de destino conservan el historial aunque se retire el registro.
public class EventoAdmin
{
    public long Id { get; set; }
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
    public int ResponsableId { get; set; }
    public Persona Responsable { get; set; } = null!;
    [MaxLength(32)] public string Modulo { get; set; } = "";
    public int RegistroId { get; set; }
    [MaxLength(160)] public string Referencia { get; set; } = "";
    [MaxLength(64)] public string Accion { get; set; } = "";
    [MaxLength(1000)] public string Motivo { get; set; } = "";
}

public class Datos(DbContextOptions<Datos> options)
    : IdentityDbContext<Persona, IdentityRole<int>, int>(options)
{
    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Entity<EventoAdmin>().ToTable("ActividadAdministrativa", t =>
            t.HasCheckConstraint("CK_Actividad_Motivo", "[Accion] NOT IN (N'Bloqueo',N'Rechazada',N'Requiere correcciones') OR LEN(LTRIM(RTRIM([Motivo]))) > 0"));
        b.Entity<EventoAdmin>().HasIndex(x => new { x.Modulo, x.RegistroId, x.Id });
        b.Entity<EventoAdmin>().HasIndex(x => x.Fecha);
        b.Entity<Persona>()
            .HasIndex(x => x.NormalizedEmail)
            .IsUnique()
            .HasFilter("[NormalizedEmail] IS NOT NULL");
        b.Entity<Ficha>().HasIndex(x => x.PersonaId).IsUnique();
        b.Entity<Ficha>()
            .HasIndex(x => new
            {
                x.Estado,
                x.Publicada,
                x.Ciudad,
            });
        b.Entity<Ficha>()
            .HasIndex(x => x.Matricula)
            .IsUnique()
            .HasFilter("[Matricula] <> N'' AND [Estado] = N'Aprobada'");
        b.Entity<Ficha>()
            .ToTable("Fichas", t =>
            {
                t.HasCheckConstraint("CK_Ficha_Experiencia", "[Anios] BETWEEN 0 AND 65");
                t.HasCheckConstraint(
                    "CK_Ficha_Estado",
                    "[Estado] IN (N'Borrador',N'Pendiente',N'Requiere correcciones',N'Aprobada',N'Rechazada') AND ([Publicada]=0 OR [Estado]=N'Aprobada')"
                );
            });
        b.Entity<Especialidad>().HasIndex(x => x.Nombre).IsUnique();
        b.Entity<Area>().HasKey(x => new { x.FichaId, x.EspecialidadId });
        b.Entity<Area>().HasIndex(x => x.FichaId).IsUnique().HasFilter("[Principal] = 1");
        b.Entity<Estudio>().HasOne<Documento>().WithMany().HasForeignKey(x => x.RespaldoId);
        b.Entity<Estudio>()
            .ToTable("Estudios", t =>
                t.HasCheckConstraint(
                    "CK_Estudio_Fechas",
                    "[Fin] IS NULL OR [Inicio] IS NULL OR [Fin]>=[Inicio]"
                )
            );
        b.Entity<Empleo>()
            .ToTable("Empleos", t =>
                t.HasCheckConstraint(
                    "CK_Empleo_Fechas",
                    "([Fin] IS NULL OR [Inicio] IS NULL OR [Fin]>=[Inicio]) AND ([Actualmente]=0 OR [Fin] IS NULL)"
                )
            );
        b.Entity<Revision>().HasOne<Ficha>().WithMany().HasForeignKey(x => x.FichaId);
        b.Entity<Caso>().HasIndex(x => new { x.ClienteId, x.Estado });
        b.Entity<Caso>().HasIndex(x => new { x.FichaId, x.Estado });
        b.Entity<Caso>()
            .ToTable("Casos", t =>
                t.HasCheckConstraint(
                    "CK_Caso_Estado",
                    "[Estado] IN (N'Pendiente',N'Aceptado',N'En curso',N'Finalizado',N'Rechazado',N'Cancelado')"
                )
            );
        b.Entity<Cambio>().HasOne<Caso>().WithMany().HasForeignKey(x => x.CasoId);
        b.Entity<Cambio>().HasOne<Persona>().WithMany().HasForeignKey(x => x.AutorId);
        b.Entity<Mensaje>().HasOne<Caso>().WithMany().HasForeignKey(x => x.CasoId);
        b.Entity<Documento>().HasOne<Persona>().WithMany().HasForeignKey(x => x.PropietarioId);
        b.Entity<Documento>().HasOne<Caso>().WithMany().HasForeignKey(x => x.CasoId);
        b.Entity<Documento>().HasOne<Ficha>().WithMany().HasForeignKey(x => x.FichaId);
        b.Entity<Documento>()
            .HasIndex(x => new { x.FichaId, x.Tipo })
            .IsUnique()
            .HasFilter("[FichaId] IS NOT NULL");
        b.Entity<Documento>()
            .ToTable("Documentos", t =>
                t.HasCheckConstraint(
                    "CK_Documento_Destino",
                    "([Tipo]=N'Adjunto' AND [FichaId] IS NULL) OR ([Tipo]<>N'Adjunto' AND [FichaId] IS NOT NULL AND [CasoId] IS NULL)"
                )
            );
        b.Entity<Favorito>().HasKey(x => new { x.PersonaId, x.FichaId });
        b.Entity<Favorito>().HasOne<Persona>().WithMany().HasForeignKey(x => x.PersonaId);
        b.Entity<Favorito>().HasOne<Ficha>().WithMany().HasForeignKey(x => x.FichaId);
        b.Entity<Resena>().HasIndex(x => x.CasoId).IsUnique();
        b.Entity<Resena>()
            .ToTable("Resenas", t =>
                t.HasCheckConstraint("CK_Resena_Puntos", "[Puntos] BETWEEN 1 AND 5")
            );
        b.Entity<Aviso>().HasOne<Persona>().WithMany().HasForeignKey(x => x.PersonaId);
        b.Entity<Aviso>()
            .HasIndex(x => new
            {
                x.PersonaId,
                x.Leido,
                x.Fecha,
            });
        b.Entity<LlamadaActiva>().HasOne<Caso>().WithMany().HasForeignKey(x => x.CasoId);
        b.Entity<LlamadaActiva>().HasOne<Persona>().WithMany().HasForeignKey(x => x.Origen);
        b.Entity<LlamadaActiva>().HasOne<Persona>().WithMany().HasForeignKey(x => x.Destino);
        b.Entity<LlamadaActiva>().HasIndex(x => x.CasoId).IsUnique();
        b.Entity<Mensaje>().HasIndex(x => new { x.CasoId, x.Id });
        b.Entity<ArchivoSala>().HasOne<Caso>().WithMany().HasForeignKey(x => x.CasoId);
        b.Entity<Cuota>().HasOne<Caso>().WithMany().HasForeignKey(x => x.CasoId);
        b.Entity<Cuota>().HasOne<ArchivoSala>().WithMany().HasForeignKey(x => x.QrId);
        b.Entity<Cuota>().HasOne<ArchivoSala>().WithMany().HasForeignKey(x => x.ReciboId);
        b.Entity<Cuota>().HasIndex(x => new { x.CasoId, x.Orden }).IsUnique();
        b.Entity<Cuota>()
            .ToTable("Cuotas", t =>
            {
                t.HasCheckConstraint(
                    "CK_Cuota_Importe",
                    "[Importe] > 0 AND [Orden] BETWEEN 1 AND 12"
                );
                t.HasCheckConstraint(
                    "CK_Cuota_Recibo",
                    "([Enviada] IS NULL AND [ReciboId] IS NULL AND [Confirmada] IS NULL) OR ([Enviada] IS NOT NULL AND [ReciboId] IS NOT NULL)"
                );
            });
        foreach (var fk in b.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.NoAction;
    }
}
