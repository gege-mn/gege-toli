export const GENESIS = '0'.repeat(64);

/** The columns of an `events` row that its hash covers. */
export interface HashedFields {
	prev_hash: string;
	id: number;
	at: string;
	actor: number;
	type: string;
	word_id?: number | null;
	suggestion_id?: number | null;
	subject?: number | null;
	/** The `data` column exactly as stored: `JSON.stringify` of the object. */
	data: string;
	reason?: string | null;
}

const part = (value: string | number | null | undefined) =>
	value === null || value === undefined ? '' : String(value);

export const hashInput = (e: HashedFields) =>
	[
		e.prev_hash,
		e.id,
		e.at,
		e.actor,
		e.type,
		e.word_id,
		e.suggestion_id,
		e.subject,
		e.data,
		e.reason
	]
		.map(part)
		.join('\n');

export const toHex = (bytes: ArrayBuffer | Uint8Array) =>
	Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), (b) =>
		b.toString(16).padStart(2, '0')
	).join('');

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
	const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
	return toHex(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>));
}

/** The event's `hash`: SHA-256, lowercase hex, of its fields joined by newlines. */
export const eventHash = (e: HashedFields) => sha256Hex(hashInput(e));
