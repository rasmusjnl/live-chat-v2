import { useState } from "react";
import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import MessageList from "@/components/MessageList";

/**
 * Main chat room component where users can see messages and send new ones.
 */
const ChatRoom: React.FC = () => {
	const { messages, sendMessage } = useChat();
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
		<div className="p-4">
			<main className="flex-1">
				<MessageList messages={messages} />
			</main>
			<form className="flex my-4" onSubmit={handleSubmit}>
				<Input placeholder="Say something!" onChange={(e) => setMessage(e.target.value)} />
				<Button type="submit" variant="outline" className="ml-2" disabled={message.trim() === ""}>
					Send
				</Button>
			</form>
		</div>
	);
};

export default ChatRoom;
