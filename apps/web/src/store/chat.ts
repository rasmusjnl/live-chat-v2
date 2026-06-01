import { create } from "zustand";
import { type ConnectionState, createSocket } from "../lib/socket";
import type { ChatMessage, ServerMessage } from "@chat/shared";

interface ChatState {
	connection: ConnectionState;
	username: string | null;
	messages: ChatMessage[];
	claimError: string | null;
	activeUsers: string[];
}

interface ChatActions {
	connect: () => void;
	disconnect: () => void;
	claim: (username: string) => void;
	sendMessage: (content: string) => void;
	logout: () => void;
}

const STORAGE_KEY = "chat_username";

export const useChat = create<ChatState & ChatActions>((set, get) => {
	let socket: ReturnType<typeof createSocket> | null = null;

	// Handler for incoming messages from the server
	const handleServerMessage = (msg: ServerMessage) => {
		switch (msg.type) {
			case "claim_ok":
				set({ username: msg.username, claimError: null });
				localStorage.setItem(STORAGE_KEY, msg.username);
				break;
			case "claim_err": {
				const reason =
					msg.reason === "invalid"
						? "Username must be 2-20 characters and can only contain letters, numbers, underscores, or hyphens."
						: "Username is already taken.";
				set({ username: null, claimError: reason });
				localStorage.removeItem(STORAGE_KEY);
				break;
			}
			case "history":
				set({ messages: msg.messages });
				break;
			case "chat":
				set((state) => {
					if (state.messages.some((m) => m.id === msg.message.id)) {
						// Message already exists, skip adding
						return state;
					}
					return { messages: [...state.messages, msg.message] };
				});
				break;
			case "presence":
				set({ activeUsers: msg.users });
				break;
			case "system":
				// Handle system messages later if needed
				break;
		}
	};

	// Handler for WebSocket connection state changes
	const handleStateChange = (state: ConnectionState) => {
		set({ connection: state });
		if (state === "open") {
			// Try to reclaim the username from localStorage if available
			const storedUsername = localStorage.getItem(STORAGE_KEY);
			if (storedUsername) {
				socket?.send({ type: "claim", username: storedUsername });
			}
		}
	};

	return {
		connection: "idle",
		username: null,
		messages: [],
		claimError: null,
		activeUsers: [],
		connect: () => {
			if (socket) {
				// Already connected
				return;
			}
			socket = createSocket({
				onMessage: handleServerMessage,
				onStateChange: handleStateChange,
			});
		},
		disconnect: () => {
			socket?.close();
			socket = null;
			set({ connection: "idle" });
		},
		claim(username) {
			socket?.send({ type: "claim", username });
			set({ claimError: null });
		},
		sendMessage(content) {
			if (!get().username) {
				console.warn("Cannot send message: username not claimed");
				return;
			}
			socket?.send({ type: "chat", content });
		},
		logout() {
			localStorage.removeItem(STORAGE_KEY);
			socket?.send({ type: "leave" });
			set({ username: null, messages: [], claimError: null, activeUsers: [] });
		},
	};
});
