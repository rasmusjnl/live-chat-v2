import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import UserList from "@/components/UserList";
import { UsersIcon } from "lucide-react";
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
	const { connection, username, logout, activeUsers } = useChat();

	return (
		<header className="bg-card text-card-foreground border-b border-border p-4 flex items-center gap-4 shadow-sm z-9999">
			<h1 className="text-2xl">Live Chat</h1>
			<span
				title={connectionText(connection)}
				className={`size-3.5 rounded-full shrink-0 ${connectionDotClass(connection)}`}
			/>
			{username && (
				<div className="ml-auto flex items-center gap-2">
					<Sheet>
						<SheetTrigger asChild>
							<Button variant="ghost" size="icon-sm" className="md:hidden relative">
								<UsersIcon />
								{activeUsers.length > 0 && (
									<span className="absolute -top-1 -right-1 text-[10px] leading-none bg-primary text-primary-foreground rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
										{activeUsers.length}
									</span>
								)}
								<span className="sr-only">Online users</span>
							</Button>
						</SheetTrigger>
						<SheetContent side="right">
							<SheetHeader>
								<SheetTitle>Online users</SheetTitle>
							</SheetHeader>
							<UserList className="flex-1 min-h-0" />
							<SheetFooter>
								<SheetClose asChild>
									<Button variant="outline">Close</Button>
								</SheetClose>
							</SheetFooter>
						</SheetContent>
					</Sheet>
					<Button variant="ghost" size="sm" onClick={logout}>
						Log out
					</Button>
				</div>
			)}
		</header>
	);
};

export default Header;
