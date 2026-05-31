import { useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { relativeTime, exactTime } from "@/lib/time";
import type { ChatMessage } from "@chat/shared";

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

interface Props {
	messages: ChatMessage[];
}

const MessageList: React.FC<Props> = ({ messages }) => {
	const bottomRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		bottomRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);

	return (
		<ScrollArea className="h-full">
			{messages.map((msg) => (
				<div key={msg.id} className="hover:bg-gray-100 py-2 px-4 rounded-lg">
					<div className="flex items-center gap-2">
						<Avatar className="size-6">
							<AvatarFallback className={`text-xs ${avatarColor(msg.username)}`}>
								{msg.username[0]?.toUpperCase()}
							</AvatarFallback>
						</Avatar>
						<p className="text-sm font-medium">{msg.username}</p>
						<p
							className="ml-auto text-xs text-gray-400 cursor-default"
							title={exactTime(msg.createdAt)}
						>
							{relativeTime(msg.createdAt)}
						</p>
					</div>
					<p className="pl-8">{msg.content}</p>
				</div>
			))}
			<div ref={bottomRef} />
		</ScrollArea>
	);
};

export default MessageList;
