# Real-Time Chat — Implementation Plan

Target: working **cloud-deployed** app by 3.6 interview.
Stack: React + TS + Vite + Shadcn/Tailwind + Zustand on the frontend;
Cloudflare Workers + Durable Objects (SQLite + WebSocket Hibernation) on the backend.
Hosting: 100% Cloudflare — single Worker serves both the API and the built frontend (Workers Assets).

---

## Phase 0 — Repo & tooling (≈30 min)

- [ ] `npm create cloudflare@latest -- durable-object-starter`
  - When prompted: TypeScript, git=yes, deploy=no
  - This bootstraps a Worker + DO with SQLite migration already configured
- [ ] Verify the generated `wrangler.jsonc` (note: starter uses `.jsonc`, not `.toml`) contains:
  - `[[durable_objects.bindings]]` with a class name (rename to `ChatRoom` later in Phase 2)
  - `[[migrations]]` with `new_sqlite_classes` — confirm SQLite, not KV-backed
- [ ] Restructure into NPM workspaces:
  - Move generated project to `apps/worker/`
  - Create `apps/web/` via `npm create vite@latest` → React + TS, then Tailwind + Shadcn
  - Create `packages/shared/` for shared types (no build step)
- [ ] Root `package.json` with `workspaces: ["apps/*", "packages/*"]`
- [ ] Root scripts: `dev:web`, `dev:worker`, `dev` (concurrently)
- [ ] Commit. Push to GitHub.

**Done when:** `npm run dev` boots Vite on :5173 and Wrangler on :8787; both show their default pages; `wscat`-ing or curling the Worker hits the placeholder DO successfully.

---

## Phase 1 — Shared contract (≈15 min)

Define the wire protocol first. Everything else depends on it.

- [ ] `packages/shared/src/messages.ts`:

```ts
// Client → Server
export type ClientMessage = { type: "claim"; username: string } | { type: "chat"; content: string };

// Server → Client
export type ServerMessage =
	| { type: "claim_ok"; username: string }
	| { type: "claim_err"; reason: "taken" | "invalid" }
	| { type: "history"; messages: ChatMessage[] }
	| { type: "chat"; message: ChatMessage }
	| { type: "system"; text: string };

export interface ChatMessage {
	id: string; // uuid
	username: string;
	content: string;
	createdAt: number; // unix ms
}
```

- [ ] Both apps import via `@chat/shared` workspace alias.

**Done when:** types resolve in both `apps/web` and `apps/worker`.

---

## Phase 2 — Backend: Durable Object with SQLite (≈1.5 h)

- [ ] `apps/worker/src/ChatRoom.ts` — DO class
  - Constructor: ensure SQLite tables exist
    - `users(username TEXT PRIMARY KEY, created_at INTEGER)`
    - `messages(id TEXT PRIMARY KEY, username TEXT, content TEXT, created_at INTEGER)`
    - index on `messages(created_at)`
  - `fetch(req)` — handle WS upgrade; reject non-upgrade requests with **426 Upgrade Required**
  - Use **WebSocket Hibernation API**: `state.acceptWebSocket(server)` (not `server.accept()`)
  - Implement `webSocketMessage(ws, msg)`, `webSocketClose(ws, ...)`, and `webSocketError(ws, error)` handlers
  - `webSocketError`: log the error (prevents silent failures during hibernation)
- [ ] `apps/worker/src/index.ts` — Worker entry
  - Route `GET /api/ws` → forward to DO named `"global"` (singleton)
  - Route `GET /api/health` → 200 OK (sanity check)
  - All other routes → fall through to Workers Assets (the built frontend)
- [ ] Connection lifecycle:
  - On connect: socket is anonymous; attach state via `ws.serializeAttachment({ username: null })`
  - On `claim`: validate (length 2–20, charset `[a-zA-Z0-9_-]`), check `users` — if username exists, treat as idempotent re-claim (send `claim_ok`); if new, insert; if invalid, send `claim_err`. Then send `history` (last 50 messages, oldest→newest)
  - History query: `SELECT ... ORDER BY created_at DESC LIMIT 50`, then reverse in code to get oldest→newest
  - On `chat`: require attached username, generate id (`crypto.randomUUID()`), insert into `messages`, **broadcast** to all hibernating sockets via `state.getWebSockets()` (sender receives their own message back — frontend dedupes by `id`)
  - On close: nothing to clean up yet (username persists in `users` — see "Discussion points")
- [ ] `wrangler.jsonc` — update existing file (not `.toml`):
  - Rename `MyDurableObject` → `ChatRoom` in both the binding and the `v1` migration (safe since never deployed)
  - Change binding name from `MY_DURABLE_OBJECT` to `CHAT_ROOM`
  - Run `npm -w @chat/worker run cf-typegen` after changes to regenerate `worker-configuration.d.ts`

```jsonc
  "durable_objects": {
    "bindings": [{ "class_name": "ChatRoom", "name": "CHAT_ROOM" }]
  },
  "migrations": [{ "new_sqlite_classes": ["ChatRoom"], "tag": "v1" }]
```

**Done when:** `wscat -c ws://localhost:8787/api/ws` connects; sending `{"type":"claim","username":"alice"}` returns `claim_ok` + history (last 50 messages); a second wscat session sees alice's chat messages.

---

## Phase 3 — Frontend: state & WS client (≈1 h)

- [ ] `apps/web/src/lib/socket.ts` — thin wrapper around `WebSocket`
  - `connect(url)`, `send(msg: ClientMessage)`, auto-reconnect with exponential backoff (1s → 30s cap)
  - Emits typed events; no global singleton — owned by the Zustand store
