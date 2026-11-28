// The rollback's window is typed and shown in Ulaanbaatar's time, the time an
// editor lives by, and kept in UTC on the server. Mongolia has kept one offset
// all year since 2017.

const OFFSET = '+08:00';
const OFFSET_MS = 8 * 60 * 60 * 1000;

/**
 * A time from a form or an address, as UTC: `2026-11-28T18:00` from a
 * datetime field (or a space for the T, with or without seconds, or a day
 * alone, its midnight) is Ulaanbaatar's; a full ISO time keeps its own zone.
 */
export function ulaanbaatarTime(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const t = value.trim().replace(' ', 'T');
	const local = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?)?$/.test(t);
	const zoned = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(t);
	if (!local && !zoned) return null;
	const ms = Date.parse(local ? (t.length === 10 ? `${t}T00:00${OFFSET}` : `${t}${OFFSET}`) : t);
	return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** A UTC moment as a datetime field shows it: Ulaanbaatar's day and minute. */
export const ulaanbaatarField = (iso: string) =>
	new Date(Date.parse(iso) + OFFSET_MS).toISOString().slice(0, 16);
