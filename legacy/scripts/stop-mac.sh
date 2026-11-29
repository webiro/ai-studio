#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
docker compose stop
echo "🛑 Stopped. Data volumes are preserved (nothing was deleted)."