- [ ] `apps/web/src/store/chat.ts` — Zustand store
  - State: `connection: 'idle'|'connecting'|'open'|'closed'`, `username: string|null`, `messages: ChatMessage[]`, `claimError: string|null`
  - Actions: `connect()`, `claim(username)`, `sendMessage(content)`
  - On `history`: replace messages; on `chat`: append (dedupe by id)
- [ ] Persist `username` to `localStorage`; on app boot (and on every reconnect), if present, auto-re-claim it. Works because `claim` is idempotent on the server.
- [ ] WS URL: derive from `window.location` since frontend and backend share an origin
      → `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`.
      In dev, Vite proxies `/api` to `:8787` (configure in `vite.config.ts`).

**Done when:** opening the browser console and calling store actions sends/receives messages correctly.

---

## Phase 4 — Frontend: UI (≈1.5 h)

Install Shadcn components as you need them: `button`, `input`, `card`, `scroll-area`, `avatar`.

- [ ] **Login screen** (`<UsernamePicker />`)
  - Single Input + Button, client-side validation matching server regex
  - Show `claimError` inline
  - Submit → `store.claim(username)`
- [ ] **Chat screen** (`<ChatRoom />`)
  - Header: current username + connection indicator dot (green/yellow/red)
  - Message list: scrollable, auto-scroll-to-bottom on new message _unless_ user has scrolled up (track with a ref)
  - Each message: avatar with initials, username, timestamp (relative: "2m ago"), content
  - Composer: Input + Send button, Enter submits, Shift+Enter newline (use `<Textarea>` if you want this), disabled while connection ≠ 'open'
- [ ] Route between them based on `username` in store (no router needed yet — just a conditional render)

**Done when:** Two browser tabs, two usernames, messages appear in both in real time, refresh restores the session.

---

## Phase 5 — Cloud deploy (Cloudflare) (≈30 min)

Single-Worker deploy: the Worker serves both `/api/*` and the built React app via Workers Assets.

- [ ] Build the frontend: `cd apps/web && npm run build` → produces `apps/web/dist/`
- [ ] Add to `apps/worker/wrangler.toml`:

```toml
  name = "chat-<yourname>"   # becomes chat-<yourname>.workers.dev
  main = "src/index.ts"
  compatibility_date = "2025-05-01"

  [assets]
  directory = "../web/dist"
  binding = "ASSETS"
  not_found_handling = "single-page-application"   # SPA fallback to index.html
```

- [ ] Worker entry: unmatched routes call `env.ASSETS.fetch(req)` so the React app handles its own routing
- [ ] Add a root npm script: `"deploy": "npm -w apps/web run build && npm -w apps/worker exec wrangler deploy"`
- [ ] `npm run deploy`
- [ ] Smoke test on your phone over cellular — confirms it's actually deployed and not localhost magic

**Done when:** the URL `https://chat-<yourname>.workers.dev` loads the app and chats work end-to-end.

---

## Phase 6 — Polish (time-permitting)

- [ ] Empty state for message list ("No messages yet — say hi 👋")
- [ ] Loading state during initial connect
- [ ] One basic test: a vitest test on the message reducer logic
- [ ] Tighten the rate limit: max 1 message / 500ms per socket in the DO

---

## Phase 7 — README & architecture writeup (≈45 min)

The interviewers will read this before the call. Make it count.

- [ ] **README.md** at repo root:
  - One-paragraph what-and-why
  - Live URL + screenshot/GIF
  - Local dev: `npm install && npm run dev` — exact commands, nothing else
  - Deploy: one command
  - Repo layout (the monorepo tree)
- [ ] **ARCHITECTURE.md** (or a section in the README):
  - Sequence diagram or text walkthrough of: page load → WS connect → claim → chat → broadcast → persist
  - Why Durable Objects (single-writer consistency, co-located SQLite, hibernation economics)
  - Why one DO instance (`"global"`) and how it generalizes to channels
  - The message protocol (the discriminated union from Phase 1)
  - Trade-offs you made knowingly: username persistence on disconnect, no auth, single-region DO, history capped at 50
  - "What I'd do next" — pick 2–3 from the future-features list and sketch how (this signals you think past the deliverable)

**Done when:** a stranger could clone the repo, follow the README, and have it running in 5 minutes.

---

## What this plan deliberately leaves easy to add later

| Future feature   | Hook already in place                                                           |
| ---------------- | ------------------------------------------------------------------------------- |
| Real auth        | Replace `claim` handshake with a token verify; username flow unchanged          |
| Channels         | DO is already addressed by name; route `/api/ws/:channelId` → DO by id          |
| DMs              | DM is a 2-person channel; same DO pattern                                       |
| Typing indicator | Add `{type: 'typing'}` variant to the discriminated union, no broadcast persist |
| Read receipts    | `messages.id` + `created_at` already exist; add `read_at` per (user, msg) table |
| Online indicator | DO already tracks `getWebSockets()`; expose presence via a `presence` message   |

---

## Discussion points (interviewers love these)

- **Why one DO?** Strong consistency for the channel; SQLite is co-located; fan-out is cheap because hibernation keeps connections without compute cost.
- **Why hibernation?** A DO with 100 idle connections costs nothing; without hibernation, it would stay billed.
- **Why a single Worker serving both API and assets?** Same-origin WS (no CORS), one deploy, one URL. Splitting frontend onto Pages is trivial if needed.
- **Username persistence trade-off:** usernames stay claimed forever in `users`. `claim` is idempotent — re-claiming an existing name succeeds (no auth, so no security difference). This enables localStorage-based session restore across refreshes and reconnects. With real auth this becomes a proper login.
- **Where this would break at scale:** one DO = one region = single point of contention. For a global chat with millions of users you'd shard by channel and add a pub/sub layer. Worth naming, not solving.
