# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Real-time chat app, fully hosted on Cloudflare. A single Worker serves both the `/api/*` routes and the built React frontend via Workers Assets — same origin, no CORS, one deploy. State lives in a single SQLite-backed Durable Object using the **WebSocket Hibernation API**. See [docs/plan.md](docs/plan.md) for the full phase-by-phase implementation plan; treat it as the source of truth for design decisions.

> **Current state**: monorepo skeleton only. Backend is still the unmodified `durable-object-starter` (class `MyDurableObject`, binding `MY_DURABLE_OBJECT`, no `/api/ws` route, no SQLite schema). Frontend is the default Vite + React starter. `packages/shared/src/index.ts` is empty. Anything described below as "the chat protocol" or "the `ChatRoom` DO" still needs to be built per the plan.

## Layout

NPM workspaces — `apps/*` and `packages/*`.

- `apps/worker` — Cloudflare Worker + Durable Object backend. `wrangler.jsonc` (not `.toml`).
- `apps/web` — Vite + React + TypeScript frontend. Tailwind/Shadcn/Zustand not yet installed.
- `packages/shared` — wire-protocol types shared by both apps. **Source-only, no build step** — `package.json` points `main`/`types` straight at `src/index.ts`. Import as `@chat/shared`.

## Commands

Run from the **repo root** unless noted.

| Command                              | What it does                                                                                  |
| ------------------------------------ | --------------------------------------------------------------------------------------------- |
| `npm install`                        | Install all workspaces                                                                        |
| `npm run dev`                        | Concurrently runs Vite (`:5173`) and Wrangler (`:8787`)                                       |
| `npm run dev:web`                    | Vite only                                                                                     |
| `npm run dev:worker`                 | Wrangler only                                                                                 |
| `npm -w @chat/web run build`         | `tsc -b && vite build` → `apps/web/dist/`                                                     |
| `npm -w @chat/web run lint`          | ESLint the frontend                                                                           |
| `npm -w @chat/worker run deploy`     | `wrangler deploy`                                                                             |
| `npm -w @chat/worker run cf-typegen` | Regenerate `worker-configuration.d.ts` — **run after any binding change in `wrangler.jsonc`** |

In dev, Vite proxies `/api` → `http://localhost:8787` (see [apps/web/vite.config.ts](apps/web/vite.config.ts)), so the frontend can hit the Worker without CORS.

## Architecture

**Single Worker, single DO**. The Worker entry routes `/api/*` to the DO and falls through to `env.ASSETS.fetch(req)` for everything else, with SPA fallback to `index.html`. One singleton DO instance (addressed by the literal name `"global"`) owns the entire chat room — its colocated SQLite holds both `users` (claimed usernames) and `messages`.

**WebSocket Hibernation, not the in-memory API.** Use `state.acceptWebSocket(server)` and implement `webSocketMessage` / `webSocketClose` on the DO class. Per-socket state goes through `ws.serializeAttachment(...)` so it survives hibernation. Broadcast iterates `state.getWebSockets()`. This is the _only_ WS pattern that makes the cost model work — `server.accept()` keeps the DO billed while idle.

**Wire protocol lives in `@chat/shared`.** Discriminated unions for `ClientMessage` and `ServerMessage` (see plan §Phase 1). Both apps depend on this and must stay in sync — when you change a message variant, both ends update in the same commit.

**Frontend state.** Zustand store owns the WebSocket; the socket wrapper is not a global singleton. WS URL is derived from `window.location` (`wss://` in prod, `ws://` in dev) — never hard-code a host.

**SQLite migrations.** The DO must be declared under `[[migrations]] new_sqlite_classes` in `wrangler.jsonc` — _not_ the default KV-backed storage. The starter already does this for `MyDurableObject`; when you rename to `ChatRoom`, the migration's class list must be renamed too, and `wrangler types` regenerated.

## Working with Cloudflare Workers

[apps/worker/AGENTS.md](apps/worker/AGENTS.md) is authoritative for this app's backend: **retrieve current Workers / Durable Objects docs before any non-trivial change** — your training data on Workers APIs and limits is likely stale. Docs root: https://developers.cloudflare.com/workers/ . Durable Object rules: https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/ .

## Conventions

- TypeScript everywhere.
- Don't add a build step to `packages/shared`. Other workspaces import its `.ts` source directly.

### Formatting

- **Indentation:** tabs, tab width 2.
- **Semicolons:** required.
- **Quotes:** double quotes (`"`) for strings.

Enforced by Prettier (`.prettierrc.json` at repo root). VS Code applies it on save via `.vscode/settings.json` — install the recommended **Prettier - Code formatter** extension (`esbenp.prettier-vscode`) when VS Code prompts. Manual: `npm run format` (write) or `npm run format:check` (verify).
