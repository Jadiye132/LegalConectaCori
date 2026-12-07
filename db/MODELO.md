# Modelo de datos

SQL Server almacena las cuentas, los perfiles, las solicitudes y el contenido binario de los documentos. EF Core configura las relaciones en `api/Modelo.cs`. Hay 20 tablas de aplicación, incluidas las de Identity, y una tabla adicional que registra las migraciones aplicadas.

| Tabla | Relación y finalidad |
| --- | --- |
| AspNetUsers | Cuenta de Identity. Nombre y ciudad forman el perfil básico del cliente. Incluye correo normalizado único, estado de activación, indicador de demostración y hash de contraseña. |
| AspNetRoles, AspNetUserRoles | Catálogo de roles y relación cuenta–rol. El registro público crea clientes. La aprobación reemplaza el rol Cliente por Abogado, manteniendo el mismo identificador. |
| AspNetRoleClaims, AspNetUserClaims, AspNetUserLogins, AspNetUserTokens | Tablas estándar del almacén Identity. El restablecimiento de contraseña usa el proveedor de tokens protegido de Identity. |
| Fichas | Una ficha por persona. La misma entidad sirve como postulación privada y, al aprobarla, como fuente del perfil público. Guarda estado, disponibilidad, horario, matrícula, entrevista y consentimientos. |
| Especialidad, Area | Catálogo y relación muchos a muchos con Fichas. La clave compuesta impide duplicados y un índice filtrado permite una especialidad principal por ficha. El orden de selección en el formulario determina la principal. |
| Estudios, Empleos | Formación y experiencia, varias filas por ficha. Las fechas deben ser coherentes. El respaldo de un estudio referencia un documento de la misma postulación, validado por la API. |
| Documentos | Propietario, ficha o caso, tipo, nombre generado por el servidor, MIME y contenido binario. El cliente puede preparar un adjunto propio antes de asociarlo al caso. Cada ficha mantiene un archivo por tipo o posición de certificado. |
| Revision | Cada decisión identifica ficha, administrador responsable, estado, motivo y fecha. |
| Casos | Cliente, abogado mediante su ficha, especialidad, asunto, relato, contacto y estado. Los índices por participante y estado sirven a los paneles. La nota interna pertenece al abogado. |
| Cambio | Historial de estados de un caso, autor, respuesta y fecha. |
| Mensaje | Hilo privado entre el cliente y el profesional dentro del caso. |
| Favorito | Clave compuesta por cliente y ficha. |
| Resenas | Caso único, calificación de 1 a 5, comentario, respuesta del abogado y moderación. El caso determina la autoría y el profesional. |
| Aviso | Notificaciones del usuario con fecha y marca de lectura. |
| __EFMigrationsHistory | Identifica las versiones aplicadas por EF o por el script de SSMS. |

## Comprobar el mínimo de 10 tablas en SSMS

LegalConecta tiene **13 tablas propias del sistema jurídico**, 7 de Identity y 1 de historial de migraciones. El mínimo de la materia se cumple con las 13 tablas propias. Ejecuta esta consulta en la base creada para la entrega. Devuelve sus nombres y la cantidad total junto a cada fila.

```sql
USE [LegalConecta];
SELECT name AS TablaPropia, COUNT(*) OVER () AS TotalTablasPropias
FROM sys.tables
WHERE schema_id = SCHEMA_ID(N'dbo')
  AND name IN (N'Area', N'Aviso', N'Cambio', N'Casos', N'Documentos', N'Empleos', N'Especialidad', N'Estudios', N'Favorito', N'Fichas', N'Mensaje', N'Resenas', N'Revision')
ORDER BY name;
```

## Relaciones principales

```mermaid
erDiagram
    AspNetUsers ||--o| Fichas : postula
    Fichas ||--o{ Area : atiende
    Especialidad ||--o{ Area : clasifica
    Fichas ||--o{ Estudios : acredita
    Fichas ||--o{ Empleos : declara
    Fichas ||--o{ Revision : recibe
    Fichas ||--o{ Casos : atiende
    AspNetUsers ||--o{ Casos : solicita
    Casos ||--o{ Cambio : registra
    Casos ||--o{ Mensaje : contiene
    Casos ||--o| Resenas : recibe
```

## Reglas que puedes demostrar

- El directorio exige ficha aprobada y publicada con cuenta activa. La disponibilidad determina si se puede enviar una consulta nueva. Las credenciales aprobadas se reabren en borrador y vuelven a revisión. Los cambios de disponibilidad u horarios pueden guardarse directamente.
- La matrícula es única entre fichas aprobadas. Las restricciones de tabla verifican estados permitidos, rangos de experiencia y puntuación, fechas y destino de documentos. Los permisos y las transiciones de estado se comprueban en la API con el usuario autenticado.
- Las escrituras de la API son transaccionales. Una solicitud pendiente admite aceptación, rechazo o cancelación por el cliente. Una solicitud aceptada pasa a En curso y después a Finalizado. El relato, los mensajes y los adjuntos se consultan solo por los participantes.
- La aprobación del profesional y la publicación ocurren juntas. La reseña tiene un solo caso de origen y su índice único impide una segunda valoración, incluso ante envíos repetidos. El promedio se calcula con las reseñas visibles.
- Las fotografías aprobadas se sirven desde una ruta pública. El título, currículum y matrícula pasan por autorización de propietario o administrador. Los adjuntos del caso pasan por autorización de participante. El cliente descarga su adjunto en preparación mediante su identidad.
- Un administrador consulta los totales por estado. Los endpoints de contenido del caso reservan su acceso a los participantes. Los datos binarios se entregan mediante rutas de la API.

## Consultas para mostrar en SSMS

```sql
USE [LegalConecta];

SELECT MigrationId, ProductVersion FROM __EFMigrationsHistory ORDER BY MigrationId;

SELECT u.Nombre, u.Email, r.Name AS Rol, u.Activo, u.Demo,
       CASE WHEN u.PasswordHash IS NULL THEN 'Pendiente' ELSE 'Registrado' END AS HashIdentity
FROM AspNetUsers u
JOIN AspNetUserRoles ur ON ur.UserId = u.Id
JOIN AspNetRoles r ON r.Id = ur.RoleId
ORDER BY r.Name, u.Nombre;

SELECT f.Nombre, f.Ciudad, f.Estado, f.Publicada, e.Nombre AS EspecialidadPrincipal
FROM Fichas f
JOIN Area a ON a.FichaId = f.Id AND a.Principal = 1
JOIN Especialidad e ON e.Id = a.EspecialidadId
ORDER BY f.Nombre;

SELECT c.Id, c.Asunto, c.Estado, cliente.Nombre AS Cliente, f.Nombre AS Abogado,
       r.Puntos, r.Texto AS Resena
FROM Casos c
JOIN AspNetUsers cliente ON cliente.Id = c.ClienteId
JOIN Fichas f ON f.Id = c.FichaId
LEFT JOIN Resenas r ON r.CasoId = c.Id AND r.Oculta = 0
ORDER BY c.Id DESC;

SELECT d.Tipo, d.Nombre, DATALENGTH(d.Datos) AS BytesGuardados, d.FichaId, d.CasoId
FROM Documentos d
ORDER BY d.Id;
```
