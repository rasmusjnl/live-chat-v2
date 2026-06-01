import { useChat } from "@/store/chat";
import { cn } from "@/lib/utils";
import ConnectionDot from "@/components/ConnectionDot";

/**
 * Component to display the list of online users. The current user is highlighted and shown at the top of the list.
 */
const UserList: React.FC = () => {
	const { activeUsers, username } = useChat();
	const sortedUsers = [...activeUsers].sort((a, b) => {
		if (a === username) return -1;
		if (b === username) return 1;
		return 0;
	});

	return (
		<>
			<div className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide shrink-0">
				<ConnectionDot connection={useChat().connection} size="small" />
				<p>Online ({activeUsers.length})</p>
			</div>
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
		</>
	);
};

export default UserList;
