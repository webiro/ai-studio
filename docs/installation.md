# Installation

## macOS (Apple Silicon) / Linux
1. Install Docker Desktop.
2. `./scripts/start-mac.sh` — first run generates `.env`, builds images, waits for health, prints URLs.
3. Sign in at http://localhost:8090.

## Windows
1. Install Docker Desktop (WSL2 backend).
2. `.\scripts\start-windows.ps1` (same steps). PowerShell execution policy may require `Set-ExecutionPolicy -Scope Process RemoteSigned` first.
3. Cross-architecture: images build natively on x64; no ARM-specific code paths exist.

## Configuration
All ports, passwords and limits live in `.env` (copy of `.env.example`; start scripts generate it with random passwords). Never commit `.env`.

## First-run admin
Seeder creates the admin from `APP_INITIAL_ADMIN_EMAIL` / `APP_INITIAL_ADMIN_PASSWORD`. If unset, a random password is printed once.

## Stop / status
`./scripts/stop-mac.sh` / `status-mac.sh` (Windows: `stop-windows.ps1` / `status-windows.ps1`). Stop never deletes volumes.
