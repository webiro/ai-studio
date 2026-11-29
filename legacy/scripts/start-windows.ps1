# AI Studio launcher for Windows (PowerShell).
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

try { docker info *>$null } catch {
  Write-Host "Docker Desktop is not running. Start it and retry." -ForegroundColor Red
  exit 1
}

if (-not (Test-Path ".env")) {
  Write-Host "No .env found - creating one from .env.example with generated passwords."
  Copy-Item ".env.example" ".env"
  foreach ($key in @("MYSQL_PASSWORD","MYSQL_ROOT_PASSWORD","REDIS_PASSWORD","QDRANT_API_KEY")) {
    $bytes = New-Object byte[] 16
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $val = ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
    (Get-Content ".env") -replace "^\s*${key}=.*", "${key}=${val}" | Set-Content ".env"
  }
}

Write-Host "Starting AI Studio (first build may take several minutes)..."
docker compose up -d --build

Write-Host "Waiting for services to become healthy..."
for ($i = 0; $i -lt 60; $i++) {
  $bad = (docker compose ps --format "{{.Service}} {{.Health}}" | Select-String -NotMatch "healthy").Count
  if ($bad -eq 0) { break }
  Start-Sleep -Seconds 3
}

docker compose ps
$ip = (Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
  Select-Object -First 1).IPAddress
$port = if ($env:PANEL_PORT) { $env:PANEL_PORT } else { "8080" }
Write-Host ""
Write-Host "Panel: http://localhost:${port}"
Write-Host "LAN:   http://${ip}:${port}  (if PANEL_BIND=0.0.0.0)"
Write-Host "Stop:  .\scripts\stop-windows.ps1"
