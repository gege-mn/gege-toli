import { toScript } from './bichig/roman.ts';
import { groupOf, isWordly, NAMES, onEarth, type Names } from './names.ts';
import { setOf } from './sets.ts';
import { placesOf, type Within } from './within.ts';

export { NAMES, type Names } from './names.ts';

const LANGS = ['mn'] as const;
/**
 * What an entry is: a word; an inflected form of one, listed for its spelling; two words of like
 * meaning that stand as one (хоршоо үг); a phrase that means what its words say; an idiom, which
 * does not (хэлц үг); a proverb or a saying; or a proper name.
 */
export const KINDS = ['word', 'form', 'pair', 'phrase', 'idiom', 'proverb', 'name'] as const;
/** The first three say how many editors have confirmed an entry (`standingWith`). */
export const STATUSES = ['verified', 'checked', 'unchecked', 'rejected'] as const;
/** How many editors confirm an entry before it is verified. */
export const VERIFIED_BY = 3;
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
	'interjection',
	'mimetic'
] as const;
/** A word is rarely more than two parts of speech; өмнө is a noun, an adverb and a postposition. */
export const MOST_POS = 3;
/** The languages a person's name may come from (BCP 47; `trk` is Turkic). */
export const ORIGINS = [
	'mn',
	'bo',
	'sa',
	'kk',
	'mnc',
	'zh',
	'ru',
	'fa',
	'ar',
	'el',
	'la',
	'sog',
	'trk'
] as const;

export type Lang = (typeof LANGS)[number];
export type Kind = (typeof KINDS)[number];
export type Status = (typeof STATUSES)[number];
export type Basis = (typeof BASES)[number];
export type Pos = (typeof POS)[number];
export type Origin = (typeof ORIGINS)[number];

/** An editor's word that an entry is right, or, of a rejected one, that it is wrong. */
export interface Review {
	by: number;
	date: string;
	basis: Basis;
}

export interface Word {
	id: number;
	lang: Lang;
	bichig: string;
	roman: string;
	cyrillic: string[];
	/** Its abbreviations in Cyrillic: ХХК of хязгаарлагдмал хариуцлагатай компани. */
	short?: string[];
	/** Its name in English, for a place, a state body or a term. */
	en?: string;
	kind: Kind;
	/** Its parts of speech, the main one first; absent while nobody has said, and on a name. */
	pos?: Pos[];
	/**
	 * On a proper name, what it is the name of; several when a place is, say, both an aimag and a
	 * soum. An ordinary word has it too when it names a people or a language.
	 */
	names?: Names[];
	/** A country's ISO 3166-1 code; entries that share one name the same country. */
	code?: string;
	/** The entries of the places it lies in, by what it is there: a soum's aimags, a river's. */
	within?: Within;
	/** The languages a person's name comes from. */
	origin?: Origin[];
	/** How many people in Mongolia bear the name. */
	bearers?: number;
	status: Status;
	misspellings?: { roman: string; bichig: string }[];
	unstableN?: true;
	/** Another right spelling of the same word: the entry of its leading one. */
	variantOf?: number;
	/** The editors who confirmed it, or who rejected it, the first of them first. */
	reviews?: Review[];
	replacedBy?: number;
}

export const FIELDS = [
	'id',
	'lang',
	'bichig',
	'roman',
	'cyrillic',
	'short',
	'en',
	'kind',
	'pos',
	'names',
	'code',
	'within',
	'origin',
	'bearers',
	'status',
	'misspellings',
	'unstableN',
	'variantOf',
	'reviews',
	'replacedBy'
] as const;
const REQUIRED = ['id', 'lang', 'bichig', 'roman', 'cyrillic', 'kind', 'status'];

const INVISIBLE = /[\u180A-\u180F\u200B-\u200D\u202F\u2060\uFEFF]/gu;
const SCRIPT = /^[\u1800-\u18AF]+(?: [\u1800-\u18AF]+)*$/u;
const CYRILLIC = /^[а-яёөү]+(?:(?:-|, | )[а-яёөү]+)*$/u;
const PROPER = /^(?=.*[А-ЯЁӨҮ])[А-ЯЁӨҮа-яёөү]+(?:(?:-|’|, | )[А-ЯЁӨҮа-яёөү]+)*$/u;
const SHORT = /^[А-ЯЁӨҮа-яёөү]+(?:(?:\. ?|[-/ ])[А-ЯЁӨҮа-яёөү]+)*\.?$/u;
const ENGLISH = /^\p{Script=Latin}[\p{Script=Latin}\p{M}0-9 .,’()&/-]*$/u;
const CODE = /^[A-Z]{2}$/;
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

/** A non-empty list of distinct values, each passing the test. */
const listOf = (value: unknown, test: (v: unknown) => boolean): value is unknown[] =>
	Array.isArray(value) &&
	value.length > 0 &&
	new Set(value).size === value.length &&
	value.every(test);
