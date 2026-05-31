import { useState } from "react";
import { useChat } from "@/store/chat";
import { isValidUsername } from "@chat/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";

/**
 * Component for picking a username before joining the chat.
 */
const UsernamePicker: React.FC = () => {
	const { connection, claim, claimError } = useChat();
	const [username, setUsername] = useState("");

	const trimmed = username.trim();
	const valid = isValidUsername(trimmed);
	// Only nag once they've typed something that isn't yet valid.
	const showHint = trimmed !== "" && !valid;

	// Handler for form submission to claim the username
	const handleSubmit = (e: React.SubmitEvent) => {
		e.preventDefault();
		if (!valid) return;
		claim(trimmed);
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
						<Input
							placeholder="Enter a username"
							value={username}
							aria-invalid={showHint}
							onChange={(e) => setUsername(e.target.value)}
						/>
					</form>
					{showHint && (
						<p className="mt-1.5 text-sm text-muted-foreground">
							2–20 characters; letters, numbers, _ or - only.
						</p>
					)}
					{claimError && <p className="mt-1.5 text-sm text-red-500">{claimError}</p>}
				</CardContent>
				<CardFooter>
					<Button
						className="w-full"
						variant="outline"
						type="submit"
						form="username-form"
						disabled={connection !== "open" || !valid}
					>
						Join
					</Button>
				</CardFooter>
			</Card>
		</div>
	);
};

export default UsernamePicker;
