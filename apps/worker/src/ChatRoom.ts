import { DurableObject } from "cloudflare:workers";
import {
	CREATE_USERS_TABLE,
	SELECT_USER_BY_USERNAME,
	INSERT_USER,
	DELETE_ALL_USERS,
} from "./sql/users";
import {
	CREATE_MESSAGES_TABLE,
	CREATE_MESSAGES_INDEX,
	INSERT_MESSAGE,
	SELECT_LAST_50_MESSAGES,
	DELETE_ALL_MESSAGES,
} from "./sql/messages";
import {
	isValidUsername,
	type ChatMessage,
	type ServerMessage,
	type ClientMessage,
} from "@chat/shared";

// Helper function to send a ServerMessage to a WebSocket client
const send = (ws: WebSocket, message: ServerMessage) => {
	ws.send(JSON.stringify(message));
};

export class ChatRoom extends DurableObject {
	/**
	 * The constructor is invoked once upon creation of the Durable Object, i.e. the first call to
	 * 	`DurableObjectStub::get` for a given identifier (no-op constructors can be omitted)
	 *
	 * @param ctx - The interface for interacting with Durable Object state
	 * @param env - The interface to reference bindings declared in wrangler.jsonc
	 */
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);

		// Initialize the SQLite database with the necessary tables and indexes
		this.ctx.storage.sql.exec(CREATE_USERS_TABLE);
		this.ctx.storage.sql.exec(CREATE_MESSAGES_TABLE);
		this.ctx.storage.sql.exec(CREATE_MESSAGES_INDEX);
	}

	// Handle incoming HTTP requests to establish WebSocket connections
	fetch(request: Request): Response | Promise<Response> {
		const url = new URL(request.url);

		// Internal admin reset — called only by the Worker after verifying the secret
		if (request.method === "POST" && url.pathname === "/admin/reset") {
			// Notify and close all active WebSocket connections
			for (const ws of this.ctx.getWebSockets()) {
				send(ws, { type: "system", text: "The chat room is being reset by an administrator." });
				ws.close(1001, "Server reset");
			}

			// Clear all data
			this.ctx.storage.sql.exec(DELETE_ALL_MESSAGES);
			this.ctx.storage.sql.exec(DELETE_ALL_USERS);

			return new Response("OK", { status: 200 });
		}

		// If the request is not a WebSocket upgrade, return an error response
		if (request.headers.get("Upgrade") !== "websocket") {
			return new Response("Expected a WebSocket upgrade", { status: 426 });
		}

		// Accept the WebSocket connection and return the client side of the WebSocket pair
		const pair = new WebSocketPair();
		const [client, server] = Object.values(pair);
		this.ctx.acceptWebSocket(server);
		server.serializeAttachment({ username: null });
		return new Response(null, { status: 101, webSocket: client });
	}

	// Handle incoming WebSocket messages
	webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void | Promise<void> {
		let data: ClientMessage;
		try {
			// Parse the incoming message as JSON
			data = JSON.parse(message as string) as ClientMessage;
		} catch (error) {
			console.error("Failed to parse message:", error);
			return;
		}

		switch (data.type) {
			case "claim":
				// Validate the username
				if (!isValidUsername(data.username)) {
					send(ws, { type: "claim_err", reason: "invalid" });
					return;
				}

				// Check if the username is already claimed
				const existingUser = this.ctx.storage.sql
					.exec(SELECT_USER_BY_USERNAME, data.username)
					.toArray();
				if (existingUser.length === 0) {
					// Claim the username by inserting it into the database
					this.ctx.storage.sql.exec(INSERT_USER, data.username, Date.now());
				}

				// Store the claimed username in the WebSocket attachment for future reference
				ws.serializeAttachment({ username: data.username });

				// Send "claim_ok" or "claimed"
				send(ws, { type: "claim_ok", username: data.username });

				// Get the last 50 chat messages from the database and send them to the client
				const recentMessages = this.ctx.storage.sql
					.exec(SELECT_LAST_50_MESSAGES)
					.toArray()
					.map((row) => {
						// Map the database row to a ChatMessage object
						const { id, username, content, created_at } = row as {
							id: string;
							username: string;
							content: string;
							created_at: number;
						};
						return { id, username, content, createdAt: created_at } as ChatMessage;
					})
					.reverse(); // Reverse to send messages in chronological order

				// Send the recent messages to the client
				send(ws, { type: "history", messages: recentMessages });

				// Broadcast updated presence list to all clients (including the new one)
				this.broadcastPresence();
				break;
			case "leave":
				// Clear the username from the socket attachment and broadcast updated presence
				ws.serializeAttachment({ username: null });
				this.broadcastPresence();
				break;
			case "chat":
				const attachment = ws.deserializeAttachment() as { username: string | null };

				// If the user hasn't claimed a username yet, ignore chat messages
				if (!attachment.username) {
					return;
				}

				// Create a chat message object to be stored in the database
				const chatMessage: ChatMessage = {
					id: crypto.randomUUID(),
					username: attachment.username,
					content: data.content,
					createdAt: Date.now(),
				};

				// Store the chat message in the database
				this.ctx.storage.sql.exec(
					INSERT_MESSAGE,
					chatMessage.id,
					chatMessage.username,
					chatMessage.content,
					chatMessage.createdAt,
				);

				// Broadcast the chat message to all connected clients
				this.ctx.getWebSockets().forEach((socket) => {
					send(socket, { type: "chat", message: chatMessage });
				});

				break;
		}
	}

	// Broadcast the current list of online usernames to all connected clients.
	// Pass the closing socket to exclude it from both the list and recipients.
	private broadcastPresence(excludeWs?: WebSocket): void {
		const activeSockets = this.ctx.getWebSockets().filter((ws) => ws !== excludeWs);
		const users = activeSockets
			.map((ws) => (ws.deserializeAttachment() as { username: string | null }).username)
			.filter((u): u is string => u !== null);
		const msg: ServerMessage = { type: "presence", users };
		for (const ws of activeSockets) {
			send(ws, msg);
		}
	}

	// Handle WebSocket close events
	webSocketClose(
		ws: WebSocket,
		code: number,
		reason: string,
		wasClean: boolean,
	): void | Promise<void> {
		// Broadcast updated presence, excluding the socket that just closed
		this.broadcastPresence(ws);
	}

	// Handle WebSocket errors
	webSocketError(ws: WebSocket, error: unknown): void | Promise<void> {
		// Only log the error for now
		console.error("WebSocket error:", error);
	}
}
