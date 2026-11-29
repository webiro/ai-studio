Set-Location (Join-Path $PSScriptRoot "..")
docker compose stop
Write-Host "Stopped. Data volumes are preserved (nothing was deleted)."
