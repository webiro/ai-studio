# Resource Management

Defaults target a MacBook Air M1 (8 GB RAM):

- **Safe Mode ON** — sequential processing, small batches.
- Exactly **one queue worker** (`deploy.replicas: 1` + `QUEUE_WORKER_COUNT=1`); never auto-scaled.
- Docker memory/CPU limits per service from `.env`.
- The pipeline refuses to start new heavy jobs when container RAM usage ≥ 85% (job is released for 60 s, retried later).
- External LLM/embedding APIs only. No local models, no auto-downloads, no OCR unless a PDF page lacks a text layer (reported in `meta.needs_ocr`).
- Scaling up (more workers, bigger batches) is manual, via Technical Settings — intended for stronger hardware.

Hard rules: the app never kills OS processes, never touches macOS/Windows settings, never deletes volumes without confirmation.
