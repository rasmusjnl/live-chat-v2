import { useEffect, useRef } from "react";
import clsx from "clsx";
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
						className={clsx("group flex items-end gap-2 px-4", {
							"mt-4": isFirstInGroup,
							"mt-0.5": !isFirstInGroup,
							"mb-4": i === messages.length - 1,
							"justify-end": isOwn,
							"justify-start": !isOwn,
						})}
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
