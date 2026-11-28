# TripSplit

A trip expense splitter: create trips, add participants, log shared expenses (with AI-assisted
receipt scanning), see who owes whom, and settle up with the minimum number of transfers.

See [`features.md`](./features.md) for the full feature spec this app implements.

## Stack

- **Backend** (`backend/`): Express + Knex + SQLite. Receipt scanning calls a local
  [Ollama](https://ollama.com) vision model (`qwen2.5vl:7b` by default) — no data leaves the
  machine.
- **Frontend** (`web/`): React + Vite + TypeScript + Tailwind + shadcn/ui, TanStack Query,
  react-hook-form/zod, recharts.

## Prerequisites

- Node.js 20+
- [Ollama](https://ollama.com) running locally with a vision-capable model pulled:
  ```bash
  ollama pull qwen2.5vl:7b
  ```
  (Receipt scanning will fail gracefully with an error toast if Ollama isn't reachable — nothing
  else in the app depends on it.)
- Docker + Docker Compose (only needed for the containerized/prod path)

## Development

Runs the backend (nodemon, auto-migrates the SQLite DB) and frontend (Vite) as local processes:

```bash
npm run dev        # http://localhost:5173 (frontend), http://localhost:3001 (API)
npm run dev:stop
```

Logs land in `backend.dev.log` / `web.dev.log` at the repo root.

## Production (Docker)

Builds and runs both services in containers behind nginx. The backend container reaches your
host's Ollama via `host.docker.internal`, so Ollama itself still runs on the host, not in a
container.

```bash
npm run prod        # http://localhost:8080
npm run prod:stop    # stops containers; SQLite data + uploaded receipts persist in named volumes
```

To wipe persisted data: `docker compose down -v`.

Environment variables (set in `docker-compose.yml` or your own `.env`):

| Variable       | Default                              | Purpose                          |
| -------------- | ------------------------------------- | --------------------------------- |
| `PORT`         | `3001`                                | Backend port                      |
| `DB_FILE`      | `./data/tripsplit.sqlite3`            | SQLite file path                  |
| `OLLAMA_URL`   | `http://localhost:11434`              | Ollama API base URL               |
| `OLLAMA_MODEL` | `qwen2.5vl:7b`                        | Vision model used for receipt OCR |

## Project layout

```
backend/    Express API, Knex migrations, Ollama receipt-scan service
web/        React frontend (shadcn/ui)
scripts/    dev/prod start & stop scripts
legacy/     the original single-file prototype (index.html + db.json), kept for reference
```
