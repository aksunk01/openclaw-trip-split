#!/usr/bin/env bash
# Stops the dev processes started by scripts/dev-start.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

PID_FILE=".dev-pids"
if [ -f "$PID_FILE" ]; then
  read -r BACKEND_PID WEB_PID < "$PID_FILE"
  kill "$BACKEND_PID" "$WEB_PID" 2>/dev/null || true
  rm -f "$PID_FILE"
fi

# npm wraps the actual process, so also stop anything it spawned.
pkill -f "nodemon src/server.js" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true

echo "Dev servers stopped."
