export const CREATE_MESSAGES_TABLE = `
	CREATE TABLE IF NOT EXISTS messages (
		id TEXT PRIMARY KEY,
		username TEXT NOT NULL,
		content TEXT NOT NULL,
		created_at INTEGER NOT NULL
	);
`;

export const CREATE_MESSAGES_INDEX = `
	CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
`;

export const INSERT_MESSAGE = `
	INSERT INTO messages (id, username, content, created_at) VALUES (?, ?, ?, ?);
`;

export const SELECT_LAST_50_MESSAGES = `
	SELECT id, username, content, created_at FROM messages ORDER BY created_at DESC LIMIT 50;
`;

export const DELETE_ALL_MESSAGES = `
	DELETE FROM messages;
`;
