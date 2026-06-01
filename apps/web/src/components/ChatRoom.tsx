import { useState } from "react";
import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import MessageList from "@/components/MessageList";

/**
 * Main chat room component where users can see messages and send new ones.
 */
const ChatRoom: React.FC = () => {
	const { messages, sendMessage, username, connection } = useChat();
	const [message, setMessage] = useState("");
	const isConnected = connection === "open";

	// Send the current message.
	// Bail out (without clearing the input) if there's nothing to send or the
	// socket is down — a dropped send would otherwise lose the typed text.
	const submit = () => {
		if (message.trim() === "" || !isConnected) return;
		sendMessage(message);
		setMessage("");
	};

	const handleSubmit = (e: React.SubmitEvent) => {
		e.preventDefault();
		submit();
	};

	// Enter sends; Shift+Enter inserts a newline.
	const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			submit();
		}
	};

	return (
		<div className="flex flex-col flex-1 min-h-0">
			<main className="flex-1 min-h-0 rounded-b-xl bg-card shadow-sm">
				<MessageList messages={messages} currentUsername={username} />
			</main>
			<form className="flex items-end py-4 gap-2" onSubmit={handleSubmit}>
				<Textarea
					rows={1}
					placeholder={isConnected ? `Chatting as: ${username}` : "Connecting…"}
					disabled={!isConnected}
					value={message}
					onKeyDown={handleKeyDown}
					onChange={(e) => setMessage(e.target.value)}
				/>
				<Button
					className="h-[100%]"
					type="submit"
					variant="outline"
					disabled={message.trim() === "" || !isConnected}
				>
					Send
				</Button>
			</form>
		</div>
	);
};

export default ChatRoom;
