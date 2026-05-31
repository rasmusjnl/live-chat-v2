import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
import type { ConnectionState } from "@/lib/socket";

// Map connection states to a status-dot color
const connectionDotClass = (connectionState: ConnectionState) => {
	switch (connectionState) {
		case "idle":
			return "bg-gray-400";
		case "connecting":
			return "bg-amber-400";
		case "open":
			return "bg-green-500";
		case "closed":
			return "bg-red-500";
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
		<header className="bg-card text-card-foreground border-b border-border p-4 flex items-center gap-4 shadow-sm z-9999">
			<h1 className="text-2xl">Live Chat</h1>
			<span
				title={connectionText(connection)}
				className={`size-3.5 rounded-full shrink-0 ${connectionDotClass(connection)}`}
			/>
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
