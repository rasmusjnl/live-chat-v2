import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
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
	const { connection, username, logout } = useChat();

	return (
		<header className="bg-gray-800 text-white p-4 flex items-center gap-2 shadow-md">
			<h1 className="text-2xl">Live Chat</h1>
			<span title={connectionText(connection)} className="cursor-default select-none">
				{connectionIcon(connection)}
			</span>
			{username && <span>Chatting as: {username}</span>}
			{username && (
				<div className="ml-auto">
					<Button variant="ghost" size="sm" onClick={logout}>
						Log out
					</Button>
				</div>
			)}
		</header>
	);
};

export default Header;
