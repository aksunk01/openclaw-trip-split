#!/usr/bin/env bash
# Starts the backend (nodemon) and frontend (vite) as local dev processes.
set -euo pipefail
cd "$(dirname "$0")/.."

PID_FILE=".dev-pids"
if [ -f "$PID_FILE" ]; then
  echo "Dev servers already running (found $PID_FILE). Run scripts/dev-stop.sh first." >&2
  exit 1
fi

if ! curl -sf http://localhost:11434/api/tags >/dev/null 2>&1; then
  echo "Warning: Ollama doesn't seem to be running on localhost:11434 — receipt scanning will fail." >&2
fi

mkdir -p backend/data backend/uploads
(cd backend && npx knex --knexfile src/db/knexfile.js migrate:latest)

nohup npm --prefix backend run dev > backend.dev.log 2>&1 &
BACKEND_PID=$!

nohup npm --prefix web run dev > web.dev.log 2>&1 &
WEB_PID=$!

echo "$BACKEND_PID $WEB_PID" > "$PID_FILE"

echo "Backend:  http://localhost:3001  (log: backend.dev.log, pid: $BACKEND_PID)"
echo "Frontend: http://localhost:5173  (log: web.dev.log, pid: $WEB_PID)"
