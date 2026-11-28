# TripSplit

TripSplit is a trip-expense-splitting app: create a trip, add the people on it, log shared
expenses as they happen (optionally scanning the receipt with a local AI model instead of typing
it in), see who owes whom at a glance, and settle up with the fewest possible transfers.

Everything runs locally. There's no login, no cloud database, and the one AI feature (receipt
scanning) calls a model running on your own machine via [Ollama](https://ollama.com) — no data
ever leaves the machine.

See [`features.md`](./features.md) for the original feature spec this app was built against.

## Features

### Trips
Create, rename, and delete trips. Each trip tracks its own currency, participants, expenses, and
balances independently. The trip list shows total spent, expense count, and participant count at
a glance.

### Participants
Add people to a trip by name (no accounts, just labels). Rename or remove a participant at any
time — if they're currently the payer on any expenses, you're asked to either reassign those
expenses to someone else or delete them before the participant is removed, so balances never end
up pointing at someone who no longer exists.

### Expenses
Log an expense with a description, amount, category, who paid, and who it's split between.
Three ways to split a bill:
- **Equal** — divided evenly among everyone selected.
- **Exact** — type the exact dollar amount each person owes (must add up to the total).
- **Percentage** — assign a percentage to each person (must add up to 100%).

Expenses can carry an attached receipt photo, be edited after the fact, and be bulk-deleted from
the expense table.

### AI receipt scanning
Attach a photo of a receipt and hit **Autofill** to have a local vision model (Qwen 2.5-VL,
served by Ollama) read the merchant name, total, date, and line items off the photo and fill in
the expense form for you. It only fills in fields you haven't already typed into, flags anything
it wasn't confident about so you can double-check it, and shows the line items it found as
reference underneath the form. If Ollama isn't running, scanning just fails gracefully with a
toast — nothing else in the app depends on it.

### Balances
Every participant's net balance is computed from all their expenses (and any splits other than
"equal" are accounted for precisely). Expand a person's row to see exactly which expenses make up
what they're owed.

### Settle Up
Rather than generating a transfer for every single expense, balances are netted down to one
number per person first, then matched with a greedy debtor/creditor algorithm to produce the
*minimum* number of transfers that settles the whole trip — so two people who paid for almost
everything and one person who chipped in for a single round of drinks don't turn into a dozen
micro-payments. Mark a suggested transfer as paid and it's recorded in the trip's settlement
history and immediately reflected in everyone's balance.

### Stats
A quick read on a trip's spending: total spent, number of expenses, and a spend-by-category
breakdown chart.

## How it's built

```
backend/    Express API, Knex + SQLite, the Ollama receipt-scan service
web/        React + Vite + TypeScript frontend, shadcn/ui components
scripts/    dev/prod start & stop scripts
legacy/     the original single-file prototype (index.html + server.js), kept for reference
```

**Backend** — Express, with SQLite (via Knex) as the database. Five tables: `trips`,
`user_tags` (participants), `transactions`, `transaction_splits`, and `settlements`. Receipt
uploads are stored on disk and served back as static files. The settlement-minimization and
split-math logic each live in their own small service module rather than inline in the routes.

**Frontend** — React + Vite + TypeScript, styled with Tailwind and [shadcn/ui](https://ui.shadcn.com)
components, TanStack Query for server state, react-hook-form + zod for forms, and Recharts for the
spend-by-category chart. The layout is a persistent sidebar (trip switcher, per-trip navigation)
around four views per trip: Overview, Expenses, Balances, and Settle Up. Dark mode is the default
theme, with a toggle to switch to light.

**AI** — a single call to a local Ollama server (`/api/generate`) with the receipt image and a
prompt asking for structured JSON back (merchant, date, total, line items, a confidence flag).
The response is validated against a schema before it's ever shown to the user; if the model
returns anything malformed, the scan just comes back empty/low-confidence instead of erroring.

## Prerequisites

- Node.js 20+
- [Ollama](https://ollama.com) running locally, with a vision-capable model pulled:
  ```bash
  ollama pull qwen2.5vl:7b
  ```
  (Receipt scanning will fail gracefully with an error toast if Ollama isn't reachable — nothing
  else in the app depends on it.)
- Docker + Docker Compose (only needed for the containerized/production path)

## Running it

### Fresh Linux server

`scripts/setup.sh` installs everything needed (Docker, Ollama, the receipt-scanning model) and
brings the app up via Docker Compose. Idempotent — safe to re-run. Supports Debian/Ubuntu (apt)
and RHEL/Fedora (dnf):

```bash
npm run setup
```

### Development

Runs the backend (nodemon, auto-migrates the SQLite database) and frontend (Vite) as local
processes:

```bash
npm run dev         # http://localhost:5173 (frontend), http://localhost:3001 (API)
npm run dev:stop
```

Logs land in `backend.dev.log` / `web.dev.log` at the repo root.

### Production (Docker)

Builds and runs both services in containers behind nginx. Ollama itself still runs on your host
(not in a container) — the backend container reaches it via `host.docker.internal`.

```bash
npm run prod         # http://localhost:8080
npm run prod:stop    # stops containers; SQLite data + uploaded receipts persist in named volumes
```

To wipe persisted data entirely: `docker compose down -v`.

Environment variables (set in `docker-compose.yml` or your own `.env`):

| Variable       | Default                   | Purpose                            |
| -------------- | -------------------------- | ----------------------------------- |
| `PORT`         | `3001`                      | Backend port                        |
| `DB_FILE`      | `./data/tripsplit.sqlite3`  | SQLite file path                    |
| `OLLAMA_URL`   | `http://localhost:11434`    | Ollama API base URL                 |
| `OLLAMA_MODEL` | `qwen2.5vl:7b`               | Vision model used for receipt OCR   |

## API overview

All endpoints are under `/api`.

| Method & path                                   | Purpose                                   |
| ------------------------------------------------ | ------------------------------------------ |
| `GET/POST/PUT/DELETE /trips[/:id]`               | Manage trips                               |
| `GET/POST /trips/:tripId/tags`, `PUT/DELETE /tags/:id` | Manage participants                  |
| `GET/POST /trips/:tripId/transactions`, `PUT/DELETE .../transactions/:id` | Manage expenses    |
| `GET /trips/:tripId/balances`                    | Net balance per participant                |
| `GET /trips/:tripId/settlements`                 | Minimal suggested transfers                |
| `POST /trips/:tripId/settlements`                | Record a settlement as paid                |
| `GET /trips/:tripId/settlements/history`         | Past settlements                           |
| `GET /trips/:tripId/stats`                       | Totals and spend-by-category/participant   |
| `POST /trips/:tripId/receipts/scan`              | AI-scan a receipt photo, returns parsed fields |

## What's intentionally not here

- **No accounts or login** — this is a single-browser, local-first tool. Anyone with access to the
  app has access to every trip in it.
- **No multi-currency conversion** — a trip has one currency; amounts aren't converted between
  trips.
- **No real-time collaboration** — no websockets; two people editing the same trip at once will
  just overwrite each other's changes on the next refresh.
- **No automated tests yet** — correctness has been verified manually (API calls + browser
  walkthroughs covering trip/participant/expense CRUD, all three split types, settlement math, and
  the receipt-scan pipeline against a real Ollama model).
