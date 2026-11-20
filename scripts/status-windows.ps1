Set-Location (Join-Path $PSScriptRoot "..")
docker compose ps
Write-Host ""
Write-Host "Panel: http://localhost:${env:PANEL_PORT}"
