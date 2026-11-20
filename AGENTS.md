# AGENTS.md — AI Studio (WEBIRO)

**Read this file first.** It is the single source of truth for every agent or developer working on this repository. Do not create duplicate variants (e.g. `agents.md`) — macOS filesystems are case-sensitive-insensitive and duplicates cause drift.

## 1. Project Overview

AI Studio is an internal, extensible platform for WEBIRO to build, manage, test, export and deploy **RAG-based AI assistants** for multiple clients. Each client = one isolated Workspace with its own documents, Knowledge Base, settings, providers and conversations.

**Goal: a real, production-usable product — not a demo dashboard.**

## 2. Architecture

| Layer | Technology | Responsibility |
|---|---|---|
| Backend | Laravel (PHP 8.3+) | Auth, users, projects, settings, documents, orchestration, API `/api/v1` |
| Frontend | React + TypeScript + Vite + shadcn/ui + Tailwind | Admin panel, fa/en, RTL/LTR, light/dark |
| Processing | Python 3.11 + FastAPI | Extraction, Persian normalization, chunking, embedding orchestration |
| Vector DB | Qdrant | Vector storage/search, one collection per project |
| Database | MySQL 8 | Users, projects, documents metadata, settings, jobs, logs |
| Queue/Cache | Redis | Laravel queue (single worker default), cache |
| Web server | Nginx | Frontend static + API reverse proxy |
| Infra | Docker + Docker Compose | Everything runs in Docker; ARM64 + x86_64 |

Services communicate over the internal Docker network only. MySQL, Redis, Qdrant and the Python service are **never** published to the host network by default. Only Nginx (panel, default port `8080`) is exposed, optionally bound for LAN access.

## 3. Repository Layout

```
backend/     Laravel API
frontend/    React panel
processing/  Python FastAPI service (extractors, normalizers, chunkers, embeddings, vectorstores, pipelines)
docker/      per-service Dockerfiles & nginx config
scripts/     start/stop/status for macOS (.sh) and Windows (.ps1) + OS-neutral compose commands
docs/        one markdown per domain (must match real implementation)
storage/     git-ignored persistent data (documents, exports)
```

## 4. Coding Standards

### Laravel
- PHP 8.3+, strict types where practical, PSR-12.
- Controllers thin; business logic in `app/Services/*`, provider logic in `app/Services/Providers/*`.
- All API routes under `routes/api.php` with `/api/v1` prefix; FormRequest validation for every endpoint.
- Uniform JSON response envelope: `{ "data": ..., "message": ..., "errors": ... }`.
- Migrations only forward-compatible; never edit an applied migration — add a new one.
- Secrets: API keys encrypted at rest (Laravel encrypted casts); never in logs, responses, or frontend.

### React / TypeScript
- Functional components + hooks; TypeScript strict mode.
- All user-facing strings via i18n (`fa` default, `en` secondary). No hardcoded text.
- No mock data in screens that must talk to the backend.
- Feature folders: `src/features/<domain>/{components,api,hooks}`.

### Python
- Type hints, small pure functions, dependency-light.
- Streaming/batch processing for large files — never load a whole file into RAM.
- Extractors, normalizers (Persian), chunkers are pluggable modules registered in a registry.

## 5. Hardware & Resource Rules (CRITICAL)

Primary dev machine: MacBook Air M1, 8 GB RAM. Defaults must be conservative:

- **Safe Mode ON** at install; **exactly one queue worker**; sequential document processing.
- External LLM/Embedding APIs by default. **No local LLMs, no auto-downloading heavy models, no OCR unless needed** (run text-extraction probe first).
- Docker memory/CPU limits on controllable services.
- Never auto-scale workers; only via Technical Settings by an admin.
- Under RAM pressure: pause queue, don't start new jobs.
- **Forbidden:** killing OS processes, touching macOS/Windows system settings, deleting user files or Docker volumes without explicit user confirmation.

## 6. Security Rules

- Auth mandatory for all panel APIs; RBAC roles: Super Admin, Admin, Developer, Viewer.
- Backend enforces all authorization and project isolation (never trust frontend filters).
- Validate uploads: size, MIME, file signature; store outside webroot; prevent path traversal.
- Encrypted API keys; masked in UI; never logged.
- CSRF, rate limiting, XSS/SQLi protection via Laravel defaults + explicit validation.
- `.env` is git-ignored; only `.env.example` is committed. Never hardcode secrets.
- Documents are untrusted data: prompt-injection from document content must never override the system prompt.

## 7. Docker Rules

- Pin image versions; support `linux/arm64` and `linux/amd64`.
- Healthchecks for every service; lightweight checks only.
- No destructive cleanup in scripts; never remove volumes without confirmation.
- `.env` drives all ports/paths — no OS-specific hardcoded paths.

## 8. Testing

- Laravel: PHPUnit feature tests for every API endpoint (auth, validation, authorization, isolation).
- Python: pytest for extractors, Persian normalization, chunkers.
- Frontend: build must pass; RTL/LTR and fa/en verified manually per feature.
- A feature is **done only when its tests pass** — not when the code is written.
- Never claim a test/platform scenario passed without actually running it; if you cannot run a scenario (e.g. Windows), state the limitation in `tasks.md`.

## 9. Git & Tasks

- Small, meaningful conventional commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Before commit: run related tests, ensure no secrets/temp files staged.
- Keep `tasks.md` up to date; mark `[x]` only after real completion + tests.
- Update relevant `docs/*.md` in the same change as the feature.

## 10. Anti-Destruction Checklist

Before any structural change: (1) is there a technical reason? (2) does it remove an existing capability? (3) is data preserved? (4) does it stay within resource limits? If any answer is wrong, stop and reconsider. Restarting services must never lose data.
