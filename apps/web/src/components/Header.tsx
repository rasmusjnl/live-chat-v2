import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
import ConnectionDot from "@/components/ConnectionDot";

const Header: React.FC = () => {
	const { connection, username, logout } = useChat();

	return (
		<header className="bg-card text-card-foreground border-b border-border p-4 flex items-center gap-4 shadow-sm z-9999">
			<h1 className="text-2xl">Live Chat</h1>
			<ConnectionDot connection={connection} animate={true} />
			{username && (
				<Button variant="ghost" size="sm" className="ml-auto" onClick={logout}>
					Log out
				</Button>
			)}
		</header>
	);
};

export default Header;