const matches = (pattern: RegExp) => (v: unknown) => typeof v === 'string' && pattern.test(v);
const isNumber = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1;
/** Whether the values follow the order of the list they come from. */
const inOrder = <T extends string>(list: readonly T[], values: readonly unknown[]) =>
	values.every((v, i) => i === 0 || list.indexOf(values[i - 1] as T) < list.indexOf(v as T));

/** Where an entry that is not rejected stands, by how many editors have confirmed it. */
export const standingWith = (reviews: readonly unknown[] = []): Exclude<Status, 'rejected'> =>
	reviews.length === 0 ? 'unchecked' : reviews.length < VERIFIED_BY ? 'checked' : 'verified';

function reviewProblems(status: unknown, value: unknown): string[] {
	const out: string[] = [];
	const reviews = value === undefined ? [] : value;
	if (!Array.isArray(reviews) || (value !== undefined && reviews.length === 0))
		return ['reviews must be a non-empty list'];
	let last = '';
	const by = new Set<unknown>();
	for (const r of reviews as (Record<string, unknown> | null)[]) {
		if (typeof r !== 'object' || r === null || Object.keys(r).join() !== 'by,date,basis') {
			out.push('a review must be { by, date, basis }');
			continue;
		}
		if (!isNumber(r.by)) out.push('a review by no contributor number');
		if (by.has(r.by)) out.push(`two reviews by contributor ${String(r.by)}`);
		by.add(r.by);
		if (typeof r.date !== 'string' || !DATE.test(r.date))
			out.push('the date of a review is not YYYY-MM-DD');
		else {
			if (r.date < last) out.push('reviews must be in the order of their dates');
			last = r.date;
		}
		if (!oneOf(BASES, r.basis)) out.push(`the basis of a review is one of ${BASES.join(', ')}`);
	}
	if (status === 'rejected') {
		if (reviews.length === 0) out.push('a rejected word without a review');
	} else if (oneOf(STATUSES, status) && status !== standingWith(reviews)) {
		out.push(
			`a word ${reviews.length === 0 ? 'nobody has' : `${reviews.length} editors have`} confirmed is ${standingWith(reviews)}, not ${status}`
		);
	}
	return out;
}

const isPlace = (names: readonly Names[] | undefined) => names?.some(onEarth) === true;

function withinProblems(within: unknown, names: readonly Names[] = []): string[] {
	const said = typeof within === 'object' && within !== null ? Object.entries(within) : [];
	const places = names.filter(onEarth) as readonly string[];
	const keys = said.map(([name]) => name);
	if (said.length === 0 || !keys.every((k) => places.includes(k)) || !inOrder(NAMES, keys))
		return ['within says where a place lies by what it names, in the order of its names'];
	return said.flatMap(([name, list]) => {
		if (!listOf(list, isNumber)) return [`within ${name} lists the entries of places`];
		const sorted = list.every((n, i) => i === 0 || (list[i - 1] as number) < (n as number));
		return sorted ? [] : [`within ${name} must be sorted`];
	});
}

const several = (cyrillic: string) => /[ -]/.test(cyrillic);

/** Problems in what an entry is said to be: its kind, its parts of speech, what it names. */
function kindProblems(w: Record<string, unknown>): string[] {
	const out: string[] = [];
	const { kind, pos } = w;
	if (!oneOf(KINDS, kind)) return ['bad kind'];
	const cyrillic = Array.isArray(w.cyrillic) ? (w.cyrillic as string[]) : [];
	if ((kind === 'word' || kind === 'form') && cyrillic.every((c) => c.includes(' ')))
		out.push(`bad kind: a ${kind} is one word in Cyrillic`);
	if (oneOf(['pair', 'phrase', 'idiom', 'proverb'], kind) && !cyrillic.some(several))
		out.push(`bad kind: a ${kind} is several words in Cyrillic`);
	if (pos !== undefined) {
		if (!listOf(pos, (p) => oneOf(POS, p)) || pos.length > MOST_POS)
			out.push(`bad pos: up to ${MOST_POS} of ${POS.join(', ')}`);
		if (kind === 'name' || kind === 'proverb') out.push(`bad pos: a ${kind} has none`);
	}
	return out;
}

