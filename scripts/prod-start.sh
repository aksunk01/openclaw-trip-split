#!/usr/bin/env bash
# Builds and starts the containerized app (backend + frontend) via docker compose.
# Expects Ollama running on the host at localhost:11434 (backend reaches it via host.docker.internal).
set -euo pipefail
cd "$(dirname "$0")/.."

if ! curl -sf http://localhost:11434/api/tags >/dev/null 2>&1; then
  echo "Warning: Ollama doesn't seem to be running on the host — receipt scanning will fail." >&2
fi

docker compose up -d --build

echo "App: http://localhost:8080"
echo "API: http://localhost:3001"
