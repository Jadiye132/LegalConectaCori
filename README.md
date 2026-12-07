# LegalConecta

Aplicación académica para encontrar abogados en Bolivia, verificar sus credenciales y seguir un caso desde la primera consulta hasta la reseña. El sitio, la API y los datos se ejecutan en tu computadora.

## Entrega de base de datos

La base incluye **13 tablas propias del sistema jurídico**. Con las 7 de Identity y el historial de migraciones hay **21 tablas**. En [Modelo de datos](db/MODELO.md) encontrarás la consulta de SSMS para listar y contar las 13 tablas ante el docente.

## Subir el proyecto a tu GitHub desde Windows

1. En tu cuenta de GitHub crea un repositorio llamado **LegalConecta**. Elige la visibilidad que pida tu docente y créalo vacío, dejando sin marcar README, licencia y gitignore. Copia la URL HTTPS del repositorio.
2. Extrae todo el ZIP. Abre la carpeta donde se ven juntos `api`, `web`, `db` y este README. Escribe `powershell` en la barra de direcciones del Explorador y presiona Enter.
3. Con Git para Windows instalado, ejecuta estos comandos. Reemplaza los textos de ejemplo con tus datos. El correo puede ser el correo privado de commits que GitHub te muestra en la configuración de tu cuenta.

   ```powershell
   git init -b main
   git config user.name "TU NOMBRE"
   git config user.email "TU CORREO DE GITHUB"
   git add .
   git status --short
   git commit -m "Entrega de LegalConecta con aplicación y base de datos"
   git remote add origin https://github.com/TU_USUARIO/LegalConecta.git
   git push -u origin main
   ```

4. Si Git abre el navegador, inicia sesión con tu cuenta. Actualiza la página del repositorio. Deberías ver las carpetas del código, el modelo y el archivo SQL dentro de `db`, las pruebas y el README. El enlace de esa página es el que puedes entregar. Si elegiste un repositorio privado, dale acceso al docente con su usuario de GitHub.

## Inicio rápido en Windows

Necesitas **SDK de .NET 10**, **Node.js 22.12 o superior de la rama 22, o Node 24**, y una instancia de **SQL Server**. Se probó con SQL Server 2022. SSMS es el cliente para administrar el motor. Puedes usar SQL Server Express LocalDB, Express o Developer. La primera instalación necesita internet para descargar dependencias.

1. Descomprime el ZIP. Abre PowerShell dentro de la carpeta que contiene este README.
2. Prepara la base, las cuentas y las dependencias. Elige el comando correspondiente a la instancia instalada. El script te pide que elijas la contraseña compartida por las cuentas ficticias.

   | Instancia de SQL Server | Comando de preparación |
   | --- | --- |
   | LocalDB | `.\Preparar.ps1` |
   | Express nombrada | `.\Preparar.ps1 -Servidor '.\SQLEXPRESS'` |
   | Instancia predeterminada local | `.\Preparar.ps1 -Servidor 'localhost'` |

   El usuario de Windows necesita permisos para crear la base y sus tablas. Para confirmar el nombre del servidor, usa el mismo con el que te conectas en SSMS. Si la política de PowerShell de tu equipo impide ejecutar un archivo descargado, puedes seguir la instalación manual de abajo.

3. En la primera terminal inicia la API.

   ```powershell
   .\IniciarApi.ps1
   ```

4. En otra terminal abierta en la misma carpeta inicia React.

   ```powershell
   cd web
   npm.cmd run dev
   ```

5. Abre **http://localhost:5173**. Para comprobar la API directamente, abre **http://localhost:5080/api/especialidades**.

## Crear la base desde SSMS

Abre **db/LegalConecta.sql** en SSMS conectado a tu instancia de SQL Server y ejecuta el archivo completo con **F5**. Crea la base `LegalConecta`, aplica las dos migraciones en orden y registra sus identificadores en `__EFMigrationsHistory`. En la raíz del proyecto ejecuta `.\Preparar.ps1 -UsarEsquemaSSMS` para cargar los datos ficticios y preparar React. Si usas otra instancia, agrega por ejemplo `-Servidor '.\SQLEXPRESS'`. Después inicia API y frontend como se indica arriba.

| Tarea | Herramienta |
| --- | --- |
| Crear o actualizar la base durante el desarrollo | `dotnet ef database update --project api` |
| Entregar la estructura al docente o crearla en SSMS | `db/LegalConecta.sql`, generado desde las mismas migraciones |
| Agregar un cambio futuro al modelo | Edita `api/Modelo.cs`, ejecuta `dotnet ef migrations add NombreDelCambio --project api --output-dir Migraciones`, revisa la migración y aplica `database update` |
| Regenerar el archivo para SSMS tras un cambio | Ejecuta `.\db\GenerarSql.ps1` desde la raíz |
| Crear los datos y las cuentas de presentación | Con la estructura creada, ejecuta la semilla `--demo` en Development |

Elige migraciones o SSMS para el primer paso. Si después cambias de método, ambos consultan el mismo historial. La semilla usa una transacción y reconoce la demostración existente para conservar las cuentas y los casos.

## Accesos para la defensa

Todos usan la contraseña que elegiste en la preparación. Los correos son ficticios y los retratos son ilustrativos.

