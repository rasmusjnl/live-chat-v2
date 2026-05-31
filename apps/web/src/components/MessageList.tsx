import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ChatMessage } from "@chat/shared";

interface Props {
	messages: ChatMessage[];
}

const MessageList: React.FC<Props> = ({ messages }) => {
	return (
		<ScrollArea className="flex-1">
			{messages.map((msg, index) => (
				<div key={index} className="hover:bg-gray-100 py-2 px-4 rounded-lg">
					<div className="flex items-center gap-2">
						<Avatar>
							<AvatarImage
								src="https://github.com/shadcn.png"
								alt="@shadcn"
								className="grayscale"
							/>
						</Avatar>
						<p key={index} className="text-gray-500">
							{msg.username}
						</p>
						<p className="ml-auto">
							{new Date(msg.createdAt).toLocaleTimeString([], {
								hour: "2-digit",
								minute: "2-digit",
							})}
						</p>
					</div>
					<div className="flex items-center gap-2">
						<Avatar>
							<AvatarFallback />
						</Avatar>
						<p>{msg.content}</p>
					</div>
				</div>
			))}
		</ScrollArea>
	);
};

export default MessageList;
