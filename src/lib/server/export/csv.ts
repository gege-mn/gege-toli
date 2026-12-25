import { lies } from '../../within.ts';
import type { Word } from '../../words.ts';
import { sortWords } from './shards.ts';

export const CSV_COLUMNS = [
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
	'reviewed_by',
	'reviewed_on',
	'review_basis',
	'replacedBy'
] as const;

export const csvField = (value: string) =>
	/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

const list = (values: readonly (string | number)[] = []) => values.join('; ');
const number = (value: number | undefined) => (value === undefined ? '' : String(value));

const row = (w: Word) => [
	number(w.id),
	w.lang,
	w.bichig,
	w.roman,
	list(w.cyrillic),
	list(w.short),
	w.en ?? '',
	w.kind,
	list(w.pos),
	list(w.names),
	w.code ?? '',
	list(lies(w.within).map(({ name, place }) => `${name} ${place}`)),
	list(w.origin),
	number(w.bearers),
	w.status,
	list(w.misspellings?.map((m) => m.bichig)),
	w.unstableN ? 'true' : '',
	number(w.variantOf),
	list(w.reviews?.map((r) => r.by)),
	list(w.reviews?.map((r) => r.date)),
	list(w.reviews?.map((r) => r.basis)),
	number(w.replacedBy)
];

export const CSV_HEADER = CSV_COLUMNS.join(',') + '\r\n';

/** One row of the CSV, with its CRLF. */
export const csvLine = (word: Word) => row(word).map(csvField).join(',') + '\r\n';

/**
 * Words → CSV (RFC 4180: CRLF, quoted where needed, a header row; UTF-8 without a BOM), in the
 * order of the word files. Invisible characters stay real characters: a CSV is read as text, and
 * an escape would be a different spelling to anyone matching on it.
 */
export function renderCsv(words: Iterable<Word>): string {
	return CSV_HEADER + sortWords(words).map(csvLine).join('');
}