| Rol o situación | Correo | Qué puedes mostrar |
| --- | --- | --- |
| Administrador | admin@demo.test | Revisar postulaciones, documentos, usuarios y reseñas |
| Cliente | cliente@demo.test | Andrea Vargas tiene historial y una consulta familiar pendiente |
| Segundo cliente | cliente2@demo.test | Consultar sus propios casos |
| Abogada | abogada@demo.test | Valeria Rojas, familia y civil, Cochabamba |
| Abogado | abogado@demo.test | Mateo Salazar, laboral y comercial, La Paz |
| Abogada | abogada2@demo.test | Camila Quiroga, civil e inmobiliario, Santa Cruz |
| Abogado | abogado2@demo.test | Diego Arce, penal y sucesiones, Cochabamba |
| Postulante pendiente | postulante@demo.test | Lucía Molina, lista para revisión |
| Postulante observada | observada@demo.test | Paula Méndez, puede corregir y reenviar |

La contraseña se procesa con `UserManager.CreateAsync`. SQL almacena el hash de Identity. Las cuentas nuevas que registres usan la clave elegida en su propio formulario.

## Instalación manual

Desde la raíz usa PowerShell. El valor por defecto de `appsettings.json` apunta a LocalDB. Para otra instancia configura la conexión con autenticación de Windows.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet user-secrets set 'ConnectionStrings:LegalConecta' 'Server=.\SQLEXPRESS;Database=LegalConecta;Integrated Security=true;Encrypt=true;TrustServerCertificate=true' --project api
dotnet tool restore
dotnet restore api
dotnet ef database update --project api
$claveDemo = Read-Host 'Clave DEMO' -AsSecureString
$env:Demo__Password = [System.Net.NetworkCredential]::new('', $claveDemo).Password
dotnet run --project api -- --demo
Remove-Item Env:Demo__Password
dotnet run --project api --urls http://localhost:5080
```

En otra terminal ejecuta `cd web`, `npm.cmd ci` y `npm.cmd run dev`. En Linux o macOS usa `npm` y exporta `ASPNETCORE_ENVIRONMENT=Development` y `ConnectionStrings__LegalConecta` con la dirección, el puerto y las credenciales de una instancia SQL Server accesible. Para usar autenticación SQL en Windows configura esa misma variable de entorno antes de la preparación. Evita guardar credenciales en el proyecto.

## Arquitectura y archivos

- **web/src** contiene la interfaz React y TypeScript. Vite sirve el frontend y reenvía las rutas `/api` a ASP.NET Core. La cookie de sesión funciona en el mismo origen. La navegación usa rutas hash que se pueden recargar y compartir.
- **api/Program.cs** configura Identity, cookies, autorización, errores y transacciones. Cada operación de escritura de la API se confirma junto con sus cambios relacionados y notificaciones. Los documentos privados también se guardan en SQL Server.
- **api/Modelo.cs** define las entidades y relaciones de Entity Framework. **api/Migraciones** contiene las dos migraciones y el snapshot para futuros cambios.
- **api/Cuentas.cs**, **Directorio.cs**, **Postulaciones.cs**, **Administracion.cs** y **Casos.cs** agrupan las acciones de cada recorrido.
- **api/Semilla.cs** prepara la demostración. **api/Demo** contiene retratos y documentos ficticios para probar cargas.
- **db/MODELO.md** explica las relaciones e incluye consultas para SSMS. **docs/DEFENSA.md** contiene el recorrido sugerido. **pruebas** incluye los recorridos de integración y de navegador.

## Recuperar una contraseña

En la pantalla de acceso pulsa **Olvidé mi contraseña**. Durante el desarrollo local, si no hay servidor SMTP configurado, la API deposita el correo en **api/correo-local**. Abre el último archivo `.eml` con un lector de correo y sigue el enlace en el mismo equipo. El enlace usa un token de Identity que vence y queda invalidado después de cambiar la clave.

Para entregar correos a un buzón real define `Mail:Host`, `Mail:Port`, `Mail:From`, `Mail:Usuario`, `Mail:Password` y `Mail:Tls` en user-secrets o variables de entorno. Usa `FrontendUrl` para configurar la dirección que verá la persona en el correo. Los ejemplos en **api/.env.example** y **web/.env.example** muestran las claves disponibles. El archivo del backend es una referencia para configurar el proceso.

## Compilación y pruebas

```powershell
dotnet build api -c Release
dotnet ef migrations has-pending-model-changes --project api
cd web
npm.cmd ci
npm.cmd run build
```

Con API y frontend activos, puedes ejecutar las pruebas desde la raíz sobre una **base de prueba con semilla**. Crean cuentas y casos nuevos en cada ejecución. Usa Python 3.10 o superior.

```powershell
$claveDemo = Read-Host 'Clave de las cuentas DEMO' -AsSecureString
$env:Demo__Password = [System.Net.NetworkCredential]::new('', $claveDemo).Password
py pruebas/recorridos.py
py -m pip install playwright
py -m playwright install chromium
py pruebas/navegador.py
Remove-Item Env:Demo__Password
```

Las variables opcionales `API_URL` y `WEB_URL` permiten apuntar a otra ejecución local. Por defecto las pruebas usan `http://localhost:5080/api` y `http://localhost:5173`. Los resultados obtenidos durante la entrega están en **docs/VERIFICACION.md**.
