/**
 * Returns a human-readable relative time string (e.g. "5 minutes ago").
 */
export function relativeTime(date: Date | number): string {
	const now = Date.now();
	const ts = typeof date === "number" ? date : date.getTime();
	const seconds = Math.floor((now - ts) / 1000);

	if (seconds < 5) return "just now";
	if (seconds < 60) return `${seconds}s ago`;

	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;

	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;

	const days = Math.floor(hours / 24);
	if (days < 7) return `${days}d ago`;

	return new Date(ts).toLocaleDateString();
}

/**
 * Returns a formatted exact timestamp string suitable for a tooltip.
 */
export function exactTime(date: Date | number): string {
	const d = typeof date === "number" ? new Date(date) : date;
	return d.toLocaleString([], {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	});
}
