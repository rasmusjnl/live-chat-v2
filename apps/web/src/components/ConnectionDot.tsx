import type { ConnectionState } from "@/lib/socket";

// Map connection states to a status-dot color
const connectionDotClass = (connectionState: ConnectionState) => {
	switch (connectionState) {
		case "idle":
			return "bg-gray-400";
		case "connecting":
			return "bg-amber-400";
		case "open":
			return "bg-green-500";
		case "closed":
			return "bg-red-500";
	}
};

// Translate connection states to user-friendly text
const connectionText = (connectionState: ConnectionState) => {
	switch (connectionState) {
		case "idle":
			return "Idle";
		case "connecting":
			return "Connecting...";
		case "open":
			return "Connected";
		case "closed":
			return "Disconnected";
	}
};

// Map size prop to Tailwind classes
const sizeClass = {
	small: "size-2.5",
	default: "size-3.5",
};

/**
 * Component to display a colored dot representing the current WebSocket connection state.
 */
const ConnectionDot: React.FC<{
	connection: ConnectionState;
	animate?: boolean;
	size?: "small" | "default";
}> = ({ connection, animate = false, size = "default" }) => {
	const dotSize = sizeClass[size];
	return (
		<span title={connectionText(connection)} className={`relative flex ${dotSize} shrink-0`}>
			{animate && (
				<span
					className={`animate-ping [animation-duration:2.5s] absolute inline-flex size-full rounded-full opacity-75 ${connectionDotClass(connection)}`}
				/>
			)}
			<span
				className={`relative inline-flex ${dotSize} rounded-full ${connectionDotClass(connection)}`}
			/>
		</span>
	);
};

export default ConnectionDot;
