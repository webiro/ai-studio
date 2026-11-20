#!/usr/bin/env bash
# AI Studio launcher for macOS (also works on Linux).
set -e
cd "$(dirname "$0")/.."

if ! docker info >/dev/null 2>&1; then
  echo "❌ Docker Desktop is not running. Start it and retry."
  exit 1
fi

if [ ! -f .env ]; then
  echo "ℹ️  No .env found — creating one from .env.example with generated passwords."
  cp .env.example .env
  for key in MYSQL_PASSWORD MYSQL_ROOT_PASSWORD REDIS_PASSWORD QDRANT_API_KEY; do
    val=$(LC_ALL=C openssl rand -hex 16)
    sed -i '' "s|${key}=change-me.*|${key}=${val}|" .env
  done
fi

echo "🚀 Starting AI Studio (first build may take several minutes)…"
docker compose up -d --build

echo "⏳ Waiting for services to become healthy…"
for i in $(seq 1 60); do
  unhealthy=$(docker compose ps --format '{{.Service}} {{.Health}}' 2>/dev/null | grep -cv healthy || true)
  [ "$unhealthy" = "0" ] && break
  sleep 3
done

docker compose ps
IP=$(ipconfig getifaddr en0 2>/dev/null || echo "<your-mac-ip>")
echo ""
echo "✅ Panel:   http://localhost:${PANEL_PORT:-8080}"
echo "🌐 LAN:     http://${IP}:${PANEL_PORT:-8080}  (if PANEL_BIND=0.0.0.0)"
echo "🛑 Stop:    ./scripts/stop-mac.sh"
