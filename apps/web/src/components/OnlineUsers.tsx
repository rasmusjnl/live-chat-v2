import { useState } from "react";
import { useChat } from "@/store/chat";
import UserList from "./UserList";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { UsersIcon } from "lucide-react";

/**
 * Component to display online users.
 * On desktop, it's a sidebar; on mobile, it's a sheet that can be toggled with a button in the header.
 * The button also shows the count of active users when there are any.
 */
const OnlineUsers: React.FC = () => {
	const { activeUsers } = useChat();
	const [open, setOpen] = useState(false);

	return (
		<>
			{/* Desktop sidebar — hidden on mobile */}
			<aside className="hidden md:flex flex-col w-44 shrink-0 py-2 min-h-0">
				<UserList />
			</aside>

			{/* Mobile Sheet — trigger visible only below md */}
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetTrigger asChild>
					<Button
						variant="ghost"
						size="icon-sm"
						className="md:hidden relative self-start mt-4 shrink-0"
						onClick={() => setOpen((prev) => !prev)}
					>
						<UsersIcon />
						{activeUsers.length > 0 && (
							<span className="absolute -top-1 -right-1 text-[10px] leading-none bg-primary text-primary-foreground rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
								{activeUsers.length}
							</span>
						)}
						<span className="sr-only">Online users</span>
					</Button>
				</SheetTrigger>
				<SheetContent side="right" aria-describedby={undefined}>
					<SheetHeader>
						<SheetTitle>Online users</SheetTitle>
					</SheetHeader>
					<div className="flex flex-col flex-1 min-h-0">
						<UserList />
					</div>
					<SheetFooter>
						<SheetClose asChild>
							<Button variant="outline">Close</Button>
						</SheetClose>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</>
	);
};

export default OnlineUsers;
