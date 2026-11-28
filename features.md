# TripSplit — Feature Spec

Trip expense splitter: create trips, add participants, log shared expenses, see who owes whom, and settle up with the minimum number of transfers.

Current state: vanilla-JS single-file frontend (`index.html`) hitting an Express + JSON-file backend (`server.js`). This doc specs what a real version of the product should have — backend endpoints and a proper React + shadcn/ui frontend — organized as features, each with its backend contract and its UI.

---

## 0. Stack

**Backend:** Express (keep), move `db.json` to real SQLite via `knex` (the scaffolding already exists in `init_db.js` — finish wiring it up instead of running two parallel storage systems).

**Frontend:** React + Vite, TypeScript, Tailwind, **shadcn/ui** as the component layer. Specific libraries beyond shadcn's defaults:
- `recharts` — balance/spending charts (shadcn's chart component wraps this already)
- `react-hook-form` + `zod` — form state and validation (shadcn's `Form` is built for this pair)
- `@tanstack/react-query` — server state, caching, optimistic updates
- `react-router-dom` — trip list / trip detail / settings routes
- `sonner` — toasts (shadcn's recommended toast replacement)
- `date-fns` — date formatting
- `cmdk` (via shadcn `Command`) — quick-switch between trips

Why not stay single-file: a cash-flow app that looks hand-built needs real layout composition (sidebar, data tables, dialogs, charts) — Tailwind utility soup in one HTML file can't give that without becoming unmaintainable, and it's the single biggest reason the current UI reads as AI-generated (every surface is `bg-white border rounded-xl shadow-sm`, no visual hierarchy, no density variation).

---

## 1. Trips

### Backend
Already present (`GET/POST/PUT/DELETE /api/trips`). Add:
- `GET /api/trips/:id` — single trip with aggregate stats (total spent, participant count, last activity) so the dashboard card doesn't require fetching transactions for every trip just to show a total.
- Trip model gains `currency` (default `USD`) and `archived` (boolean) — real trip-splitting apps need both; don't build multi-currency conversion, just store the code and format with it.

### Frontend
- **Trips dashboard** (`/`): shadcn `Card` grid, 3-up on desktop. Each card: trip name, date range or "started {relative date}", participant avatar stack (shadcn `Avatar` + `AvatarGroup` pattern, stacked with `-ml-2`), total spent. Card click → trip detail. Overflow menu (shadcn `DropdownMenu` via a `MoreHorizontal` icon button, appears on hover) for Edit/Archive/Delete instead of inline text links that scream "AI builder."
- **Create/Edit trip**: shadcn `Dialog` with `Form` (react-hook-form + zod), single `Input` for name, `Select` for currency.
- **Delete**: shadcn `AlertDialog`, not `window.confirm` (the current app uses raw `confirm()` — replace every instance).
- Empty state when no trips: centered illustration-less state — icon (lucide `Plane` or `Luggage`), heading, one-line copy, primary button. Avoid the dashed-border placeholder box pattern used for "no transactions" — use the same empty-state component everywhere for consistency.

---

## 2. Participants

### Backend
Already present (`GET/POST/PUT/DELETE` on `/api/trips/:tripId/tags` and `/api/tags/:id`). Add:
- Validation: reject duplicate participant names within the same trip (case-insensitive) — currently nothing stops two "Alice" tags.
- `GET /api/tags/:id/transactions` — used by the delete-confirmation flow instead of fetching *all* trip transactions client-side and filtering (what `initDeleteTag` does now).

### Frontend
- Participants rendered as shadcn `Badge` (outline variant) in a horizontal wrap, each with initials-only `Avatar` prefix for visual texture instead of flat text chips.
- Add participant: inline `Input` + icon button, not a separate modal — this is a fast, repeated action.
- Edit/delete per participant: click opens a `Popover` (not the current absolutely-positioned hover div, which breaks on touch) with Edit/Delete actions.
- Delete-with-transfer flow: `Dialog` with `RadioGroup` — "Delete their expenses too" vs "Reassign to {Select another participant}" — mirrors current logic but as proper form controls instead of toggled `hidden` classes on raw buttons.

---

## 3. Transactions (Expenses)

### Backend
Already present. Add:
- Split modes beyond even split: `equal` (current behavior), `exact` (explicit amount per participant), `percentage`. Store `split_type` on the transaction and, for `exact`/`percentage`, a `value` per row in `transaction_splits` instead of assuming even division. This is the single most-requested feature in every real splitting app ("Bob only had one drink, don't split evenly").
- `category` field on transactions (`food`, `transport`, `lodging`, `activities`, `other`) — needed for the spending-by-category chart (§5).
- Server-side validation: amount > 0, at least one split participant, owner must be a participant of that trip.
- Pagination on `GET /api/trips/:tripId/transactions` (`?limit=&offset=`) once trips can have hundreds of expenses — not urgent now but the endpoint shape should accept it from the start so the frontend doesn't need a breaking change later.

### Frontend
- **Transaction list**: shadcn `Table` (sortable by date/amount) as the primary view instead of stacked cards — cards remain for mobile (`Table` collapses to a card list under `sm` breakpoint, a standard shadcn pattern).
- Receipt thumbnail: shadcn `AspectRatio` + `Dialog` for full-size view on click (replaces the current bare `<img>` + "View Full" link).
- **Add/Edit expense**: shadcn `Form` in a `Sheet` (slide-over from the right) rather than a centered `Dialog` — expense entry has enough fields (description, amount, category `Select`, paid-by `Select`, split-type `Tabs` [Equal/Exact/Percentage], per-participant `Checkbox` list that becomes editable `Input`s when split type isn't Equal, receipt `Input[type=file]` with drag-drop styling) that a side sheet reads less cramped than a modal.
- Split picker: shadcn `Checkbox` list for Equal mode; switches to a small table of `Input` fields (amount or %) per participant for Exact/Percentage, with a running total shown and a validation error (`FormMessage`) if it doesn't reconcile to 100% / the transaction total.
- Bulk select + delete: shadcn `Checkbox` in table rows, `Table`'s header checkbox for select-all, floating action bar (bottom of viewport, shadcn `Card` styled as a toolbar) showing "{n} selected · Delete" — replaces the current always-visible "Select All" text link.
- Deleting one or many: `AlertDialog` confirmation.

---

## 4. Balances & Settlements

### Backend
- Keep `GET /api/trips/:tripId/balances` (net balance per participant).
- **New:** `GET /api/trips/:tripId/settlements` — runs a debt-minimization algorithm and returns the minimal transfer list (`[{from, to, amount}]`). This is the actual point of `src/utils/settlementCalculator.js` and `final_settle_up.js`/`settle_up.js`, which currently exist as disconnected scripts nothing imports. Consolidate into one function, convert to CommonJS (match `server.js`), delete the duplicates, and call it from this endpoint. The naive "pay everyone you owe individually" view (what the balances endpoint currently implies) and the "minimum transactions" view are different features — expose both so users can see per-person detail *and* the shortest payoff path.
- **New:** `POST /api/trips/:tripId/settlements/:settlementId/confirm` — marks a suggested transfer as paid (store confirmed settlements in a new `settlements` table/collection: `{id, trip_id, from_tag_id, to_tag_id, amount, settled_at}`). Without this, "settle up" is just a calculator with no way to record that money actually changed hands, which means balances never change and the feature is cosmetic.

### Frontend
- **Balances panel**: keep the per-person expandable row (shadcn `Collapsible` or `Accordion` instead of a manual `hidden`-class toggle), colored amount using semantic color tokens (green/red via CSS variables, not hardcoded Tailwind green-600/red-600, so dark mode works) — show amount with a small up/down `TrendingUp`/`TrendingDown` icon rather than color alone (accessibility: color-blind users).
- **"Settle Up" view**: separate `Tabs` panel or dedicated route (`/trips/:id/settle`) showing the minimized transfer list as a sequence of `Card`s: "{Avatar A} owes {Avatar B}" with an arrow icon between, amount, and a "Mark as settled" `Button` that hits the confirm endpoint and optimistically removes the card (react-query `onMutate`).
- Settled history: small `Table` under the settle view listing past confirmed settlements with timestamps.

---

## 5. Trip Overview / Analytics

### Backend
- `GET /api/trips/:tripId/stats` — total spent, spend by category (for the chart below), spend by participant (who paid the most), average transaction size, date range.

### Frontend
- Trip detail header: stat row using shadcn's dashboard-style `Card`s (the "KPI tile" pattern — label, big number, small trend caption) for Total Spent / Your Balance / Participants — this is the kind of thing that immediately makes an app look like a real product rather than a CRUD form, and shadcn's blocks already have a reference layout for it.
- Spend-by-category: `recharts` donut/pie via shadcn `Chart` wrapper, legend as a simple list with colored dots, not a default recharts legend.
- Keep this panel collapsible/secondary — the transaction list and balances are the primary jobs-to-be-done; stats shouldn't push them below the fold.

---

## 6. Receipt Scanning (auto-fill from photo)

Upload a receipt photo and have the expense form fill itself in — amount, merchant/description, date, and (where printed) a line-item breakdown — instead of the user retyping what's already on the receipt.

### Backend
- Use a vision-capable LLM call (Claude) rather than a traditional OCR library — receipts are messy (crumpled, angled, faded thermal print) and a model reading the image as a photo + returning structured JSON is far more robust than OCR+regex, with no new infra to run.
- `POST /api/trips/:tripId/receipts/scan` — accepts the image (reuse the existing `multer` upload), sends it to the model with a prompt asking for a fixed JSON shape, returns the parsed result. Do not persist the image at this endpoint — scanning happens *before* the transaction is created, so just hand back the parsed fields; the real `receipt` upload still happens on `POST /api/trips/:tripId/transactions` as today.
- Response shape:
  ```json
  {
    "merchant": "Trader Joe's",
    "date": "2026-11-24",
    "total": 42.17,
    "currency": "USD",
    "line_items": [{ "description": "Oat milk", "amount": 4.99 }, ...],
    "confidence": "high" | "low"
  }
  ```
- Model returns `confidence: "low"` (plus whatever fields it could still read) when the image is blurry/unreadable rather than guessing — the frontend uses this to decide whether to pre-fill silently or flag fields for review.
- Validate the model's JSON server-side (zod/ajv schema: `total` numeric and > 0, `date` parseable, `line_items` array) before returning it — never trust it goes into the transaction unexamined, since the user still submits the real create/update call separately.
- Rate-limit or size-cap the endpoint (e.g. reuse multer's existing file-size limit) since each call costs a model request.

### Frontend
- In the Add/Edit Expense `Sheet` (§3), the receipt `Input[type=file]` gets a "Scan receipt" affordance: once a file is selected, show a small inline `Button` ("Autofill from receipt") next to the preview thumbnail — scanning is opt-in per upload, not automatic, so a user who just wants to attach a photo without waiting on a model call isn't blocked.
- While scanning: disable the button and show a `Spinner`/`Loader2` icon in it ("Scanning…").
- On success: fill `description` (from merchant), `amount` (from total), and if a `date` field exists on the form, that too — fields the user already typed into are **not** silently overwritten; only autofill into empty fields, and show a small `sonner` toast ("Filled in from receipt — review before saving").
- If `confidence: "low"` or fields are missing: still fill what's available, but surface a `FormMessage`-style inline note under the affected field ("Couldn't read this clearly — double check") instead of a toast alone, since the user needs to notice it while looking at that specific input.
- Line items: if the receipt has them, show a collapsible `Accordion` ("See N items from receipt") below the amount field, read-only — this is reference for the user when they manually adjust splits, not a feature that creates per-item splits (that's real added complexity for a rare case; skip it unless requested).
- On scan failure (network/model error): toast with a plain "Couldn't read that receipt, enter details manually" — never block the rest of the form.

---

## 7. Layout & Navigation (ties the whole UI together)

- Persistent shell: shadcn `Sidebar` (the `sidebar-07`-style block) with trip switcher (`Command`/`Popover` combo, keyboard `⌘K`) at top, nav items (Overview, Expenses, Balances, Settle Up) below, user/theme toggle at the bottom. This single change — a real app shell instead of a `max-w-4xl mx-auto` centered column — is what most separates "looks hand-built" from "looks like a generated demo."
- Light/dark mode: shadcn's standard `next-themes`-pattern toggle (works fine with plain Vite too), CSS variables already defined per shadcn's theming convention.
- Typography: keep Inter, but set an actual type scale via Tailwind config (`text-sm`/`text-base` deliberately, not every heading at `text-xl font-semibold tracking-tight` like the current file does for every single modal).
- Loading states: shadcn `Skeleton` matching the shape of the content being loaded (table rows, card grid) instead of a single centered spinner — skeletons are the detail that most reliably kills the "obviously AI-built" look because spinners-everywhere is the single most common tell.
- Toasts: `sonner` for every mutation result (expense added, participant deleted, settlement confirmed) instead of silent success / console-logged failure, which is all the current app does.

---

## 8. Out of scope (explicitly not building)

- Multi-currency conversion (store the code, don't fetch exchange rates).
- Auth/multi-user accounts — this is a single-browser/local tool per the current `db.json` design; adding login is a different project.
- Real-time collaboration (websockets) — not needed for the stated use case.
- Per-item split assignment from scanned line items (e.g. "assign this $4.99 item to just Bob") — §6 shows line items as read-only reference only; turning them into individual splits is a meaningfully bigger feature (needs its own split-type and UI) and should be its own future spec if actually wanted.
