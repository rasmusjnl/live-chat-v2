import { useChat } from "@/store/chat";
import { cn } from "@/lib/utils";

interface UserListProps {
	className?: string;
}

const UserList: React.FC<UserListProps> = ({ className }) => {
	const { activeUsers, username } = useChat();
	const sortedUsers = [...activeUsers].sort((a, b) => {
		if (a === username) return -1;
		if (b === username) return 1;
		return 0;
	});

	return (
		<div className={cn("flex flex-col min-h-0", className)}>
			<p className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide shrink-0">
				Online ({activeUsers.length})
			</p>
			<ul className="overflow-y-auto flex-1">
				{sortedUsers.map((user) => (
					<li
						key={user}
						className={cn(
							"px-3 py-1.5 text-sm rounded-md truncate",
							user === username ? "font-medium text-foreground" : "text-muted-foreground",
						)}
					>
						{user === username ? `${user} (You)` : user}
					</li>
				))}
			</ul>
		</div>
	);
};

export default UserList;
