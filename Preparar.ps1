[CmdletBinding()]
param(
    [string]$Servidor = '(localdb)\MSSQLLocalDB',
    [switch]$UsarEsquemaSSMS
)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Comprobar([string]$accion) {
    if ($LASTEXITCODE -ne 0) { throw "No se completó: $accion." }
}
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) { throw 'Instala el SDK de .NET 10.' }
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'Instala Node.js 22.12 o superior.' }
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$cadena = $env:ConnectionStrings__LegalConecta
if (-not $cadena) {
    $cadena = "Server=$Servidor;Database=LegalConecta;Integrated Security=true;Encrypt=true;TrustServerCertificate=true"
}
dotnet user-secrets set 'ConnectionStrings:LegalConecta' $cadena --project api
Comprobar 'guardar la conexión local'
dotnet tool restore
Comprobar 'restaurar dotnet-ef'
dotnet restore api
Comprobar 'restaurar la API'
if (-not $UsarEsquemaSSMS) {
    dotnet ef database update --project api
    Comprobar 'aplicar las migraciones'
}
Write-Host 'Primera instalación: elige una clave DEMO de al menos 10 caracteres, con mayúscula, minúscula, número y símbolo.'
Write-Host 'Si la demostración ya existe, conserva tu clave anterior. La semilla respeta esas cuentas.'
$segura = Read-Host 'Clave de demostración' -AsSecureString
$env:Demo__Password = [System.Net.NetworkCredential]::new('', $segura).Password
try {
    dotnet run --project api -- --demo
    Comprobar 'preparar los datos con Identity'
} finally { Remove-Item Env:Demo__Password -ErrorAction SilentlyContinue }
Push-Location web
try { npm.cmd ci --include=dev; Comprobar 'instalar React y Vite' } finally { Pop-Location }
Write-Host 'Base y aplicación preparadas.'
Write-Host 'Terminal 1: .\IniciarApi.ps1'
Write-Host 'Terminal 2: cd web; npm.cmd run dev'
Write-Host 'Abre http://localhost:5173'
