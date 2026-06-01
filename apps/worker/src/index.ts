export { ChatRoom } from "./ChatRoom";

/**
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/durable-objects
 */

export default {
	/**
	 * Handle incoming requests to the Worker.
	 *
	 * @param request - The request submitted to the Worker from the client
	 * @param env - The interface to reference bindings declared in wrangler.jsonc
	 * @param ctx - The execution context of the Worker
	 * @returns The response to be sent back to the client
	 */
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		// Route WebSocket upgrade requests to the ChatRoom Durable Object
		if (url.pathname === "/api/ws") {
			const id = env.CHAT_ROOM.idFromName("global");
			const stub = env.CHAT_ROOM.get(id);
			return stub.fetch(request);
		}

		// A simple health check endpoint to verify that the Worker is running
		if (url.pathname === "/api/health") {
			return new Response("OK", { status: 200 });
		}

		// Admin reset endpoint to clear all chat data, protected by a secret token
		if (url.pathname === "/api/admin/reset") {
			if (request.method !== "POST") {
				return new Response("Method Not Allowed", { status: 405 });
			}

			const authHeader = request.headers.get("Authorization");
			if (!authHeader || authHeader !== `Bearer ${env.ADMIN_SECRET}`) {
				return new Response("Unauthorized", { status: 401 });
			}

			const id = env.CHAT_ROOM.idFromName("global");
			const stub = env.CHAT_ROOM.get(id);
			return stub.fetch(new Request("http://internal/admin/reset", { method: "POST" }));
		}

		if (url.pathname.startsWith("/api/")) {
			return new Response("Not found", { status: 404 });
		}

		// Fall through to serving static assets (the React app) for any other request
		return env.ASSETS.fetch(request);
	},
} satisfies ExportedHandler<Env>;
