export const GENESIS = '0'.repeat(64);

/** The fields of an event that its hash covers, as stored: `data` is the JSON text itself. */
export interface HashedEvent {
	prevHash: string;
	id: number;
	at: string;
	actor: number;
	type: string;
	wordId?: number | null;
	suggestionId?: number | null;
	subject?: number | null;
	data: string;
	reason?: string | null;
}

const text = (value: string | number | null | undefined) =>
	value === null || value === undefined ? '' : String(value);

/** The exact text that is hashed: ten fields joined by newlines, absent ones empty. */
export const hashInput = (e: HashedEvent) =>
	[e.prevHash, e.id, e.at, e.actor, e.type, e.wordId, e.suggestionId, e.subject, e.data, e.reason]
		.map(text)
		.join('\n');

const encoder = new TextEncoder();

/** SHA-256 of `hashInput(e)` as UTF-8, in lowercase hex. */
export async function eventHash(e: HashedEvent): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', encoder.encode(hashInput(e)));
	let hex = '';
	for (const byte of new Uint8Array(digest)) hex += byte.toString(16).padStart(2, '0');
	return hex;
}
