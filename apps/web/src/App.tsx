import { useEffect } from "react";
import { useChat } from "./store/chat";

function App() {
	const { username } = useChat();

	useEffect(() => {
		useChat.getState().connect();
		if (import.meta.env.DEV) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			(window as any).__chat = useChat;
		}
	}, []);

	return (
		<>
			<h1>Live Chat</h1>
			{username ? <p>Logged in as: {username}</p> : <p>Not logged in</p>}
		</>
	);
}

export default App;
