import { useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import MessageTimestamp from "@/components/MessageTimestamp";
import Message from "@/components/Message";
import type { ChatMessage } from "@chat/shared";

interface Props {
	messages: ChatMessage[];
	currentUsername: string | null;
}

const MessageList: React.FC<Props> = ({ messages, currentUsername }) => {
	const bottomRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		bottomRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);

	return (
		<ScrollArea className="h-full">
			{messages.map((msg, i) => {
				const isOwn = msg.username === currentUsername;
				const isFirstInGroup = i === 0 || messages[i - 1].username !== msg.username;
				const isLastInGroup =
					i === messages.length - 1 || messages[i + 1].username !== msg.username;

				return (
					<div
						key={msg.id}
						className={`group flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"} ${isFirstInGroup ? "mt-3" : "mt-0.5"} px-4`}
					>
						{isOwn && <MessageTimestamp createdAt={msg.createdAt} isLastInGroup={isLastInGroup} />}
						<Message msg={msg} isOwn={isOwn} isFirstInGroup={isFirstInGroup} />
						{!isOwn && <MessageTimestamp createdAt={msg.createdAt} isLastInGroup={isLastInGroup} />}
					</div>
				);
			})}
			<div ref={bottomRef} />
		</ScrollArea>
	);
};

export default MessageList;
