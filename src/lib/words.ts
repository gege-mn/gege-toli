import { toScript } from '@gege-mn/mongol-bichig';

export const LANGS = ['mn'] as const;
export const KINDS = ['stem', 'form'] as const;
export const STATUSES = ['ruled', 'proposed', 'unreviewed', 'rejected'] as const;
export const BASES = ['reviewed', 'rule'] as const;
export const POS = [
	'noun',
	'verb',
	'adjective',
	'adverb',
	'pronoun',
	'numeral',
	'postposition',
	'particle',
	'conjunction',
	'interjection'
] as const;

export type Lang = (typeof LANGS)[number];
export type Kind = (typeof KINDS)[number];
export type Status = (typeof STATUSES)[number];
export type Basis = (typeof BASES)[number];
export type Pos = (typeof POS)[number];

export interface Word {
	id: number;
	lang: Lang;
	bichig: string;
	roman: string;
	cyrillic: string[];
	kind: Kind;
	pos?: Pos;
	status: Status;
	misspellings?: { roman: string; bichig: string }[];
	unstableN?: true;
	review?: { by: number; date: string; basis: Basis };
	replacedBy?: number;
}

export const FIELDS = [
	'id',
	'lang',
	'bichig',
	'roman',
	'cyrillic',
	'kind',
	'pos',
	'status',
	'misspellings',
	'unstableN',
	'review',
	'replacedBy'
] as const;
const REQUIRED = ['id', 'lang', 'bichig', 'roman', 'cyrillic', 'kind', 'status'];

const INVISIBLE = /[\u180A-\u180F\u200B-\u200D\u202F\u2060\uFEFF]/gu;
const SCRIPT = /^[\u1800-\u18AF]+$/u;
const CYRILLIC = /^[а-яёөү]+(?:-[а-яёөү]+)*$/u;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Rewrites every invisible character as a `\uXXXX` escape, valid inside a JSON string. */
export const escapeInvisibles = (text: string) =>
	text.replace(
		INVISIBLE,
		(ch) => `\\u${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`
	);

export const hasRawInvisible = (text: string) => new RegExp(INVISIBLE.source, 'u').test(text);

/** One line of a words file, exactly as it must be written. */
export const formatWord = (word: Word) => escapeInvisibles(JSON.stringify(word));

// The Unicode names of the Hudum letters U+1820–1842, in order.
const LETTERS = [
	'a',
	'e',
	'i',
	'o',
	'u',
	'oe',
	'ue',
	'ee',
	'na',
	'ang',
	'ba',
	'pa',
	'qa',
	'ga',
	'ma',
	'la',
	'sa',
	'sha',
	'ta',
	'da',
	'cha',
	'ja',
	'ya',
	'ra',
	'wa',
	'fa',
	'ka',
	'kha',
	'tsa',
	'za',
	'haa',
	'zra',
	'lha',
	'zhi',
	'chi'
];

/** The file a word lives in, named for its first letter. */
export const shardOf = (bichig: string) =>
	`${LETTERS[(bichig.codePointAt(0) ?? 0) - 0x1820] ?? 'other'}.jsonl`;

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const romanizes = (roman: string, bichig: string) => {
	try {
		return toScript(roman) === bichig;
	} catch {
		return false;
	}
};

const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
	typeof value === 'string' && (list as readonly string[]).includes(value);

/** Problems in one parsed word, judged on its own. */
export function wordProblems(value: unknown): string[] {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return ['not an object'];
	const w = value as Record<string, unknown>;
	const out: string[] = [];
	const keys = Object.keys(w);
	for (const key of keys) {
		if (!(FIELDS as readonly string[]).includes(key)) out.push(`unknown field ${key}`);
	}
	for (const key of REQUIRED) if (!(key in w)) out.push(`missing ${key}`);
	if (out.length > 0) return out;

	const { id, bichig, roman, cyrillic } = w;
	if (typeof bichig !== 'string' || !SCRIPT.test(bichig)) return ['bichig is not Mongolian script'];
	if (typeof roman !== 'string' || !romanizes(roman, bichig))
		out.push('roman does not spell bichig');
	if (!Number.isInteger(id) || (id as number) < 1) out.push('id is not a positive whole number');
	if (!oneOf(LANGS, w.lang)) out.push(`lang is one of ${LANGS.join(', ')}`);
	if (
		!Array.isArray(cyrillic) ||
		cyrillic.length === 0 ||
		new Set(cyrillic).size !== cyrillic.length ||
		!cyrillic.every((c) => typeof c === 'string' && CYRILLIC.test(c))
	) {
		out.push('cyrillic must be distinct lowercase Cyrillic words');
	}
	if (!oneOf(KINDS, w.kind)) out.push('bad kind');
	if (w.pos !== undefined && !oneOf(POS, w.pos)) out.push('bad pos');
	if (!oneOf(STATUSES, w.status)) out.push('bad status');

	if (w.misspellings !== undefined) {
		const list = w.misspellings;
		if (!Array.isArray(list) || list.length === 0)
			out.push('misspellings must be a non-empty list');
		else {
			let prev = '';
			for (const m of list as { roman?: unknown; bichig?: unknown }[]) {
				const b = m?.bichig;
				if (typeof b !== 'string' || typeof m.roman !== 'string' || !romanizes(m.roman, b)) {
					out.push('a misspelling whose roman does not spell its bichig');
				} else if (Object.keys(m).join() !== 'roman,bichig') {
					out.push('a misspelling with fields other than roman, bichig');
				} else if (b === bichig) {
					out.push('a misspelling equal to the word');
				} else if (cmp(prev, b) >= 0) {
					out.push('misspellings must be distinct and sorted by bichig');
				}
				if (typeof b === 'string') prev = b;
			}
		}
	}
	if (w.unstableN !== undefined && w.unstableN !== true) out.push('unstableN is true or absent');

	if (w.review !== undefined) {
		const r = w.review as Record<string, unknown>;
		if (typeof r !== 'object' || r === null || Object.keys(r).join() !== 'by,date,basis') {
			out.push('review must be { by, date, basis }');
		} else {
			if (!Number.isInteger(r.by) || (r.by as number) < 1)
				out.push('review.by is not a contributor number');
			if (typeof r.date !== 'string' || !DATE.test(r.date))
				out.push('review.date is not YYYY-MM-DD');
			if (!oneOf(BASES, r.basis)) out.push(`review.basis is one of ${BASES.join(', ')}`);
		}
	}
	if ((w.status === 'ruled' || w.status === 'rejected') && w.review === undefined) {
		out.push(`a ${String(w.status)} word without review`);
	}
	if (w.replacedBy !== undefined && w.status !== 'rejected')
		out.push('replacedBy on a word not rejected');
	return out;
}

