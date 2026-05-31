# Architecture

Real-time chat on Cloudflare: one Worker, one Durable Object. This document explains the runtime flow, the wire protocol, the design choices, and the trade-offs as the system is actually built today.

## At a glance

```
Browser (React + Zustand)
   │  HTTPS — load app                ┌──────────────────────────────┐
   │  WS    — wss://host/api/ws       │  Worker (apps/worker)         │
   ▼                                  │   • /api/ws   → ChatRoom DO   │
[ Cloudflare Worker ]  ───────────────│   • /api/health → 200         │
   │  static assets (SPA fallback)    │   • else      → env.ASSETS    │
   │  WS upgrade → DO "global"        └──────────────────────────────┘
   ▼
[ ChatRoom Durable Object — singleton "global" ]
   • WebSocket Hibernation (acceptWebSocket / webSocketMessage / webSocketClose)
   • co-located SQLite:  users(username, created_at)  +  messages(id, username, content, created_at)
```

The Worker entry ([apps/worker/src/index.ts](apps/worker/src/index.ts)) routes `GET /api/ws` to the single DO instance addressed by the literal name `"global"`, answers `/api/health`, 404s any other `/api/*`, and falls through to `env.ASSETS.fetch(request)` for everything else (the React app, with SPA fallback configured in [wrangler.jsonc](apps/worker/wrangler.jsonc#L16-L21)).

## Connection & message walkthrough

1. **Page load.** The Worker serves the built React bundle from Workers Assets. No API call yet.
2. **WS connect.** The frontend derives the URL from `window.location` (`wss://` in prod, `ws://` in dev) and opens `…/api/ws`. The Worker forwards the upgrade to the `"global"` DO, which calls `this.ctx.acceptWebSocket(server)` and stores `{ username: null }` via `serializeAttachment` so per-socket state survives hibernation ([ChatRoom.ts:29-41](apps/worker/src/ChatRoom.ts#L29-L41)).
3. **Claim.** Client sends `{ type: "claim", username }`. The DO validates against the shared rule, upserts the row in `users`, records the username on the socket attachment, and replies `{ type: "claim_ok", username }`, immediately followed by `{ type: "history", messages }` — the last 50 messages, fetched newest-first then reversed to chronological order ([ChatRoom.ts:55-88](apps/worker/src/ChatRoom.ts#L55-L88)).
4. **Chat.** Client sends `{ type: "chat", content }`. The DO requires a claimed username on the attachment, builds a `ChatMessage` (`crypto.randomUUID()` id + timestamp), inserts it into `messages`, then **broadcasts** `{ type: "chat", message }` to every socket via `this.ctx.getWebSockets().forEach(...)` ([ChatRoom.ts:89-113](apps/worker/src/ChatRoom.ts#L89-L113)).
5. **Receive.** Each client appends the message to its Zustand store, **deduping by `id`** — so the sender, which also receives its own broadcast, doesn't double-render.
6. **Reconnect / refresh.** The frontend persists the username to `localStorage` and re-issues `claim` on every (re)connect. Because the claim is idempotent (see trade-offs), the session restores transparently.

## Wire protocol

Defined once in `@chat/shared` and imported by both apps, so the contract can't drift ([packages/shared/src/messages.ts](packages/shared/src/messages.ts)):

```ts
interface ChatMessage {
	id: string; // uuid
	username: string;
	content: string;
	createdAt: number; // unix ms
}

// Client → Server
type ClientMessage = { type: "claim"; username: string } | { type: "chat"; content: string };

// Server → Client
type ServerMessage =
	| { type: "claim_ok"; username: string }
	| { type: "claim_err"; reason: "taken" | "invalid" }
	| { type: "history"; messages: ChatMessage[] }
	| { type: "chat"; message: ChatMessage }
	| { type: "system"; text: string };
```

Usernames share one rule across client and server ([packages/shared/src/username.ts](packages/shared/src/username.ts)): `/^[a-zA-Z0-9_-]{2,20}$/` — 2–20 chars, letters/digits/`_`/`-`. The frontend validates with `isValidUsername` for instant feedback; the DO re-validates as the authority.

## Why Durable Objects

- **Single-writer consistency.** All reads and writes for the room funnel through one object, so there are no cross-instance races — message ordering and username claims are naturally serialized.
- **Co-located SQLite.** The DO's storage lives next to the compute that uses it; `users` and `messages` queries are local, not network round-trips to a separate database.
- **Hibernation economics.** Using `state.acceptWebSocket()` (not the in-memory `server.accept()`) lets the runtime evict the DO from memory while sockets stay open. A room full of idle connections bills nothing; the DO wakes on the next message. This is the only WS pattern that makes the cost model work, which is why per-socket state goes through `serializeAttachment` rather than instance fields.

## Why one DO instance (`"global"`)

The whole app is a single room addressed by the literal name `"global"`, so there is exactly one DO. It's the simplest model that's still correct. It generalizes cleanly: route `GET /api/ws/:channelId` to `env.CHAT_ROOM.idFromName(channelId)` and each channel becomes its own isolated DO + SQLite, no code restructuring required. DMs are just a two-person channel.

## Known trade-offs (as built)

- **No auth → idempotent re-claim.** Re-claiming an existing username returns `claim_ok` rather than rejecting it ([ChatRoom.ts:62-73](apps/worker/src/ChatRoom.ts#L62-L73)). This is what makes `localStorage` session restore work without a login. The consequence: two live sockets can hold the same username, and `claim_err: "taken"` is **never emitted today** — it exists in the protocol as the hook for a future auth or active-session check.
- **`system` messages are dormant.** The variant is defined and the client handles it, but the server never sends one yet (reserved for join/leave/notice).
- **Usernames persist after disconnect.** `webSocketClose` is a deliberate no-op ([ChatRoom.ts:118-120](apps/worker/src/ChatRoom.ts#L118-L120)); a name stays in the `users` table forever. With real auth this becomes a proper account.
- **Single-region DO.** One instance means one home region; great for consistency, not for global write latency.
- **History capped at 50.** `claim` returns the most recent 50 messages and there's no pagination — straightforward to extend to a cursor over `messages.created_at`.

## What I'd do next

- **Real auth.** Replace the `claim` handshake with token verification (e.g. a signed JWT). The username/attachment plumbing stays; only the "is this person allowed to be this user" step changes — which also activates the existing `claim_err: "taken"` branch.
- **Channels.** Route `/api/ws/:channelId` to `idFromName(channelId)`. Each channel is an independent DO with its own SQLite, reusing the entire `ChatRoom` class unchanged.
- **Presence / online list.** The DO already knows every live socket via `getWebSockets()`. Track usernames in attachments and broadcast a presence `system` (or a dedicated `presence`) message on connect/close to drive an "online now" indicator.
