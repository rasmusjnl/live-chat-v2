import type { ClientMessage, ServerMessage } from "@chat/shared";

export type ConnectionState = "idle" | "connecting" | "open" | "closed";

interface SocketOptions {
	onMessage: (msg: ServerMessage) => void;
	onStateChange: (state: ConnectionState) => void;
}

// Exponential backoff delays in milliseconds
const BACKOFF_DELAYS = [1000, 2000, 4000, 8000, 16000];

// Creates a WebSocket connection to the server with automatic reconnection logic
export const createSocket = (
	options: SocketOptions,
): {
	send: (msg: ClientMessage) => void;
	close: () => void;
} => {
	// Determine the appropriate WebSocket protocol based on the current page's protocol
	const protocol = location.protocol === "https:" ? "wss" : "ws";

	// Construct the WebSocket URL using the current host and a predefined path
	const url = `${protocol}://${location.host}/api/ws`;

	// Initialize variables to manage the WebSocket connection and reconnection logic
	let socket: WebSocket | null = null;
	let backoffIndex = 0;
	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	let intentionallyClosed = false;

	// Function to establish a WebSocket connection and set up event listeners
	const connect = () => {
		options.onStateChange("connecting");
		socket = new WebSocket(url);

		socket.addEventListener("open", () => {
			backoffIndex = 0; // Reset backoff on successful connection
			options.onStateChange("open");
		});

		socket.addEventListener("close", () => {
			options.onStateChange("closed");
			if (!intentionallyClosed) {
				scheduleReconnect();
			}
		});

		socket.addEventListener("message", (event) => {
			const msg: ServerMessage = JSON.parse(event.data);
			options.onMessage(msg);
		});
	};

	// Function to schedule a reconnection attempt with exponential backoff
	const scheduleReconnect = () => {
		const delay = BACKOFF_DELAYS[Math.min(backoffIndex, BACKOFF_DELAYS.length - 1)];
		backoffIndex++;
		reconnectTimer = setTimeout(connect, delay);
	};

	// Start the initial connection
	connect();

	return {
		send: (msg: ClientMessage) => {
			if (socket?.readyState !== WebSocket.OPEN) {
				return;
			}
			socket.send(JSON.stringify(msg));
		},
		close: () => {
			intentionallyClosed = true;
			if (reconnectTimer) {
				clearTimeout(reconnectTimer);
				reconnectTimer = null;
			}
			socket?.close();
		},
	};
};
