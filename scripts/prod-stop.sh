#!/usr/bin/env bash
# Stops the containerized app. Data (SQLite DB + uploads) persists in named volumes.
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose down

echo "Containers stopped. Data volumes preserved (use 'docker compose down -v' to wipe them)."