/** Problems in what an entry is said to name, and in the fields that only such an entry has. */
function nameProblems(w: Record<string, unknown>): string[] {
	const out: string[] = [];
	const names = w.names as Names[] | undefined;
	if (names === undefined) {
		if (w.kind === 'name') out.push('names are missing: what a name is the name of');
	} else {
		if (!listOf(names, (n) => oneOf(NAMES, n)) || !inOrder(NAMES, names)) {
			return [`names are of ${NAMES.join(', ')}, in that order`];
		}
		const [group] = names.map(groupOf);
		if ((group === 'people' || group === 'bodies') && !names.every((n) => groupOf(n) === group))
			out.push('a person or a body is not also something else');
		if (w.kind === 'name' ? names.some(isWordly) : !names.every(isWordly))
			out.push('names of a people or a language are of a word, all others of a name');
	}
	const person = names?.[0] === 'person';
	if (w.code !== undefined && (!names?.includes('country') || !matches(CODE)(w.code)))
		out.push('code is the ISO 3166-1 code of a country');
	if (w.within !== undefined) out.push(...withinProblems(w.within, names));
	if (w.origin !== undefined) {
		const origin = w.origin;
		if (!person || !listOf(origin, (o) => oneOf(ORIGINS, o)))
			out.push(`origin is on a person's name, of ${ORIGINS.join(', ')}`);
	}
	if (w.bearers !== undefined && (!person || !isNumber(w.bearers)))
		out.push("bearers is a count on a person's name");
	return out;
}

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
	if (!listOf(cyrillic, matches(w.kind === 'name' ? PROPER : CYRILLIC))) {
		out.push(
			w.kind === 'name'
				? 'cyrillic must be distinct Cyrillic names, capitals kept'
				: 'cyrillic must be distinct lowercase Cyrillic words'
		);
	}
	if (w.short !== undefined && !listOf(w.short, matches(SHORT)))
		out.push('short must be distinct Cyrillic abbreviations');
	if (w.en !== undefined && !matches(ENGLISH)(w.en)) out.push('en is a name in English');
	out.push(...kindProblems(w), ...nameProblems(w));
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

	out.push(...reviewProblems(w.status, w.reviews));
	if (w.replacedBy !== undefined && w.status !== 'rejected')
		out.push('replacedBy on a word not rejected');
	if (w.variantOf !== undefined) {
		if (!isNumber(w.variantOf) || w.variantOf === id) out.push('variantOf is another entry');
		if (w.status === 'rejected') out.push('variantOf on a rejected word');
	}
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

	// A person's name may be spelled as an ordinary word may not be.
	const spelling = (w: Word, bichig: string) => `${setOf(w)} ${bichig}`;
	const live = new Set(
		words.filter((w) => w.status !== 'rejected').map((w) => spelling(w, w.bichig))
	);
	for (const w of words) {
		if (w.replacedBy !== undefined) {
			const target = byId.get(w.replacedBy);
			if (!target) out.push(`entry ${w.id}: replacedBy ${w.replacedBy}, which does not exist`);
			else if (target.status === 'rejected') out.push(`entry ${w.id}: replacedBy a rejected word`);
		}
		if (w.variantOf !== undefined) {
			const lead = byId.get(w.variantOf);
			if (!lead) out.push(`entry ${w.id}: variantOf ${w.variantOf}, which does not exist`);
			else if (lead.status === 'rejected' || lead.variantOf !== undefined)
				out.push(`entry ${w.id}: variantOf an entry that is not a leading spelling`);
			else if (!lead.cyrillic.some((c) => w.cyrillic.includes(c)))
				out.push(`entry ${w.id}: variantOf an entry of another word`);
		}
		for (const place of placesOf(w.within)) {
			// One entry names both Булган the aimag and the soum in it.
			const itself = place === w.id && (w.names?.length ?? 0) < 2;
			if (itself || !isPlace(byId.get(place)?.names))
				out.push(`entry ${w.id}: within ${place}, which is not another place`);
		}
		for (const { by } of w.reviews ?? []) {
			if (!contributors.has(by))
				out.push(`entry ${w.id}: reviewed by contributor ${by}, who is not in contributors.jsonl`);
		}
		for (const m of w.misspellings ?? []) {
			if (w.status !== 'rejected' && live.has(spelling(w, m.bichig))) {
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
 * The word with its fields, and those of its places, misspellings and reviews, in canonical order,
 * and undefined fields dropped. Unknown fields are kept, last, so `wordProblems` still sees them.
 */
export function canonicalWord(word: Word): Word {
	const w = ordered(word as unknown as Record<string, unknown>, FIELDS);
	const each = (list: unknown, keys: readonly string[]) =>
		Array.isArray(list)
			? (list as (Record<string, unknown> | null)[]).map((v) =>
					typeof v === 'object' && v !== null ? ordered(v, keys) : v
				)
			: list;
	if (typeof w.within === 'object' && w.within !== null && !Array.isArray(w.within))
		w.within = ordered(w.within as Record<string, unknown>, NAMES);
	if (w.misspellings !== undefined) w.misspellings = each(w.misspellings, ['roman', 'bichig']);
	if (w.reviews !== undefined) w.reviews = each(w.reviews, ['by', 'date', 'basis']);
	return w as unknown as Word;
}
