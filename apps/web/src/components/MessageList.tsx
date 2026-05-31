import { useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { ChatMessage } from "@chat/shared";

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
							<AvatarFallback className="text-xs">{msg.username[0]?.toUpperCase()}</AvatarFallback>
						</Avatar>
						<p className="text-sm font-medium">{msg.username}</p>
						<p className="ml-auto text-xs text-gray-400">
							{new Date(msg.createdAt).toLocaleTimeString([], {
								hour: "2-digit",
								minute: "2-digit",
							})}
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
