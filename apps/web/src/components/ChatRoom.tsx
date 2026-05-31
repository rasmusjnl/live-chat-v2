import { useState } from "react";
import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MessageList from "@/components/MessageList";

/**
 * Main chat room component where users can see messages and send new ones.
 */
const ChatRoom: React.FC = () => {
	const { messages, sendMessage, username } = useChat();
	const [message, setMessage] = useState("");

	// Submit handler for sending a new chat message
	const handleSubmit = (e: React.SubmitEvent) => {
		e.preventDefault();
		if (message.trim() === "") return;
		sendMessage(message);
		setMessage("");
		e.target.reset();
	};

	return (
		<div className="flex flex-col flex-1 min-h-0">
			<main className="flex-1 min-h-0 rounded-b-xl bg-card shadow-sm">
				<MessageList messages={messages} currentUsername={username} />
			</main>
			<form className="flex py-4 gap-2" onSubmit={handleSubmit}>
				<Input placeholder="Say something!" onChange={(e) => setMessage(e.target.value)} />
				<Button type="submit" variant="outline" disabled={message.trim() === ""}>
					Send
				</Button>
			</form>
		</div>
	);
};

export default ChatRoom;
