#!/usr/bin/env bash
# One-time setup for a fresh Linux machine: installs Docker, Ollama, and the
# receipt-scanning model, then builds and starts the containerized app via
# docker compose. Safe to re-run — every step checks whether it's already done.
#
# Supports Debian/Ubuntu (apt) and RHEL/Fedora (dnf). Run as a user with sudo access.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Checking OS"
if [ -f /etc/debian_version ]; then
  PKG_MANAGER=apt
elif command -v dnf >/dev/null 2>&1; then
  PKG_MANAGER=dnf
else
  echo "Unsupported Linux distribution (needs apt or dnf). Install Docker and Ollama manually, then run scripts/prod-start.sh." >&2
  exit 1
fi

echo "==> Checking Docker"
if ! command -v docker >/dev/null 2>&1; then
  echo "Installing Docker..."
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
  echo "Docker installed. You may need to log out and back in for group membership to take effect."
else
  echo "Docker already installed ($(docker --version))."
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose plugin not found. Installing..."
  if [ "$PKG_MANAGER" = apt ]; then
    sudo apt-get update -y
    sudo apt-get install -y docker-compose-plugin
  else
    sudo dnf install -y docker-compose-plugin
  fi
fi

echo "==> Checking Ollama"
if ! command -v ollama >/dev/null 2>&1; then
  echo "Installing Ollama..."
  curl -fsSL https://ollama.com/install.sh | sh
else
  echo "Ollama already installed ($(ollama --version 2>&1 | head -1))."
fi

if ! systemctl is-active --quiet ollama 2>/dev/null; then
  echo "Starting Ollama service..."
  sudo systemctl enable --now ollama
fi

MODEL="${OLLAMA_MODEL:-qwen2.5vl:7b}"
echo "==> Checking Ollama model ($MODEL)"
if ! ollama list 2>/dev/null | grep -q "^${MODEL%%:*}"; then
  echo "Pulling $MODEL (this can take a while on first run)..."
  ollama pull "$MODEL"
else
  echo "$MODEL already pulled."
fi

echo "==> Building and starting the app"
if ! docker info >/dev/null 2>&1; then
  echo "Can't talk to Docker as $USER yet (group membership needs a fresh login). Using sudo for this run."
  sudo ./scripts/prod-start.sh
else
  ./scripts/prod-start.sh
fi

cat <<EOF

Setup complete.
  App:     http://localhost:8080
  API:     http://localhost:3001
  Stop:    npm run prod:stop  (or scripts/prod-stop.sh)

If this is the first time 'docker' was installed for your user, log out and
back in (or run 'newgrp docker') before running docker commands directly.
EOF
