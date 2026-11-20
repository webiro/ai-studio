# Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Port 8090 already allocated | another service on the host | change `PANEL_PORT` in `.env`, `docker compose up -d nginx` |
| backend restarting (255) | PHP version mismatch in vendor | keep local composer PHP ≥ image PHP (8.4); rebuild `docker compose up -d --build backend worker` |
| `Class "Redis" not found` | phpredis ext missing | we use `predis` — ensure `REDIS_CLIENT=predis` in `.env` |
| login 401 right after 200 login | stale `.env`/DB mismatch | keep one `.env`; re-seed: `docker compose exec backend php artisan db:seed --force` |
| chat says "no enabled AI provider" | provider missing/disabled or no models | add provider with `default_model` + `embedding_model`, run connection test |
| document stuck `failed: extraction failed` | corrupted/unsupported file | check `documents.pipeline.<stage>.error` in the panel chunks dialog; fix file and Retry |
| Qdrant shows غیرفعال in dashboard | transient during startup | refresh dashboard; if persistent: `docker compose logs qdrant` |
