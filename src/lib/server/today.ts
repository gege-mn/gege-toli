// The word of the day. The seed lists the words fit to be one in an order of its own
// (`day_words`), and each Ulaanbaatar day takes the next.

import type { Definition } from '../definitions.ts';
import { senseOf } from '../search/sql.ts';
import type { Status, Word } from '../words.ts';
import { first } from './db.ts';

/** Enough words for nearly three years; fewer, and words of the next standing are taken too. */
const ENOUGH = 1000;
const STANDING: readonly Status[] = ['verified', 'checked', 'unchecked'];

/** Marks of a word that is out of use, or not one for company. */
const UNFIT_TAG = /^(хууч|шоод|доромж|хараал|бүдүүлэг)/u;
/** A sense that sends the reader to another word: «ааглахын үйлдүүлэх хэв», «шаргаах II», «дотоод гэдгийн эсрэг утга». */
const REFERS =
	/(?<!\p{L})(үйлд\p{L}+ хэв|(үйлийн|үгийн|гэсний|гэдгийн) нэр|үзнэ үү|[IVX]+[\s.,;)]*$|(байн|үргэлжлэн) хөдлөх|гэд(гийн|эгтэй)|эс(рэг утга|эргүүцэл))/u;
const UNFIT_TEXT = /бэлэг эрхтэн|бэлгийн|өтгөн гадагш|шээс|садар|янхан|хараалын/u;

/** Whether a word is told by itself: «солиутах», «солиу байдалтай болох». */
function toldByKin(headword: string, text: string): boolean {
	const stem = headword.slice(0, Math.max(3, Math.min(4, headword.length - 2)));
	return text
		.toLowerCase()
		.split(/\P{L}+/u)
		.some((word) => word.startsWith(stem) || (word.length >= 3 && headword.startsWith(word)));
}

function fits(word: Word, definitions: readonly Definition[] | undefined): boolean {
	const sense = definitions?.[0]?.senses[0];
	return (
		sense !== undefined &&
		word.kind === 'word' &&
		word.variantOf === undefined &&
		/^\p{L}{3,}$/u.test(word.cyrillic[0]) &&
		sense.text.length >= 15 &&
		sense.text.length <= 140 &&
		sense.examples !== undefined &&
		!toldByKin(word.cyrillic[0], sense.text) &&
		!sense.tags?.some((t) => UNFIT_TAG.test(t)) &&
		!REFERS.test(sense.text) &&
		!UNFIT_TEXT.test(sense.text)
	);
}

/** Shuffles by number, always the same way: neighbours in the word list are often one word's kin. */
const scattered = (id: number) => Math.imul(id, 0x9e3779b1) >>> 0;

/** The numbers of the words fit to be the word of the day, in the order of their days. */
export function dayWords(
	words: Iterable<Word>,
	definitions: ReadonlyMap<number, readonly Definition[]>
): number[] {
	const fit = [...words].filter((w) => fits(w, definitions.get(w.id)));
	let chosen: Word[] = [];
	for (const status of STANDING) {
		chosen = [...chosen, ...fit.filter((w) => w.status === status)];
		if (chosen.length >= ENOUGH) break;
	}
	return chosen.map((w) => w.id).sort((a, b) => scattered(a) - scattered(b) || a - b);
}

/**
 * The word of a day, `2026-12-24`. A word rejected since the seed, or whose meaning was taken out,
 * gives its day to one far down the list, so that tomorrow's does not come twice.
 */
export async function wordOfDay(db: D1Database, day: string): Promise<Word | null> {
	const row = await first<{ doc: string }>(
		db,
		`SELECT w.doc FROM (SELECT MAX(n) + 1 AS size FROM day_words) AS list, json_each(?) AS try
		JOIN day_words AS d ON d.n = (? + try.value * MAX(1, list.size / 8)) % list.size
		JOIN words AS w ON w.id = d.word_id AND w.status <> 'rejected'
			AND ${senseOf('w.id')} IS NOT NULL
		ORDER BY try.value LIMIT 1`,
		JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7]),
		Date.parse(day) / 86_400_000
	);
	return row && (JSON.parse(row.doc) as Word);
}
