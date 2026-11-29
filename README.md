# Webiro AI Studio

> **وضعیت:** مهاجرت فعال به معماری Vercel-first است. دامنهٔ هدف `studio.webiro.ir`، زبان پیش‌فرض فارسی و فونت وزیرمتن است. جزئیات در `docs/ROADMAP.md` و `tasks.md` ثبت شده است.

An internal, extensible platform to build, manage, test, export and deploy **RAG-based AI assistants** for multiple clients. Each client = one isolated workspace with its own documents, knowledge base, providers and settings.

> **Status:** development build. Safe Mode defaults are conservative (1 queue worker, sequential processing, external APIs only — no local LLMs).

## Features

- Multi-project workspaces with hard isolation (per-project Qdrant collection + backend-enforced authorization)
- Document ingestion: PDF / DOCX / TXT / CSV / XLSX / HTML / MD — staged, retryable pipeline (extract → Persian normalize → chunk → embed → index)
- Persian-aware normalization (ی/ک unification, ZWNJ, digits) and chunking strategies (recursive / fixed / paragraph)
- Provider-based LLM + embeddings (OpenAI-compatible endpoints, encrypted API keys)
- RAG chat playground with citations, similarity scores, latency and honest no-answer behavior
- Prompt-injection hardening (document text is untrusted, fenced, never overrides the system prompt)
- Retrieval evaluation (Recall@K, Precision@K, MRR, Hit Rate) with stored, comparable runs
- Technical settings panel: resources (workers, RAM thresholds, Safe Mode), chunking, RAG, providers
- Export/Import projects (manifest + checksums, secrets excluded, re-embed on import)
- fa/en UI with RTL/LTR, light/dark theme (Vazirmatn + Inter)

## Architecture

| Layer | Tech |
|---|---|
| Backend API | Laravel 11 (PHP 8.4), `/api/v1`, Sanctum tokens |
| Panel | React 19 + TypeScript + Vite + Tailwind v4 |
| Processing | Python 3.11 + FastAPI (extraction, normalization, chunking) |
| Vector DB | Qdrant (per-project collections) |
| Data | MySQL 8 · Queue/Cache Redis (predis) · Nginx |

## Requirements

Only **Docker Desktop** (macOS Apple Silicon or Windows x64). Everything else runs in containers.

## Install & Run (macOS)

```bash
./scripts/start-mac.sh
```

Creates `.env` from `.env.example` with generated passwords on first run, builds and starts all services, and prints the panel URL.

## Install & Run (Windows)

```powershell
.\scripts\start-windows.ps1
```

Same behavior; or use plain `docker compose up -d --build` on any OS.

## First login

- Panel: `http://localhost:8090` (port from `PANEL_PORT` in `.env`)
- Initial admin: `APP_INITIAL_ADMIN_EMAIL` (default `admin@ai-studio.local`) / `APP_INITIAL_ADMIN_PASSWORD` from `.env`
- **Set a real password before LAN use.**

## LAN access

1. In `.env` set `PANEL_BIND=0.0.0.0` (default) and `PANEL_PORT=8090`.
2. Find the host IP (shown by the start scripts).
3. Open `http://<host-ip>:8090` from any device on the same network.
4. MySQL/Redis/Qdrant/processing are **never** published to the host — only Nginx is exposed.
5. LAN exposure is not public-internet security. Use firewall rules and strong passwords.

## Workflow: build a working assistant

1. Sign in → add an **AI Provider** (base URL + API key + models) → run the connection test.
2. Create a **Project**.
3. Open **Documents**, upload Persian/English files; the pipeline runs automatically (status per stage visible per document; chunks previewable).
4. Ask questions in **Chat Playground** — answers include sources (document, page/sheet, score).
5. Define an **Evaluation** dataset (question + reference document) and run it to measure retrieval quality before tuning settings.

## Testing

```bash
docker compose exec -e APP_ENV=testing -e DB_CONNECTION=sqlite -e DB_DATABASE=':memory:' backend php artisan test   # Laravel tests
docker compose exec processing python -m pytest tests # Python unit tests
```

## Documentation

See `docs/` — architecture, installation (macOS/Windows), LAN access, resource management, RAG, embeddings, export/import, security, testing, troubleshooting. `AGENTS.md` is mandatory reading for agents/developers.

## Troubleshooting

- Port 8090 busy → change `PANEL_PORT` in `.env`, restart.
- Backend unhealthy → `docker compose logs backend`, usually DB password changes between runs: keep one `.env`.
- "no enabled AI provider" in chat → register + enable a provider with a `default_model` and `embedding_model`.