/** Problems across the whole word list: files name → contents. */
export function checkWordFiles(
	files: ReadonlyMap<string, string>,
	contributors: ReadonlySet<number>
): string[] {
	const out: string[] = [];
	const words: Word[] = [];
	const byId = new Map<number, Word>();

	for (const [file, text] of [...files].sort(([a], [b]) => cmp(a, b))) {
		const at = (n: number, msg: string) => out.push(`${file}:${n}: ${msg}`);
		if (!/^[a-z]+\.jsonl$/.test(file)) out.push(`${file}: not a <letter>.jsonl file`);
		if (text.includes('\r')) out.push(`${file}: CR line endings`);
		if (!text.endsWith('\n') || text.endsWith('\n\n')) out.push(`${file}: must end in one newline`);
		if (hasRawInvisible(text)) out.push(`${file}: raw invisible character; write \\uXXXX`);

		let prev = { bichig: '', id: 0 };
		text
			.replace(/\n$/, '')
			.split('\n')
			.forEach((line, i) => {
				const n = i + 1;
				let value: unknown;
				try {
					value = JSON.parse(line);
				} catch {
					return at(n, 'not JSON');
				}
				const problems = wordProblems(value);
				if (problems.length > 0) return problems.forEach((p) => at(n, p));
				const word = value as Word;
				const order = FIELDS.filter((k) => k in word);
				if (Object.keys(word).join() !== order.join())
					at(n, `fields out of order: ${order.join(', ')}`);
				else if (line !== formatWord(word)) at(n, 'not in canonical form');
				if (shardOf(word.bichig) !== file) at(n, `belongs in ${shardOf(word.bichig)}`);
				const order_ = cmp(prev.bichig, word.bichig) || prev.id - word.id;
				if (order_ >= 0) at(n, 'out of order: sort by bichig, then by id');
				prev = word;
				if (byId.has(word.id)) at(n, `id ${word.id} is used twice`);
				byId.set(word.id, word);
				words.push(word);
			});
	}

	const live = new Set(words.filter((w) => w.status !== 'rejected').map((w) => w.bichig));
	for (const w of words) {
		if (w.replacedBy !== undefined) {
			const target = byId.get(w.replacedBy);
			if (!target) out.push(`entry ${w.id}: replacedBy ${w.replacedBy}, which does not exist`);
			else if (target.status === 'rejected') out.push(`entry ${w.id}: replacedBy a rejected word`);
		}
		if (w.review && !contributors.has(w.review.by)) {
			out.push(
				`entry ${w.id}: reviewed by contributor ${w.review.by}, who is not in contributors.jsonl`
			);
		}
		for (const m of w.misspellings ?? []) {
			if (w.status !== 'rejected' && live.has(m.bichig)) {
				out.push(`entry ${w.id}: misspelling ${m.roman} is itself a word in the list`);
			}
		}
	}
	return out;
}

const ordered = (value: Record<string, unknown>, keys: readonly string[]) => {
	const out: Record<string, unknown> = {};
	for (const k of keys) if (value[k] !== undefined) out[k] = value[k];
	for (const k of Object.keys(value)) if (!(k in out) && value[k] !== undefined) out[k] = value[k];
	return out;
};

/**
 * The word with its fields, and those of its misspellings and review, in canonical order, and
 * undefined fields dropped. Unknown fields are kept, last, so `wordProblems` still sees them.
 */
export function canonicalWord(word: Word): Word {
	const w = ordered(word as unknown as Record<string, unknown>, FIELDS);
	if (Array.isArray(w.misspellings)) {
		w.misspellings = (w.misspellings as Record<string, unknown>[]).map((m) =>
			typeof m === 'object' && m !== null ? ordered(m, ['roman', 'bichig']) : m
		);
	}
	if (typeof w.review === 'object' && w.review !== null) {
		w.review = ordered(w.review as Record<string, unknown>, ['by', 'date', 'basis']);
	}
	return w as unknown as Word;
}
