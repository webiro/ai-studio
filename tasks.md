# tasks.md — AI Studio Task Board

Statuses: `[ ]` open · `[x]` done (only after implementation **and** passing tests) · `[!]` blocked (note why).

## Phase 0 — Repository Audit & Foundation
- [x] Clone and audit repository (result: remote repo empty — greenfield build)
- [x] Create `AGENTS.md`
- [x] Create `tasks.md`
- [x] Create directory skeleton + `.gitignore`
- [x] Commits on main (push pending remote access)

## Phase 1 — Infrastructure
- [x] `docker-compose.yml` + `docker-compose.dev.yml` (mysql, redis, qdrant, backend, worker, processing, nginx)
- [x] Dockerfiles (backend PHP8.4, processing Py3.11, frontend node:22 build container)
- [x] Nginx config (panel static + `/api` proxy)
- [x] `.env.example` with all ports/credentials/resource limits
- [x] Healthchecks for all services
- [x] Docker memory/CPU limits (conservative defaults)
- [x] Laravel 11 backend boots and healthy in Docker
- [x] React 19 + Vite + Tailwind v4 frontend builds & serves via nginx
- [x] Python FastAPI service healthy with `/health`
- [x] `start/stop/status` scripts (mac.sh verified; windows.ps1 written, NOT executed on real Windows)

## Phase 2 — Auth & Panel Shell
- [x] Sanctum token auth, rate-limited login, inactive-user block (tests)
- [x] Roles (super_admin/admin/developer/viewer) + admin middleware (403 tests)
- [x] React app shell: sidebar, responsive, light/dark (browser-verified)
- [x] i18n fa (default) / en, RTL/LTR switching, Vazirmatn + Inter
- [x] Dashboard with real stats — services, docs, queue, RAM, activity (browser-verified)
- [x] Tailwind token-based component system (shadcn-style), loading/empty/error states

## Phase 3 — Projects (Workspaces)
- [x] Project CRUD API + UI, delete with confirm (tests)
- [ ] Per-project settings override (global settings live; per-project UI pending)
- [x] Isolation: per-project Qdrant collection + project_id filter + server-side authz

## Phase 4 — Technical Settings
- [x] Settings registry: typed, validated, defaults, history (tests)
- [x] Resource settings incl. workers=1, RAM threshold, queue pause/resume API
- [x] Safe Mode ON enforced: pipeline releases jobs at ≥85% container RAM
- [x] Embedding settings (batch/timeout/retries) + provider connection test endpoint
- [x] Chunking settings (strategy/size/overlap) — chunk preview via documents chunks dialog
- [x] RAG settings (top-k, thresholds, temperature, tokens, system prompt, citation)
- [x] Provider CRUD: encrypted key, masked UI, real connection test (tests)
- [x] Service health on dashboard (mysql/redis/qdrant/processing)
- [ ] LAN info page (LAN works via PANEL_BIND + scripts; in-panel IP display pending)

## Phase 5 — Document Management
- [x] Upload: ext whitelist + size limit + sha256 dedupe (tests)
- [x] Document list/delete/download/reprocess/retry + chunks preview; tags UI pending
- [x] Status lifecycle (uploaded→processing→indexed/failed) + per-stage pipeline view; version bump on re-upload pending

## Phase 6 — Processing Pipeline
- [x] PDF extractor: page tracking, text probe, needs_ocr flag (OCR itself not implemented)
- [x] Excel/CSV extractor: sheet/headers/row mapping preserved
- [x] DOCX extractor: headings/paragraphs/tables in document order
- [x] TXT/HTML/MD extractors
- [x] Persian normalizer (ی/ک, ZWNJ, digits) — 5 tests; raw text retained
- [x] Chunkers: recursive/fixed/paragraph (tests)
- [x] Staged pipeline with per-stage status + resume on retry; batched
- [x] Queue API (pending/failed/retry/forget/pause/resume) — dedicated UI panel pending

## Phase 7 — Embedding & Qdrant
- [x] Embedding provider abstraction (OpenAI-compatible)
- [x] Qdrant client + per-project collections + metadata schema
- [x] Batched embed → upsert (pipeline test verifies payload)
- [x] Reprocess resets chunks and reruns; model-change reindex flow partially manual
- [x] Evaluation service: Recall@K/Precision@K/MRR/HitRate saved with runs

## Phase 8 — RAG & Chat
- [x] Vector retrieval with project filter; hybrid/keyword not implemented
- [!] LLM via OpenAI-compatible providers; PastaCloud BLOCKED — needs official docs/key
- [x] Chat Playground UI with sources/scores/latency + persisted conversations
- [x] Citations: doc name + page + score + text
- [x] No-answer disclaimer + injection guard (test)

## Phase 9 — Evaluation
- [x] Dataset API (Q/A, reference doc, topic, language) + UI (reference doc selection pending in UI)
- [x] Retrieval metrics stored per run; answer-level metrics (faithfulness) pending

## Phase 10 — Export / Import
- [x] Export bundle: manifest+checksums+files+settings, no secrets (tests)
- [ ] Not implemented — chosen approach: re-embed on import (documented)
- [x] Import: format/checksum validation, all-or-nothing, no-overwrite (tests); preview pending

## Phase 11 — OS & LAN
- [x] start/stop/status scripts verified on M1 (Docker stack ran fully)
- [!] Written, NOT verified on real Windows
- [x] LAN access works (PANEL_BIND=0.0.0.0, same-origin API, IP printed by scripts)
- [!] Pending operator test from a second device

## Phase 12 — Security & Production Readiness
- [x] Core security measures implemented + tests (full audit pass pending)
- [ ] Pending — needs real load run
- [x] docs/ + README match implementation
- [x] Export/import covers projects; full-volume backup script pending
- [ ] Pending — requires real provider key + cross-device test
