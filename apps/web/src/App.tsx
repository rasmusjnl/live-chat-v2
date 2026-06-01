import { useEffect } from "react";
import { useChat } from "@/store/chat";
import UsernamePicker from "@/components/UsernamePicker";
import ChatRoom from "@/components/ChatRoom";
import Header from "@/components/Header";
import OnlineUsers from "@/components/OnlineUsers";

const App: React.FC = () => {
	const { username } = useChat();

	useEffect(() => {
		useChat.getState().connect();
		if (import.meta.env.DEV) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			(window as any).__chat = useChat;
		}
	}, []);

	return (
		<div className="h-screen flex flex-col">
			<Header />
			<div className="flex max-w-4xl mx-auto w-full flex-1 min-h-0 px-4 gap-4">
				{username ? (
					<>
						<ChatRoom />
						<OnlineUsers />
					</>
				) : (
					<UsernamePicker />
				)}
			</div>
		</div>
	);
};

export default App;
