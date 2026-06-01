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

// Treat "within this many px of the bottom" as pinned to the bottom
const BOTTOM_THRESHOLD = 100;

const MessageList: React.FC<Props> = ({ messages, currentUsername }) => {
	const viewportRef = useRef<HTMLDivElement>(null);
	const bottomRef = useRef<HTMLDivElement>(null);
	// Whether the user is parked at the bottom. Starts true so the initial
	// history render scrolls down; flipped false once they scroll up.
	const isPinnedToBottomRef = useRef(true);

	// Track scroll position so we know whether to follow new messages.
	useEffect(() => {
		const viewport = viewportRef.current;
		if (!viewport) return;
		const onScroll = () => {
			const distance = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
			isPinnedToBottomRef.current = distance < BOTTOM_THRESHOLD;
		};
		viewport.addEventListener("scroll", onScroll, { passive: true });
		return () => viewport.removeEventListener("scroll", onScroll);
	}, []);

	useEffect(() => {
		const newest = messages[messages.length - 1];
		// Follow new messages only when the user is at the bottom, or when they
		// just sent the message themselves (people expect to jump to their own).
		const isOwnNewest = newest?.username === currentUsername;
		if (isPinnedToBottomRef.current || isOwnNewest) {
			bottomRef.current?.scrollIntoView({ behavior: "smooth" });
		}
	}, [messages, currentUsername]);

	return (
		<ScrollArea className="h-full" viewportRef={viewportRef}>
			<div className="flex flex-col min-h-full">
				<div className="flex-1" />
				<p className="text-center text-muted-foreground my-4">
					{messages.length === 0 ? "No messages yet" : "No older messages"}
				</p>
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
								"mt-1": !isFirstInGroup,
								"mb-4": i === messages.length - 1,
								"justify-end": isOwn,
								"justify-start": !isOwn,
							})}
						>
							{isOwn && (
								<MessageTimestamp createdAt={msg.createdAt} isLastInGroup={isLastInGroup} />
							)}
							<Message msg={msg} isOwn={isOwn} isFirstInGroup={isFirstInGroup} />
							{!isOwn && (
								<MessageTimestamp createdAt={msg.createdAt} isLastInGroup={isLastInGroup} />
							)}
						</div>
					);
				})}
				<div ref={bottomRef} />
			</div>
		</ScrollArea>
	);
};

export default MessageList;
