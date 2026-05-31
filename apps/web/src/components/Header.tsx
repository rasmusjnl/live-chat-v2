import { useChat } from "@/store/chat";
import type { ConnectionState } from "@/lib/socket";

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

const Header: React.FC = () => {
	const { connection, username } = useChat();

	return (
		<header className="bg-gray-800 text-white p-4 flex items-center gap-2 shadow-md">
			<h1 className="text-2xl">Live Chat</h1>
			<span title={connection.toUpperCase()} className="cursor-default select-none">
				{connectionIcon(connection)}
			</span>
			{username && <h2 className="ml-auto">Chatting as: {username}</h2>}
		</header>
	);
};

export default Header;
