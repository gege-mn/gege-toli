// A stand-in: the accounts work replaces it with the deletion of expired sessions, sign-in
// tokens, passkey challenges and rate-limit windows. The nightly cron calls it before the export.
export async function cleanup(env: Env): Promise<void> {
	void env;
	await Promise.resolve();
}
