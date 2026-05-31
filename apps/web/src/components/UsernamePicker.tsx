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
		<div className="flex flex-1 items-center justify-center">
			<Card className="w-sm shadow-lg ring-0">
				<CardHeader>
					<CardTitle>Join Live Chat!</CardTitle>
					<CardDescription>Enter a username to start chatting with others.</CardDescription>
				</CardHeader>
				<CardContent>
					<form id="username-form" onSubmit={handleSubmit}>
						<Input placeholder="Enter a username" onChange={(e) => setUsername(e.target.value)} />
					</form>
					{claimError && <p className="text-red-500">{claimError}</p>}
				</CardContent>
				<CardFooter>
					<Button
						className="w-full"
						variant="outline"
						type="submit"
						form="username-form"
						disabled={connection !== "open" || username.trim() === ""}
					>
						Join
					</Button>
				</CardFooter>
			</Card>
		</div>
	);
};

export default UsernamePicker;
