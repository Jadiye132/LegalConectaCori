$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet run --project api --urls http://localhost:5080
exit $LASTEXITCODE
