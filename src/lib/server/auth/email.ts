export const EMAIL_MAX = 254;

const SHAPE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F]/;

/** An address as typed, lowercased and trimmed, or null when it cannot be one. */
export function normalizeEmail(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const email = raw.normalize('NFC').trim().toLowerCase();
	if (email.length > EMAIL_MAX || CONTROL.test(email) || !SHAPE.test(email)) return null;
	return email;
}

/**
 * The statements `pnpm run db:owner` runs: the address is taken from anyone
 * else first, since it is unique, then given to contributor 1. The address is
 * written into the SQL, so one with a quote or a backslash is refused.
 */
export function ownerEmailSql(raw: string): string[] {
	const email = normalizeEmail(raw);
	if (!email || /['"\\]/.test(email)) throw new Error('not an email address');
	return [
		`UPDATE users SET email = NULL WHERE email = '${email}' AND id != 1`,
		`UPDATE users SET email = '${email}' WHERE id = 1`
	];
}
