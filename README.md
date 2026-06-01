# Live Chat

A real-time chat app, hosted entirely on Cloudflare. A **single Worker** serves both the `/api/*` routes and the built React frontend (via Workers Assets) — same origin, no CORS, one deploy. All state lives in **one SQLite-backed Durable Object** that uses the [WebSocket Hibernation API](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), so idle connections cost nothing while the room stays consistent under a single writer.

## Live demo

🔗 **[https://live-chat.lempinen-rasmus.workers.dev/](https://live-chat.lempinen-rasmus.workers.dev/)**

## Quick start

Requires Node 18+ and npm. From the repo root:

```
npm install
npm run dev
```

This boots both apps concurrently:

- **Vite** (frontend) on http://localhost:5173
- **Wrangler** (Worker + Durable Object) on http://localhost:8787

In dev, Vite proxies `/api` → `http://localhost:8787` (with WebSocket upgrade), so the frontend talks to the Worker without CORS. Open two tabs at `:5173`, pick two usernames, and chat.

## Deploy

One command from the repo root builds the frontend and ships the Worker + DO:

```
npm run deploy
```

(Equivalent to `npm -w apps/web run build && npm -w apps/worker run deploy`.) The built `apps/web/dist/` is served by the Worker as static assets with SPA fallback.

## Resetting the database

The `POST /api/admin/reset` endpoint clears all messages and users, and disconnects every active client. It requires a `Bearer` token matching the `ADMIN_SECRET` environment variable.

Two PowerShell scripts at the repo root handle this for you.

### Locally

Reads `ADMIN_SECRET` automatically from `apps/worker/.dev.vars`. Requires the dev server to be running (`npm run dev`):

```powershell
.\reset-local-db.ps1
```

### Production

Prompts securely for `ADMIN_SECRET` (set once via `wrangler secret put ADMIN_SECRET`):

```powershell
.\reset-deployed-db.ps1
```

A `200 OK` response means the data was cleared. Connected clients will receive a system message and be disconnected.

## Repo layout

npm workspaces — `apps/*` and `packages/*`:

```
apps/worker       Cloudflare Worker + ChatRoom Durable Object (SQLite + WS hibernation)
apps/web          Vite + React + TypeScript frontend (Zustand, Tailwind, Radix)
packages/shared   @chat/shared wire-protocol types (source-only, no build step)
docs/plan.md      phase-by-phase implementation plan
```

## How it works

See **[ARCHITECTURE.md](ARCHITECTURE.md)** for the request/connection walkthrough, the wire protocol, why Durable Objects, and known trade-offs.
