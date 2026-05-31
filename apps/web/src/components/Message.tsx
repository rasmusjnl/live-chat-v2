import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { ChatMessage } from "@chat/shared";

interface Props {
	msg: ChatMessage;
	isOwn: boolean;
	isFirstInGroup: boolean;
}

// A set of colors for user avatars, assigned based on a hash of the username
const AVATAR_COLORS = [
	"bg-red-200 text-red-800",
	"bg-orange-200 text-orange-800",
	"bg-amber-200 text-amber-800",
	"bg-emerald-200 text-emerald-800",
	"bg-teal-200 text-teal-800",
	"bg-cyan-200 text-cyan-800",
	"bg-blue-200 text-blue-800",
	"bg-violet-200 text-violet-800",
	"bg-fuchsia-200 text-fuchsia-800",
	"bg-rose-200 text-rose-800",
];

// Function to determine avatar color based on username
function avatarColor(username: string): string {
	let hash = 0;
	for (const ch of username) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
	return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

const Message: React.FC<Props> = ({ msg, isOwn, isFirstInGroup }) => {
	return (
		<div className={`max-w-[75%] min-w-0 ${isOwn ? "items-end" : "items-start"}`}>
			{isFirstInGroup && !isOwn && (
				<div className="flex items-center gap-2 mb-0.5">
					<Avatar className="size-5">
						<AvatarFallback className={`text-xs ${avatarColor(msg.username)}`}>
							{msg.username[0]?.toUpperCase()}
						</AvatarFallback>
					</Avatar>
					<p className="text-xs font-medium text-muted-foreground">{msg.username}</p>
				</div>
			)}
			<div
				className={`rounded-md px-3 py-1.5 shadow-sm ${
					isOwn
						? "bg-primary text-primary-foreground"
						: "bg-secondary text-secondary-foreground"
				}`}
			>
				<p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>
			</div>
		</div>
	);
};

export default Message;
