# Architecture

## Services (docker-compose.yml)

| Service | Image | Role | Host exposure |
|---|---|---|---|
| backend | built (php:8.4-alpine + Laravel) | API `/api/v1`, queue orchestration | internal only |
| worker | same image | one queue worker (`deploy.replicas: 1`) | internal only |
| processing | built (python:3.11-slim + FastAPI) | extraction / normalization / chunking | internal only |
| nginx | nginx:1.27-alpine | panel static + `/api` proxy | **only exposed port** |
| mysql / redis / qdrant | pinned versions | data / queue / vectors | internal only |

Resource limits (RAM/CPU per service) come from `.env` (`*_MEM_LIMIT`, `*_CPUS`), conservative by default for an 8 GB host.

## Request flow

```
Browser ──► Nginx :8090 ──► Laravel (backend)
                              │  ├─ MySQL (metadata, users, settings, documents, chunks)
                              │  ├─ Redis (queue, cache)
                              │  └─► Qdrant (vectors, per-project collection)
                              └─► Processing service (HTTP, internal network)
Worker (1 replica) consumes the Redis queue and drives the ingestion pipeline.
```

## Project isolation

- One Qdrant collection per project (`project_{id}`), created on first indexing.
- Every vector payload carries `project_id`; search filters by it (defense in depth).
- All authorization is enforced in Laravel (roles: super_admin/admin/developer/viewer); the frontend never filters on its own.

## Ingestion pipeline (`App\Jobs\ProcessDocument`)

1. `extraction` — processing service returns structured text (+ page/sheet metadata, OCR-need probe)
2. `normalize` — Persian normalization (ی/ک, ZWNJ, digits)
3. `chunking` — strategy/size/overlap from settings
4. `embedding` — batched via provider API, bounded by `processing.embedding.batch_size`
5. `indexing` — Qdrant upsert with full metadata payload

Each stage records status/duration/error in `documents.pipeline`; retries resume from the last successful stage. Under Safe Mode, jobs are released when container RAM exceeds 85%.
