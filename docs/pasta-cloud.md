# PastaCloud Integration — BLOCKED

Status: **not implemented** — per project rules, no endpoint/auth/response structure was guessed.

Required to proceed: official PastaCloud API documentation (base URL, auth header scheme, whether the chat/completions + embeddings interfaces are OpenAI-compatible) or a working API key to probe with.

Once available: register it as a provider (`driver: pasta_cloud`). If OpenAI-compatible, the existing driver works as-is; otherwise add a dedicated adapter in `App\Services\*` and keep it out of core logic.
