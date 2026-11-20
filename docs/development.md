# Development

- Backend dev: `docker compose -f docker-compose.yml -f docker-compose.dev.yml up backend` (exposes :8000, mounts source); frontend dev: `npm run dev` in `frontend/` (Vite :5173 with `/api` proxy + LAN host).
- Migrations: only additive/new migrations; never edit applied ones. Run `php artisan migrate --force` (entrypoint does this on boot).
- Frontend: TypeScript strict, i18n strings in `src/i18n/{fa,en}.ts` — new UI text must exist in both.
- Python: typed, pluggable extractors/chunkers via registries; heavy work is per-request and bounded.
- Conventions and anti-destruction rules: see `AGENTS.md`.
