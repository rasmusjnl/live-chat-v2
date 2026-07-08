# Authentication — Implementation Guide

Goal: replace the current trivial `claim` handshake (any client can claim any username, no ownership check) with real accounts.

Decisions already made — don't re-litigate these while implementing:

- **Open public self-serve signup.** Anyone can register. This rules out Cloudflare Access/Zero Trust (built for admin-curated allowlists via an IdP, not open registration) and rules out OAuth-only login (requires the user to already have a Google/GitHub account).
- **[Better Auth](https://www.better-auth.com)**, core library, backed by **Cloudflare D1**. Use Better Auth's direct SQLite/D1 adapter — not the community `better-auth-cloudflare` wrapper package (it bundles unrelated R2/KV/geolocation features and its own DO-storage-adapter roadmap item is irrelevant here, since we're not using a DO as Better Auth's storage backend).
- **Multi-room chat and DMs are coming later, not now.** Don't build them — but keep identity resolution in the Worker's routing layer (`apps/worker/src/index.ts`), not inside `ChatRoom.ts`, so a future per-room Durable Object can reuse the same "resolve session → forward verified identity" logic unchanged.

---

## Phase 0 — Confirm version and one remaining unknown (≈15 min)

Better Auth 1.5+ added **first-party Cloudflare D1 support**: pass the `env.DB` binding directly as `database` and it's auto-detected — no Kysely, no `kysely-d1`, no custom adapter wiring. Internally it uses D1's `batch()` API for atomicity instead of `db.transaction()` (D1 has no transaction API), so the "will sign-up throw because it needs a transaction" risk from earlier drafts of this guide is already handled by the library. See <https://better-auth.com/blog/1-5#cloudflare-d1-support>.

- [ ] Install the worker-side dependencies: `npm -w @chat/worker install better-auth` and `npm -w @chat/worker install -D better-sqlite3` (the local-sqlite devDependency used only for CLI schema generation in Phase 1, never imported by the deployed Worker bundle). `@better-auth/cli` doesn't need installing — Phase 1 invokes it ad hoc via `npx`.
- [ ] **Make sure `better-auth` is pinned to ≥1.5** in `apps/worker/package.json` — this guide assumes the native D1 dialect, not the community `kysely-d1` package or the `better-auth-cloudflare` wrapper.
- [ ] **The Better Auth CLI still can't reach `env.DB`** — that binding only exists inside a live Worker request, so the CLI can't import your real runtime `auth.ts` to generate a schema even though the native dialect makes the runtime config trivial. Plan on a throwaway local config for schema generation (Phase 1).
- [ ] While you're in the docs, confirm the exact option name for the `username` plugin's custom validator (e.g. `usernameValidator`) at <https://www.better-auth.com/docs/plugins/username> — don't guess the signature when you get to Phase 2.

**Done when:** you've confirmed the installed `better-auth` version and read the D1 support section above.

---

## Phase 1 — Provision D1 and generate the schema (≈30 min)

- [ ] `wrangler d1 create live-chat-auth`, then add the resulting binding to `apps/worker/wrangler.jsonc` as a new `d1_databases` entry (binding name `DB`). Leave `migrations`/`durable_objects`/`assets` exactly as they are — this is a separate binding, unrelated to the DO's own SQLite storage.
- [ ] `npm -w @chat/worker run cf-typegen` to regenerate `worker-configuration.d.ts` so `env.DB` is typed.
- [ ] Add `BETTER_AUTH_SECRET` the same way `ADMIN_SECRET` already works: declare it in `apps/worker/src/secrets.d.ts`, put a value in `.dev.vars` locally, and plan to `wrangler secret put BETTER_AUTH_SECRET` before deploying. Never put it in `wrangler.jsonc`.
- [ ] Generate the schema from a **throwaway** config, not your real runtime one — e.g. `apps/worker/auth.cli-config.ts` using `better-sqlite3` (Node-only devDependency, never imported by the actual Worker bundle) with the same `betterAuth()` options (plugins, `emailAndPassword`, etc.) you'll use for real, just with a local sqlite `database` instead of `env.DB`. Run `npx @better-auth/cli generate` against it to produce `schema.sql`.
- [ ] Turn that generated SQL into a real migration: `wrangler d1 migrations create DB better_auth_core`, paste the generated DDL in, then `wrangler d1 migrations apply DB --local`. Expect roughly `user` (with `username`/`displayUsername` columns from the username plugin), `session`, `account`, `verification` tables — treat the generated file as the source of truth over any assumption about exact columns.

**Done when:** `wrangler d1 execute DB --local --command "SELECT name FROM sqlite_master WHERE type='table'"` shows the Better Auth tables.

---

## Phase 2 — Backend: routes and session resolution (≈45 min)

- [ ] Write `apps/worker/src/auth.ts` exporting a factory function (not a module-level singleton — `env.DB` and the request's origin are only available per-request in Workers) that builds a `betterAuth()` instance: `database: env.DB` (the native D1 dialect auto-detects the binding — no adapter/dialect object to construct), `emailAndPassword: { enabled: true }`, and the `username` plugin configured to reuse `isValidUsername` from `@chat/shared` for validation instead of duplicating the regex.
- [ ] In `apps/worker/src/index.ts`, add a new route: anything under `/api/auth/*` gets forwarded straight to `auth.handler(request)` — it's a plain `Request → Response` function, no framework required.
- [ ] Change the existing `/api/ws` handler: before forwarding to the DO, call `auth.api.getSession({ headers: request.headers })`. Browsers can't set custom headers on a WebSocket handshake, but they do send cookies automatically on same-origin requests, which is exactly what `getSession` reads.
  - If there's a session, build a new `Request` from the original one with `X-User-Id`/`X-Username` headers added, and forward *that* to the DO stub. Since the DO is only reachable through this binding, it can fully trust these headers.
  - If there's no session, forward the original request unchanged and let the DO treat the connection as anonymous — see the next bullet for why.
- [ ] **Don't return a 401 for an unauthenticated WS upgrade.** A non-101 response surfaces to the browser as an opaque `close`/`error` event, which the existing exponential-backoff reconnect loop in `apps/web/src/lib/socket.ts` can't distinguish from a transient network failure — it would just retry forever against a guaranteed rejection. Let the DO always accept the socket and gate on identity at the message layer instead (Phase 3).

**Done when:** `wrangler dev`, curl `/api/auth/sign-up/email` and confirm a session cookie comes back; a WS connection from a logged-in browser tab arrives at the DO carrying the identity headers.

---

## Phase 3 — Backend: ChatRoom and data model changes (≈45 min)

- [ ] In `apps/worker/src/ChatRoom.ts`, remove the `claim` and `leave` cases from `webSocketMessage` entirely — there's nothing left for a client to claim once identity arrives pre-verified.
- [ ] In `fetch()`, read `X-User-Id`/`X-Username` off the incoming request, build an `identity` object (or `null`), and `serializeAttachment({ identity })`. Immediately send a new `hello` server message with the identity right after `acceptWebSocket` — no more waiting on a client-initiated claim round trip. If authenticated, also send `history` and call `broadcastPresence()` at that point instead of after a claim.
- [ ] Update the `chat` case to read `identity` off the attachment (same `if (!identity) return;` guard shape as today's username check) and `broadcastPresence()` to read `attachment.identity?.username`.
- [ ] Delete `apps/worker/src/sql/users.ts` and its usage in the constructor and the admin-reset handler — that table only ever existed to detect "is this username taken," which D1's unique index on `user.username` now owns. Replace with a one-time `DROP TABLE IF EXISTS users;` in the constructor (idempotent, safe to leave permanently since DO constructors re-run after hibernation eviction).
- [ ] In `apps/worker/src/sql/messages.ts`, add a nullable `user_id TEXT` column via a guarded `ALTER TABLE messages ADD COLUMN user_id TEXT` (SQLite has no `ADD COLUMN IF NOT EXISTS`, so wrap the exec in a try/catch and ignore the "duplicate column" error on reruns). Update the insert/select statements accordingly. Existing rows just get `user_id = NULL` and keep rendering fine.

**Done when:** a fresh WS connection from a signed-in browser gets `hello` with real identity, `history`, and `presence` without sending anything first.

---

## Phase 4 — Wire protocol (≈15 min)

- [ ] In `packages/shared/src/messages.ts`, replace the message unions:
  - `ClientMessage` shrinks to just the `chat` variant — no more `claim`/`leave`.
  - `ServerMessage` drops `claim_ok`/`claim_err`, gains a `hello` variant carrying `identity: { userId, username } | null`.
  - `ChatMessage` gains `userId: string | null` (null for legacy pre-auth rows).
- [ ] Leave `packages/shared/src/username.ts` (`isValidUsername`) untouched — it's now consumed from two places: the Better Auth `username` plugin server-side, and inline validation on the sign-up form client-side.

**Done when:** both `apps/web` and `apps/worker` typecheck against the new shapes.

---

## Phase 5 — Frontend (≈1–1.5 hr)

- [ ] Add a new `apps/web/src/lib/auth-client.ts` using `createAuthClient` from `better-auth/react` plus the `usernameClient` plugin. No `baseURL` needed — same-origin app, matches the existing "derive from `window.location`, never hard-code a host" convention already used in `socket.ts`.
- [ ] Replace `apps/web/src/components/UsernamePicker.tsx` with a new `AuthPanel.tsx`: a sign-up/sign-in toggle built from the existing `Card`/`Input`/`Button` primitives in `apps/web/src/components/ui/`. Sign-up needs email, password, and username (validate the username client-side with `isValidUsername` for instant feedback); sign-in needs username + password. Surface Better Auth's error messages inline, same spot the old `claimError` rendered.
- [ ] Update `apps/web/src/App.tsx` to gate on `authClient.useSession()` instead of the store's `username` field, and drive the chat socket's `connect()`/`disconnect()` off session transitions rather than firing `connect()` unconditionally on mount. This matters because a WebSocket only reads cookies at handshake time — after a login or logout, the store needs to force a brand-new handshake, not reuse whatever socket state already existed.
- [ ] Update `apps/web/src/store/chat.ts`: remove `claim()`, `claimError`, `logout()`, and all `localStorage`/`STORAGE_KEY` usage (including the auto-reclaim-on-open block). Replace the `username: string | null` field with an `identity: { userId, username } | null` field populated from the new `hello` message. Logout becomes a pure auth concern — wire the logout button (`Header.tsx`) directly to `authClient.signOut()`; the session-driven effect in `App.tsx` takes care of disconnecting the socket as a side effect.
- [ ] Add `better-auth` to `apps/web/package.json` (only the client subset gets imported/tree-shaken: `better-auth/react`, `better-auth/client/plugins`).

**Done when:** signing up in the browser shows the chat UI, sending a message works, and refreshing the page keeps you signed in without touching `localStorage`.

---

## Phase 6 — Migration and rollout

This is a personal project with no real credentials behind the old usernames — treat this as a **clean break**, not a migration:

- [ ] Leave existing `messages` rows as-is; they'll just have `user_id = NULL` and still render fine.
- [ ] Don't build a "claim your legacy username" flow — there was never real ownership to honor.
- [ ] Deploy order matters here since Workers deploys are atomic (single cutover, no gradual rollout): apply the D1 migration with `--remote` → `wrangler secret put BETTER_AUTH_SECRET` on the real environment → `npm run deploy` (ships worker + frontend together).
- [ ] A stray browser tab still holding the old bundle will send `{"type":"claim",...}` frames against the new backend — the new `webSocketMessage` only handles `"chat"` and silently ignores anything else, so this degrades harmlessly rather than crashing.
- [ ] Note as an accepted, deferred gap (not an oversight): email verification and password reset aren't configured (`emailAndPassword: { enabled: true }` with no `sendVerificationEmail`). Fine for now given open self-serve signup on a personal project; revisit later if it matters.

---

## Phase 7 — Verification checklist

- [ ] `npm run dev`, sign up through `AuthPanel`, confirm the WS receives `hello` (correct identity), `history`, and `presence`.
- [ ] Send a chat message, confirm it broadcasts and `user_id` is populated for the new row.
- [ ] Refresh the page — session should persist via the Better Auth cookie, no re-login prompt.
- [ ] Log out via `Header.tsx` — confirm the socket disconnects and `AuthPanel` reappears.
- [ ] Try a duplicate username/email on sign-up — confirm Better Auth rejects it and the error surfaces in the UI.
- [ ] `npm -w @chat/web run build` and `npm -w @chat/web run lint` — catch any type/lint regressions from the protocol and store changes.
- [ ] Before calling it done: repeat the manual flow against the deployed URL after applying the `--remote` migration and setting the real secret.
