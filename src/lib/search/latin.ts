// Mongolian Cyrillic typed with a Latin keyboard: "baatar" for баатар, "khaan"
// or "haan" for хаан, "nom" for ном. People write it by ear, so one Latin
// spelling stands for several Cyrillic ones; this reads it every likely way
// and ranks the readings, cheapest first.
//
// Vowel harmony does most of the work. A Mongolian word's vowels are all back
// (а о у) or all front (э ө ү), with и in either, so "o" and "u" are read as о
// and у in a word with "a", as ө and ү in a word with "e", and both ways in a
// word with neither. The passport standard (MNS 5217:2012) writes ө and ү as
// "u" as well, so in a front word "u" may also be ө. So it may in a name made
// of two words, a front one and a back one: Мөнхбат, "munkhbat". Many people
// type ү as "v" (хүн as "khvn"), which is read as ү where it cannot be в.

/** At most this many readings are returned. */
export const MAX_READINGS = 6;

const BEAM = 16;

type Harmony = 'back' | 'front' | 'front-ö' | 'mixed';
type Option = [text: string, cost: number];

const U: Record<Harmony, Option[]> = {
	back: [['у', 0]],
	front: [
		['ү', 0],
		['ө', 1]
	],
	'front-ö': [
		['ө', 0],
		['ү', 1]
	],
	mixed: [
		['ө', 0],
		['у', 0.5]
	]
};

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'ö', 'ü', 'y']);
const SIMPLE: Record<string, string> = {
	a: 'а',
	b: 'б',
	d: 'д',
	f: 'ф',
	g: 'г',
	h: 'х',
	l: 'л',
	m: 'м',
	n: 'н',
	p: 'п',
	q: 'к',
	r: 'р',
	s: 'с',
	t: 'т',
	w: 'в',
	z: 'з',
	ö: 'ө',
	ü: 'ү',
	'-': '-',
	' ': ' '
};
const DIGRAPHS: Record<string, Option[]> = {
	kh: [['х', 0]],
	sh: [
		['ш', 0],
		['сх', 1.5]
	],
	ch: [['ч', 0]],
	zh: [
		['ж', 0],
		['зх', 1.5]
	],
	ya: [['я', 0]],
	yo: [['ё', 0]],
	yu: [['ю', 0]],
	ye: [['е', 0]],
	yy: [['үү', 0]],
	vv: [
		['үү', 0],
		['вв', 2]
	],
	ii: [
		['ий', 0],
		['ии', 2]
	]
};

const isVowel = (ch: string | undefined) => ch !== undefined && VOWELS.has(ch);
const isConsonant = (ch: string | undefined) =>
	ch !== undefined && /[a-z]/u.test(ch) && !isVowel(ch);

