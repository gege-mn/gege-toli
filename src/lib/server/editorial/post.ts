// Reading the editorial pages' posts: the word form, and the domain's refusals as field errors
// a page shows beside its fields.

import { fail } from '@sveltejs/kit';
import { parseRoman } from '../../bichig/roman.ts';
import type { Proposal } from '../../editorial/diff.ts';
import { refusalErrors, type FieldErrors } from '../../editorial/errors.ts';
import {
	isKind,
	isNames,
	isPos,
	oneLine,
	POS_FIELDS,
	proposalFrom,
	type Spelling,
	type WordForm
} from '../../editorial/form.ts';
import { limitUser, type UserLimit } from '../auth/limits.ts';
import { EditorialError } from './common.ts';

const str = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v : '');
const strs = (data: FormData, name: string) => data.getAll(name).map(str);
const lines = (data: FormData, name: string) =>
	strs(data, name)
		.map(oneLine)
		.filter((s) => s !== '');

/** The parts of speech as posted, a field each, the main one first and none twice. */
const posesIn = (data: FormData) => [
	...new Set(POS_FIELDS.flatMap((name) => strs(data, name)).filter((p) => p !== ''))
];

/** Those that are parts of speech. */
export const postedPoses = (data: FormData) => posesIn(data).filter(isPos);

export interface WordPost {
	form: WordForm;
	evidence: string;
	comment: string;
	errors: FieldErrors;
}

/**
 * The word form as posted. A spelling comes as script (ScriptInput) or, without JavaScript, as
 * romanization, which is read here; what cannot be read, and what the page requires that the
 * domain does not (a bichig, a Cyrillic spelling, of a suggestion its evidence), is an error on
 * its field.
 */
export function readWordPost(data: FormData, { suggested = true } = {}): WordPost {
	const errors: FieldErrors = {};
	const spelling = (script: string, roman: string): Spelling | 'unreadable' | null => {
		const s = script.trim();
		if (s !== '') return { bichig: s, roman: roman.trim() };
		const r = roman.trim();
		if (r === '') return null;
		const parsed = parseRoman(r);
		return parsed.ok ? { bichig: parsed.script, roman: r } : 'unreadable';
	};

	const main = spelling(str(data.get('bichig')), str(data.get('roman')));
	if (main === null) errors.bichig = 'required';
	else if (main === 'unreadable') errors.bichig = 'unreadable';

	const cyrillic = lines(data, 'cyrillic');
	if (cyrillic.length === 0) errors.cyrillic = 'required';

	// A list with no rows posts nothing: the English name beside it tells that the form shows it.
	const short = data.has('short') || data.has('en') ? lines(data, 'short') : undefined;
	const en = data.has('en') ? oneLine(str(data.get('en'))) : undefined;
	const namesValue = str(data.get('names'));
	if (namesValue !== '' && !isNames(namesValue)) errors.names = 'choose';
	const names = isNames(namesValue) ? namesValue : data.has('names') ? '' : undefined;

	const kindValue = str(data.get('kind'));
	if (!isKind(kindValue)) errors.kind = 'choose';
	if (kindValue === 'name' && !names) errors.names = 'choose';
	const poses = posesIn(data);
	if (!poses.every(isPos)) errors.pos = 'choose';

	const misspellings: Spelling[] = [];
	for (const s of strs(data, 'misspelling')) {
		const m = spelling(s, '');
		if (m && m !== 'unreadable') misspellings.push(m);
	}
	for (const r of strs(data, 'misspellingRoman')) {
		const m = spelling('', r);
		if (m === 'unreadable') errors.misspellings = 'unreadable';
		else if (m) misspellings.push(m);
	}

	const evidence = str(data.get('evidence')).trim();
	if (suggested && evidence === '') errors.evidence = 'required';

	return {
		form: {
			bichig: main && main !== 'unreadable' ? main.bichig : '',
			roman: main && main !== 'unreadable' ? main.roman : str(data.get('roman')).trim(),
			cyrillic: cyrillic.length > 0 ? cyrillic : [''],
			short,
			en,
			kind: isKind(kindValue) ? kindValue : 'word',
			pos: postedPoses(data),
			names,
			misspellings,
			unstableN: str(data.get('unstableN')) !== ''
		},
		evidence,
		comment: str(data.get('comment')).trim(),
		errors
	};
}

/**
 * The proposal a posted form makes against `base`. Where a spelling is the entry's own, its
 * romanization is kept as the entry has it: one bichig has several, and a form gives back one.
 */
export function proposalOfPost(form: WordForm, base: Proposal | null): Proposal {
	const p = proposalFrom(form, base);
	if (!base) return p;
	const roman = new Map([
		[base.bichig, base.roman],
		...(base.misspellings ?? []).map((m) => [m.bichig, m.roman] as const)
	]);
	return {
		...p,
		roman: roman.get(p.bichig) ?? p.roman,
		...(p.misspellings
			? {
					misspellings: p.misspellings.map((m) => ({ ...m, roman: roman.get(m.bichig) ?? m.roman }))
				}
			: {})
	};
}

/** A refusal as the page shows it: the fields' errors, with whatever else the page sends back. */
export function refused<T extends Record<string, unknown>>(e: unknown, extra: T = {} as T) {
	if (!(e instanceof EditorialError)) throw e;
	const status =
		e.code === 'forbidden' ? 403 : e.code === 'not-found' ? 404 : e.code === 'stale' ? 409 : 400;
	return fail(status, { ...extra, errors: refusalErrors(e.code, e.problems) });
}

/** Counts one more of `action` for the person; a refusal to show when they are over the limit. */
export async function overLimit(db: D1Database, action: UserLimit, userId: number) {
	const r = await limitUser(db, action, userId);
	const errors: FieldErrors = { form: 'rate' };
	return r.ok ? null : fail(429, { errors });
}

export const formText = (data: FormData, name: string) => str(data.get(name)).trim();
export const formNumber = (data: FormData, name: string): number | null => {
	const n = Number(formText(data, name));
	return Number.isInteger(n) && n > 0 ? n : null;
};
