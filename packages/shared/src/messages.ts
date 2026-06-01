export interface ChatMessage {
	id: string; // uuid
	username: string;
	content: string;
	createdAt: number; // unix ms
}

// Client → Server
export type ClientMessage =
	| { type: "claim"; username: string }
	| { type: "chat"; content: string }
	| { type: "leave" };

// Server → Client
export type ServerMessage =
	| { type: "claim_ok"; username: string }
	| { type: "claim_err"; reason: "taken" | "invalid" }
	| { type: "history"; messages: ChatMessage[] }
	| { type: "chat"; message: ChatMessage }
	| { type: "system"; text: string }
	| { type: "presence"; users: string[] };
