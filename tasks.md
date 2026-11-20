# tasks.md — AI Studio Task Board

Statuses: `[ ]` open · `[x]` done (only after implementation **and** passing tests) · `[!]` blocked (note why).

## Phase 0 — Repository Audit & Foundation
- [x] Clone and audit repository (result: remote repo empty — greenfield build)
- [x] Create `AGENTS.md`
- [x] Create `tasks.md`
- [x] Create directory skeleton + `.gitignore`
- [ ] Initial commit pushed

## Phase 1 — Infrastructure
- [ ] `docker-compose.yml` + `docker-compose.dev.yml` (mysql, redis, qdrant, backend, processing, nginx)
- [ ] Dockerfiles (backend, processing, frontend build) — ARM64 + x86_64
- [ ] Nginx config (panel static + `/api` proxy)
- [ ] `.env.example` with all ports/credentials
- [ ] Healthchecks for all services
- [ ] Docker memory/CPU limits (conservative defaults)
- [ ] Laravel backend scaffolded and boots
- [ ] React frontend scaffolded and boots
- [ ] Python FastAPI service scaffolded with `/health`
- [ ] `start/stop/status` scripts (mac.sh, windows.ps1, compose fallback)

## Phase 2 — Auth & Panel Shell
- [ ] Login/logout API (session token), rate limited
- [ ] Users + roles (Super Admin, Admin, Developer, Viewer) + migrations
- [ ] React app shell: sidebar, responsive layout, light/dark theme
- [ ] i18n fa (default) / en, RTL/LTR switching, Vazirmatn + Inter fonts
- [ ] Dashboard page with real backend stats (services, counts, queue)
- [ ] shadcn/ui integrated, loading/empty/error states

## Phase 3 — Projects (Workspaces)
- [ ] Project CRUD API + UI, enable/disable, delete with confirm
- [ ] Per-project settings (provider, models, RAG, chunking)
- [ ] Project isolation enforced backend-side (policies + Qdrant collection per project)

## Phase 4 — Technical Settings
- [ ] Settings registry model (typed, validated, defaults, history)
- [ ] Resource settings: workers (default 1), max concurrent jobs, RAM/CPU thresholds, pause/resume queue
- [ ] Safe Mode (default ON) enforced in queue/worker logic
- [ ] Embedding settings UI + connection test
- [ ] Chunking settings (size, overlap, strategy, min/max, preview)
- [ ] RAG settings (top-k, threshold, prompt template, temperature, citation mode, no-answer threshold)
- [ ] Provider CRUD (base url, encrypted key, test connection, masked UI)
- [ ] Services status page (Docker services, ports, health)
- [ ] Network/LAN page (host IPs, panel URL, port config)

## Phase 5 — Document Management
- [ ] Upload (validation: size/MIME/signature), hash dedupe, storage layout
- [ ] Document CRUD, tags/categories, search/filter, preview, reprocess/retry
- [ ] Processing status lifecycle + versions

## Phase 6 — Processing Pipeline
- [ ] PDF extractor (page numbers, text probe, optional OCR only when needed)
- [ ] Excel/CSV extractor (sheet, headers, row mapping preserved)
- [ ] DOCX extractor (headings, paragraphs, tables, order)
- [ ] TXT/HTML/Markdown extractors
- [ ] Persian normalizer (ی/ک, نیم‌فاصله, digits, noise) + raw text retention
- [ ] Chunking module (fixed/recursive/paragraph; configurable)
- [ ] Stage-based pipeline with per-stage status/resume, batched + streaming
- [ ] Queue management UI (pending/active/failed, retry/cancel, pause/resume)

## Phase 7 — Embedding & Qdrant
- [ ] Embedding provider abstraction (OpenAI-compatible first)
- [ ] Qdrant client + per-project collections + metadata schema
- [ ] Indexing pipeline stage (batch embed → upsert vectors)
- [ ] Reindex flow with warning + old-data retention until success
- [ ] Persian retrieval evaluation harness (dataset, Recall@K, MRR, Hit Rate; results saved)

## Phase 8 — RAG & Chat
- [ ] Retrieval service (vector + optional keyword, filters enforced per project)
- [ ] LLM provider abstraction + PastaCloud adapter (verify docs before coding)
- [ ] Chat Playground UI (sources, scores, latency, errors, history)
- [ ] Citation rendering (doc, page/sheet/row, chunk text)
- [ ] No-answer behavior + prompt-injection hardening

## Phase 9 — Evaluation
- [ ] Dataset management (Q/A, reference docs, tags, language)
- [ ] Retrieval + answer metrics runs, stored & comparable

## Phase 10 — Export / Import
- [ ] Project export bundle (manifest, checksums, docs, chunks, settings — no secrets)
- [ ] Qdrant snapshot/restore integration
- [ ] Import with validation, preview, version check, no-overwrite guard

## Phase 11 — OS & LAN
- [ ] macOS scripts verified on M1
- [ ] Windows scripts (cannot verify on this machine — mark honestly)
- [ ] LAN access: bind panel to host IP, CORS/API base config, IP detection UI
- [ ] Real cross-device LAN test (must be executed before marking done)

## Phase 12 — Security & Production Readiness
- [ ] Security audit (authz matrix, upload hardening, secrets, logs)
- [ ] Resource audit under load on 8GB Mac
- [ ] Docs complete & matching implementation
- [ ] Backup/restore procedure
- [ ] Final QA against acceptance scenario (§28 of master spec)
