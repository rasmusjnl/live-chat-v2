import { useState } from "react";
import { useChat } from "@/store/chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";

/**
 * Component for picking a username before joining the chat.
 */
const UsernamePicker: React.FC = () => {
	const { connection, claim, claimError } = useChat();
	const [username, setUsername] = useState("");

	// Handler for form submission to claim the username
	const handleSubmit = (e: React.SubmitEvent) => {
		e.preventDefault();
		claim(username);
	};

	return (
		<Card className="w-sm mx-auto">
			<CardHeader>
				<CardTitle>Join Live Chat!</CardTitle>
				<CardDescription>Enter a username to start chatting with others.</CardDescription>
			</CardHeader>
			<form onSubmit={handleSubmit}>
				<CardContent>
					<Input placeholder="Enter your username" onChange={(e) => setUsername(e.target.value)} />
					{claimError && <p className="text-red-500">{claimError}</p>}
				</CardContent>
				<CardFooter>
					<Button
						className="w-full"
						variant="outline"
						type="submit"
						disabled={connection !== "open" || username.trim() === ""}
					>
						Join
					</Button>
				</CardFooter>
			</form>
		</Card>
	);
};

export default UsernamePicker;
