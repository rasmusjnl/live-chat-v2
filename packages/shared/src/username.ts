// Username rule shared by client and server: 2–20 chars, letters/digits/_/- only.
export const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{2,20}$/;

export const isValidUsername = (name: string): boolean => USERNAME_PATTERN.test(name);
