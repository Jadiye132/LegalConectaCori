$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$tmp = [IO.Path]::GetTempFileName()
try {
    dotnet ef migrations script --idempotent --project api --output $tmp
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo generar el SQL de las migraciones.' }
    $inicio = @"
-- LegalConecta | SQL Server 2022 | ejecutar completo en SSMS
-- El historial de EF Core permite continuar después con migraciones.
USE [master];
GO
IF DB_ID(N'LegalConecta') IS NULL EXEC(N'CREATE DATABASE [LegalConecta]');
GO
USE [LegalConecta];
GO
"@
    $destino = Join-Path $PSScriptRoot 'LegalConecta.sql'
    [IO.File]::WriteAllText($destino, $inicio + [Environment]::NewLine + [IO.File]::ReadAllText($tmp), [Text.UTF8Encoding]::new($true))
    Write-Host "Generado: $destino"
} finally { Remove-Item $tmp -ErrorAction SilentlyContinue }