/** The Latin text as lower-case letters people type for Cyrillic, or `null` if it is not that. */
function clean(text: string): string | null {
	let out = '';
	for (const ch of text.normalize('NFC').toLowerCase()) {
		if (ch === 'ö' || ch === 'ü' || /[a-z' -]/u.test(ch)) out += ch;
		else if (/\s/u.test(ch)) out += ' ';
		// Classical romanization, with its FVS digits, is not Cyrillic in Latin letters.
		else if (/[γčšǰē0-9]/u.test(ch)) return null;
		else if (/\p{L}/u.test(ch)) {
			const base = ch.normalize('NFD')[0];
			if (!/[a-z]/u.test(base)) return null;
			out += base;
		}
	}
	out = out.replace(/\s+/gu, ' ').trim();
	return /[a-zöü]/u.test(out) ? out : null;
}

function segments(s: string, harmony: Harmony): Option[][] {
	const front = harmony === 'front' || harmony === 'front-ö';
	const out: Option[][] = [];
	let i = 0;
	while (i < s.length) {
		const ch = s[i];
		const next = s[i + 1];
		const prev = i > 0 ? s[i - 1] : undefined;
		const pair = s.slice(i, i + 2);
		// "tsh" is т then ш, as in Батшугар, or ц then х, as in бяцхан.
		if (pair === 'ts') {
			const h = s[i + 2] === 'h';
			out.push(
				h
					? [
							['тш', 0],
							['цх', 0.5]
						]
					: [
							['ц', 0],
							['тс', 1]
						]
			);
			i += h ? 3 : 2;
			continue;
		}
		// "vvv" is в then үү: цэрвүү, "tservvv".
		if (s.startsWith('vvv', i)) {
			out.push([
				['вүү', 0],
				['үүв', 1]
			]);
			i += 3;
			continue;
		}
		// A long vowel is one vowel twice.
		if (pair === 'uu') {
			out.push(U[harmony].map(([vowel, cost]) => [vowel + vowel, cost]));
			i += 2;
			continue;
		}
		const digraph = DIGRAPHS[pair];
		if (digraph) {
			// "ii" after a consonant is as often ы: алтны, "altnii"; наймыг, "naimiig".
			out.push(pair === 'ii' && isConsonant(prev) ? [...digraph, ['ы', 1]] : digraph);
			i += 2;
			continue;
		}
		if (pair === 'iy' && !isVowel(s[i + 2])) {
			out.push([['ий', 0]]);
			i += 2;
			continue;
		}
		let options: Option[];
		switch (ch) {
			case 'o':
				options = front ? [['ө', 0]] : [['о', 0]];
				break;
			case 'u':
				options = U[harmony];
				break;
			case 'e':
				options = [
					['э', 0],
					['е', 1]
				];
				break;
			case 'i':
				// After a v read as ү, as in гүйх "gvikh", i is й.
				if ((isVowel(prev) && prev !== 'i') || (prev === 'v' && isConsonant(s[i - 2])))
					options = [
						['й', 0],
						['и', 1]
					];
				// The passport standard writes ь as "i": аньс is "anis", авьяас "aviyaas".
				else if (isConsonant(prev) && (next === undefined || next === 'y' || isConsonant(next)))
					options = [
						['и', 0],
						['ь', 1]
					];
				else options = [['и', 0]];
				break;
			case 'y':
				if (isVowel(prev))
					options = [
						['й', 0],
						['и', 1]
					];
				else if (isConsonant(prev))
					options = [
						['ы', 0],
						['ий', 1],
						['и', 2]
					];
				else options = [['й', 0]];
				break;
			case 'v':
				// в between vowels and before most of them; ү between consonants, and before и
				// after one: хүн "khvn", гүйх "gviikh".
				options =
					isVowel(prev) || (isVowel(next) && (next !== 'i' || prev === undefined))
						? [
								['в', 0],
								['ү', 1.5]
							]
						: [
								['ү', 0],
								['в', 1]
							];
				break;
			case 'k':
				options = [
					['к', 0],
					['х', 1.5]
				];
				break;
			case 'c':
				options = [
					['ц', 0],
					['ч', 1]
				];
				break;
			case 'j':
				options = [['ж', 0]];
				break;
			case 'x':
				options = [
					['х', 0],
					['кс', 2]
				];
				break;
			case "'":
				options = [
					['ь', 0],
					['ъ', 1]
				];
				break;
			default: {
				const simple = SIMPLE[ch];
				options = simple === undefined ? [] : [[simple, 0]];
			}
		}
		if (options.length > 0) out.push(options);
		i += 1;
	}
	return out;
}

function harmonies(s: string): [Harmony, number][] {
	const back = s.includes('a');
	const front = /[eöü]/u.test(s) || s.includes('vv') || s.includes('yy');
	const u = s.includes('u');
	const backs: [Harmony, number][] = u
		? [
				['back', 0],
				['mixed', 1]
			]
		: [['back', 0]];
	if (back && !front) return backs;
	const fronts: [Harmony, number][] = u
		? [
				['front', 0],
				['front-ö', 0.75]
			]
		: [['front', 0]];
	if (front && !back) return fronts;
	return [['back', 0], ...fronts.map(([h, p]): [Harmony, number] => [h, p + 0.5])];
}

/**
 * Cyrillic readings of Latin text typed for Mongolian, most likely first.
 * Returns none for text that is not Latin letters, or that is Classical
 * romanization (γ, č, š, ǰ, ē or FVS digits).
 */
export function latinToCyrillic(text: string, limit = MAX_READINGS): string[] {
	const s = clean(text);
	if (s === null || limit < 1) return [];
	const found = new Map<string, number>();
	for (const [harmony, penalty] of harmonies(s)) {
		let beam: Option[] = [['', penalty]];
		for (const options of segments(s, harmony)) {
			beam = beam
				.flatMap(([text, cost]) => options.map(([t, c]): Option => [text + t, cost + c]))
				.sort((a, b) => a[1] - b[1])
				.slice(0, BEAM);
		}
		for (const [text, cost] of beam) {
			if (text !== '' && (found.get(text) ?? Infinity) > cost) found.set(text, cost);
		}
	}
	return [...found]
		.sort((a, b) => a[1] - b[1])
		.slice(0, limit)
		.map(([text]) => text);
}
