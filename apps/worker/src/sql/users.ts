export const CREATE_USERS_TABLE = `
	CREATE TABLE IF NOT EXISTS users (
		username TEXT PRIMARY KEY,
		created_at INTEGER NOT NULL
	);
`;

export const SELECT_USER_BY_USERNAME = `
	SELECT 1 FROM users WHERE username = ?;
`;

export const INSERT_USER = `
	INSERT INTO users (username, created_at) VALUES (?, ?);
`;

export const DELETE_ALL_USERS = `
	DELETE FROM users;
`;
