import { useChat } from "@/store/chat";
import type { ConnectionState } from "@/lib/socket";

// Map connection states to corresponding icons
const connectionIcon = (connectionState: ConnectionState) => {
	switch (connectionState) {
		case "idle":
			return "⚪";
		case "connecting":
			return "🟡";
		case "open":
			return "🟢";
		case "closed":
			return "🔴";
	}
};

// Translate connection states to user-friendly text
const connectionText = (connectionState: ConnectionState) => {
	switch (connectionState) {
		case "idle":
			return "Idle";
		case "connecting":
			return "Connecting...";
		case "open":
			return "Connected";
		case "closed":
			return "Disconnected";
	}
};

const Header: React.FC = () => {
	const { connection, username } = useChat();

	return (
		<header className="bg-gray-800 text-white p-4 flex items-center gap-2 shadow-md">
			<h1 className="text-2xl">Live Chat</h1>
			<span title={connectionText(connection)} className="cursor-default select-none">
				{connectionIcon(connection)}
			</span>
			{username && <h2 className="ml-auto">Chatting as: {username}</h2>}
		</header>
	);
};

export default Header;
