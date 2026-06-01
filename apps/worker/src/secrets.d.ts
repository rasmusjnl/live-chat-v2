// Secrets set via `wrangler secret put` are not declared in wrangler.jsonc (to avoid
// deploying a plaintext placeholder that overrides the encrypted value). Declare them
// here so TypeScript knows they exist on the Env interface.
interface Env {
	ADMIN_SECRET: string;
}
