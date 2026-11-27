import { fail, type ActionFailure } from '@sveltejs/kit';
import { EditorialError, type EditorialErrorCode } from '../editorial/index.ts';

// What the admin actions share: reading a posted form, and turning the
// editorial domain's refusals into a failure the page can show beside the form.

/** The domain's refusals, and the rollback's own: a seal that does not hold, or a plan that moved. */
export type FailureCode = EditorialErrorCode | 'tampered' | 'expired' | 'outdated';

export interface Failure {
	/** Which form failed, so the page shows the message beside it. */
	form: string;
	code: FailureCode;
	/** The domain's own words, in English: shown as detail. */
	problems: string[];
	/** What was typed, given back so nothing is lost. */
	values: Record<string, string>;
}

const STATUS: Record<FailureCode, number> = {
	forbidden: 403,
	'not-found': 404,
	invalid: 400,
	state: 409,
	stale: 409,
	unchanged: 409,
	duplicate: 409,
	'same-editor': 409,
	'too-large': 413,
	limited: 429,
	tampered: 400,
	expired: 409,
	outdated: 409
};

export const failure = (
	form: string,
	code: FailureCode,
	problems: string[] = [],
	values: Record<string, string> = {}
): ActionFailure<Failure> => fail(STATUS[code], { form, code, problems, values });

/** Runs `fn`; an editorial refusal comes back as the form's failure, anything else is thrown. */
export async function attempt<T>(
	form: string,
	values: Record<string, string>,
	fn: () => Promise<T>
): Promise<{ ok: true; value: T } | { ok: false; failure: ActionFailure<Failure> }> {
	try {
		return { ok: true, value: await fn() };
	} catch (e) {
		if (e instanceof EditorialError) {
			return { ok: false, failure: failure(form, e.code, e.problems, values) };
		}
		throw e;
	}
}

/** Every text field of a form, trimmed of nothing: as typed. */
export function fields(data: FormData): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [key, value] of data) if (typeof value === 'string') out[key] = value;
	return out;
}

/** A whole number from 1, or null. */
export const positive = (value: unknown): number | null => {
	if (typeof value !== 'string' || !/^\s*\d{1,9}\s*$/.test(value)) return null;
	const n = Number(value);
	return n >= 1 ? n : null;
};

/**
 * A time typed in a form, as UTC: `2026-11-28T10:00` from a datetime field, a
 * space instead of the T, seconds or not, or a full ISO time with its zone.
 */
export function utcTime(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const t = value.trim().replace(' ', 'T');
	const local = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?)?$/.test(t);
	const zoned = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(t);
	if (!local && !zoned) return null;
	const ms = Date.parse(local ? (t.length === 10 ? `${t}T00:00Z` : `${t}Z`) : t);
	return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** An ISO time as a datetime field shows it, in UTC, to the minute. */
export const fieldTime = (iso: string) => iso.slice(0, 16);
