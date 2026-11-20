#!/usr/bin/env bash
cd "$(dirname "$0")/.."
docker compose ps
echo ""
echo "Panel: http://localhost:${PANEL_PORT:-8080}"
