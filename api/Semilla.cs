using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

public static class Semilla
{
    public static async Task Crear(IServiceProvider sp)
    {
        var db = sp.GetRequiredService<Datos>();
        var users = sp.GetRequiredService<UserManager<Persona>>();
        var roles = sp.GetRequiredService<RoleManager<IdentityRole<int>>>();
        var cfg = sp.GetRequiredService<IConfiguration>();
        var pass = cfg["Demo:Password"]
            ?? throw new InvalidOperationException(
                "Configura Demo:Password para crear las cuentas de muestra."
            );
        await using var tx = await db.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable
        );
        foreach (var r in new[] { "Administrador", "Abogado", "Cliente" })
            await Cuentas.Rol(roles, r);
        var anterior = await users.FindByEmailAsync("admin@demo.test");
        if (anterior is { Demo: false })
            throw new InvalidOperationException(
                "El correo de administración de muestra ya está registrado."
            );
        async Task<Persona> Cuenta(string nick, string nombre, string rol, string ciudad)
        {
            var email = nick + "@demo.test";
            var p = new Persona
            {
                UserName = email,
                Email = email,
                Nombre = nombre,
                Ciudad = ciudad,
                EmailConfirmed = true,
                Demo = true,
            };
            Cuentas.Validar(await users.CreateAsync(p, pass));
            Cuentas.Validar(await users.AddToRoleAsync(p, rol));
            return p;
        }
        var admin = anterior ?? await Cuenta("admin", "Elena Ríos", "Administrador", "Cochabamba");
        var muestras = new[]
        {
            (
                "abogada",
                "Valeria Rojas",
                "Cochabamba",
                "Aprobada",
                0,
                3,
                12,
                "Acompaño a familias en procesos de divorcio, guarda y asistencia familiar. Explico cada etapa con claridad para que puedas decidir con tranquilidad."
            ),
            (
                "abogado",
                "Mateo Salazar",
                "La Paz",
                "Aprobada",
                1,
                4,
                15,
                "Asesoro a trabajadores y empresas en contratos, conciliación y conflictos laborales."
            ),
            (
                "abogada2",
                "Camila Quiroga",
                "Santa Cruz",
                "Aprobada",
                3,
                5,
                9,
                "Me especializo en contratos civiles, propiedad y regularización de inmuebles."
            ),
            (
                "abogado2",
                "Diego Arce",
                "Cochabamba",
                "Aprobada",
                2,
                6,
                8,
                "Represento a personas en procesos penales y acompaño a familias en sucesiones y herencias."
            ),
            (
                "postulante",
                "Lucía Molina",
                "Sucre",
                "Pendiente",
                0,
                3,
                5,
                "Atención en derecho familiar y conciliación."
            ),
            (
                "observada",
                "Paula Méndez",
                "Tarija",
                "Requiere correcciones",
                1,
                4,
                6,
                "Asesoría laboral para trabajadores independientes."
            ),
            (
                "lara",
                "Lara Villarroel",
                "Tarija",
                "Aprobada",
                4,
                3,
                9,
                "Ayudo a emprendedores a constituir empresas y revisar contratos comerciales. También acompaño negociaciones con proveedores."
            ),
            (
                "nicolas",
                "Nicolás Soria",
                "Sucre",
                "Aprobada",
                6,
                5,
                8,
                "Oriento a familias sobre herencias, declaratorias de herederos y regularización de inmuebles. Preparo una lista de documentos para cada trámite."
            ),
            (
                "ines",
                "Inés Rivero",
                "Santa Cruz",
                "Aprobada",
                1,
                4,
                7,
                "Reviso contratos de trabajo y finiquitos. Acompaño a trabajadores y pequeñas empresas en audiencias de conciliación."
            ),
            (
                "sofia",
                "Sofía Alarcón",
                "La Paz",
                "Aprobada",
                2,
                0,
                6,
                "Asesoro a víctimas y familias en procesos penales. Explico cómo preparar la documentación y qué esperar de cada audiencia."
            ),
            (
                "elena",
                "Elena Téllez",
                "Oruro",
                "Aprobada",
                3,
                5,
                22,
                "Asesoro a propietarios e inquilinos en la revisión de alquileres, garantías y contratos de compraventa. Atiendo por las tardes."
            ),
            (
                "tomas",
                "Tomás Medina",
                "Cochabamba",
                "Aprobada",
                4,
                1,
                12,
                "Trabajo con empresas familiares. Reviso acuerdos entre socios, contratos con proveedores y políticas de contratación."
            ),
            (
                "ana",
                "Ana Rocha",
                "Trinidad",
                "Aprobada",
                0,
                6,
                9,
                "Acompaño procesos de asistencia familiar y acuerdos de guarda. También preparo inventarios de bienes para sucesiones."
            ),
            (
                "rafael",
                "Rafael Mena",
                "La Paz",
                "Aprobada",
                2,
                3,
                14,
                "Preparo la defensa en procesos penales y el seguimiento de audiencias. En la primera reunión revisamos juntos los antecedentes."
            ),
            (
                "luciana",
                "Luciana Roca",
                "Santa Cruz",
                "Aprobada",
                5,
                3,
                8,
                "Reviso títulos de propiedad, minutas de compraventa y contratos de alquiler de locales comerciales."
            ),
            (
                "andres",
                "Andrés Cuéllar",
                "Potosí",
                "Aprobada",
                1,
                4,
                11,
                "Asisto en la revisión de finiquitos y pagos pendientes. Participo en negociaciones laborales y conciliaciones."
            ),
            (
                "daniela",
                "Daniela Paz",
                "Cobija",
                "Aprobada",
                6,
                0,
                10,
                "Oriento a familias en trámites de herencia. Organizo la documentación y acompaño las reuniones entre herederos."
            ),
            (
                "marco",
                "Marco Salinas",
                "Sucre",
                "Aprobada",
                3,
                6,
                16,
                "Ayudo a resolver controversias civiles sobre obligaciones, patrimonio compartido y cumplimiento de contratos."
            ),
            (
                "victoria",
                "Victoria Luz",
                "Cochabamba",
                "Aprobada",
                2,
                0,
                7,
                "Acompaño a familias durante denuncias y audiencias. Explico las etapas del proceso y ordeno la documentación con cada cliente."
            ),
            (
                "gabriel",
                "Gabriel Aguilar",
                "Tarija",
                "Aprobada",
                5,
                4,
                9,
                "Trabajo con pequeños negocios en arrendamientos, apertura de locales y revisión de garantías contractuales."
            ),
            (
                "paola",
                "Paola Vaca",
                "La Paz",
                "Aprobada",
                1,
                3,
                8,
                "Asesoro a profesionales independientes en contratos de servicios, terminación laboral y acuerdos de pago."
            ),
            (
                "martin",
                "Martín Quiroz",
                "Santa Cruz",
                "Aprobada",
                4,
                3,
                13,
                "Acompaño la creación de sociedades y la resolución de conflictos comerciales. Atiendo en español e inglés."
            ),
            (
                "valentina",
                "Valentina Cruz",
                "Cochabamba",
                "Pendiente",
                0, 3, 6,
                "Trabajo en conciliación, acuerdos familiares y orientación sobre guarda y asistencia familiar."
            ),
            (
                "julian",
                "Julián Mercado",
                "Tarija",
                "Pendiente",
                1, 4, 9,
                "Asesoro a empleados y pequeñas empresas en contratos, desvinculaciones y conciliación laboral."
            ),
        };
        if (anterior != null)
        {
            var correos = muestras.Skip(6).Select(x => x.Item1 + "@demo.test").ToArray();
            if (await db.Users.CountAsync(x => correos.Contains(x.Email!)) == correos.Length)
            {
                await tx.CommitAsync();
                Console.WriteLine("La demostración ya está preparada.");
                return;
            }
        }
        var nombres = new[]
        {
            "Derecho familiar",
            "Derecho laboral",
            "Derecho penal",
            "Derecho civil",
            "Derecho comercial",
            "Derecho inmobiliario",
            "Sucesiones y herencias",
        };
        var areas = new List<Especialidad>();
        foreach (var n in nombres)
        {
            var e = await db.Set<Especialidad>().SingleOrDefaultAsync(s => s.Nombre == n)
                ?? db.Add(new Especialidad { Nombre = n }).Entity;
            areas.Add(e);
        }
        await db.SaveChangesAsync();
        var fichas = new List<Ficha>();
        int i = 0;
        foreach (var (nick, nombre, ciudad, estado, a, b, anios, bio) in muestras)
        {
            if (
                anterior != null
                && (i < 6 || await users.FindByEmailAsync(nick + "@demo.test") != null)
            )
            {
                i++;
                continue;
            }
            var p = await Cuenta(
                nick,
                nombre,
                estado == "Aprobada" ? "Abogado" : "Cliente",
                ciudad
            );
            var f = new Ficha
            {
                PersonaId = p.Id,
                Nombre = nombre,
                Telefono = (70000000 + i).ToString(),
                Ciudad = ciudad,
                Departamento = ciudad switch
                {
                    "Sucre" => "Chuquisaca",
                    "Cobija" => "Pando",
                    "Trinidad" => "Beni",
                    _ => ciudad,
                },
                Direccion = "Oficina demostrativa " + (i + 1),
                Matricula = "DEMO-RPA-" + (101 + i),
                Entidad = "Registro de demostración",
                Anios = anios,
                Presentacion = bio,
                Idiomas = nick == "martin" ? "Español e inglés" : "Español y quechua",
                Horarios = (i % 4) switch
                {
                    1 => "Lunes a jueves, 08:00 a 15:00",
                    2 => "Lunes a viernes, 13:00 a 19:00",
                    3 => "Martes a sábado, 09:00 a 16:00",
                    _ => "Lunes a viernes, 09:00 a 17:00",
                },
                Modalidad = i % 5 == 1 ? "Virtual" : "Ambas",
                Estado = estado,
                Publicada = estado == "Aprobada",
                Veracidad = true,
                Condiciones = true,
                Respuestas =
                [
                    "Conciliaciones y asesoramiento individual.",
                    "Uso ejemplos claros y un resumen escrito.",
                    "Acordamos una actualización semanal.",
                    "Escucho y reviso las opciones con el cliente.",
                    "Comunicación cercana y preparación rigurosa.",
                    "Facilité un acuerdo entre las partes.",
                ],
            };
            f.Areas =
            [
                new Area { EspecialidadId = areas[a].Id, Principal = true },
                new Area { EspecialidadId = areas[b].Id },
            ];
            f.Estudios =
            [
                new Estudio
                {
                    Titulo = "Licenciatura en Derecho",
                    Universidad = "Universidad de demostración",
                    Pais = "Bolivia",
                    Inicio = new(2020 - anios, 2, 1),
                    Fin = new(2025 - anios, 12, 1),
                },
            ];
            f.Empleos =
            [
                new Empleo
                {
                    Institucion = "Estudio Jurídico del Valle",
                    Cargo = "Profesional asociado",
                    Inicio = new(2026 - anios, 1, 1),
                    Actualmente = true,
                    Funciones = "Asesoría y representación de clientes.",
                    Areas = areas[a].Nombre,
                },
            ];
            db.Add(f);
            await db.SaveChangesAsync();
            fichas.Add(f);
            foreach (var tipo in new[] { "Foto", "CV", "Titulo", "Matricula" })
            {
                bool foto = tipo == "Foto";
                string nombreArchivo = foto
                    ? (i < 6 ? $"retrato{1 + i % 4}.jpg" : $"perfil-{i - 6}.jpg")
                    : tipo + ".pdf";
                db.Add(
                    new Documento
                    {
                        PropietarioId = p.Id,
                        FichaId = f.Id,
                        Tipo = tipo,
                        Mime = foto ? "image/jpeg" : "application/pdf",
                        Nombre = nombreArchivo,
                        Datos = await File.ReadAllBytesAsync(
                            Path.Combine(AppContext.BaseDirectory, "Demo", nombreArchivo)
                        ),
                    }
                );
            }
            await db.SaveChangesAsync();
            f.Estudios[0].RespaldoId = await db.Set<Documento>()
                .Where(x => x.FichaId == f.Id && x.Tipo == "Titulo")
                .Select(x => x.Id)
                .SingleAsync();
            if (estado != "Pendiente")
                db.Add(
                    new Revision
                    {
                        FichaId = f.Id,
                        ResponsableId = admin.Id,
                        Estado = estado,
                        Motivo =
                            estado == "Aprobada"
                                ? "Credenciales de muestra revisadas."
                                : "Adjunta una copia legible del título.",
                    }
                );
            if (estado == "Requiere correcciones")
                db.Avisar(p.Id, "Requiere correcciones: adjunta una copia legible del título.");
            i++;
        }
        if (anterior != null)
        {
            await db.SaveChangesAsync();
            await tx.CommitAsync();
            Console.WriteLine("Directorio de demostración actualizado.");
            return;
        }
        var c1 = await Cuenta("cliente", "Andrea Vargas", "Cliente", "Cochabamba");
        var c2 = await Cuenta("cliente2", "Javier Peña", "Cliente", "La Paz");
        async Task CasoDemo(
            Persona c,
            int index,
            string asunto,
            string estado,
            int puntos = 0,
            string comentario = ""
        )
        {
            var f = fichas[index];
            var fecha = DateTime.UtcNow.AddDays(-12 + index);
            var caso = new Caso
            {
                ClienteId = c.Id,
                FichaId = f.Id,
                EspecialidadId = f.Areas.First(s => s.Principal).EspecialidadId,
                Asunto = asunto,
                Descripcion = "Consulta de demostración para una primera orientación.",
                Ciudad = c.Ciudad,
                Modalidad = "Virtual",
                Contacto = "Por las tardes",
                Estado = estado,
                Fecha = fecha,
            };
            db.Add(caso);
            await db.SaveChangesAsync();
            var ruta = new[] { "Pendiente", "Aceptado", "En curso", "Finalizado" };
            for (int j = 0; j <= Array.IndexOf(ruta, estado); j++)
                db.Add(
                    new Cambio
                    {
                        CasoId = caso.Id,
                        AutorId = j == 0 ? c.Id : f.PersonaId,
                        Estado = ruta[j],
                        Fecha = fecha.AddDays(j),
                    }
                );
            if (puntos > 0)
                db.Add(
                    new Resena
                    {
                        CasoId = caso.Id,
                        Puntos = puntos,
                        Texto = comentario,
                        Fecha = fecha.AddDays(4),
                    }
                );
        }
        await CasoDemo(
            c1,
            0,
            "Acuerdo de asistencia familiar",
            "Finalizado",
            5,
            "Valeria me explicó cada paso y respondió mis dudas con paciencia."
        );
        await CasoDemo(
            c2,
            0,
            "Consulta sobre guarda",
            "Finalizado",
            4,
            "La orientación fue clara y pude preparar mis documentos."
        );
        await CasoDemo(
            c2,
            1,
            "Revisión de contrato",
            "Finalizado",
            5,
            "Recibí una explicación detallada de las cláusulas."
        );
        await CasoDemo(
            c1,
            2,
            "Regularización de propiedad",
            "Finalizado",
            5,
            "Me ayudó a ordenar toda la documentación."
        );
        await CasoDemo(
            c2,
            3,
            "Consulta de sucesión",
            "Finalizado",
            4,
            "Muy atento durante el proceso."
        );
        await CasoDemo(c1, 0, "Primera consulta sobre divorcio", "Pendiente");
        await CasoDemo(c2, 1, "Acuerdo de conciliación", "En curso");
        db.Avisar(fichas[0].PersonaId, "Tienes una nueva solicitud de atención.");
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        Console.WriteLine("Demostración preparada.");
    }
}
