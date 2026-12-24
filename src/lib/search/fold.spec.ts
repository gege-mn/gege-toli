import { describe, expect, it } from 'vitest';
import { toScript } from '../bichig/roman.ts';
import {
	capQuery,
	classify,
	exactBichig,
	foldBichig,
	foldCyrillic,
	foldLoose,
	foldRoman,
	MAX_QUERY
} from './fold.ts';
import { loadWords } from './test/words.ts';

const MVS = String.fromCodePoint(0x180e);
const NNBSP = String.fromCodePoint(0x202f);
const FVS1 = String.fromCodePoint(0x180b);
const FVS2 = String.fromCodePoint(0x180c);
const FVS3 = String.fromCodePoint(0x180d);
const FVS4 = String.fromCodePoint(0x180f);
const ZWJ = String.fromCodePoint(0x200d);
const ZWNJ = String.fromCodePoint(0x200c);
const NIRUGU = String.fromCodePoint(0x180a);
const CONTROLS = /[\u180B-\u180F\u200B-\u200D\u202F]/u;

const words = loadWords();
const byId = new Map(words.map((w) => [w.id, w]));
const entry = (id: number) => {
	const w = byId.get(id);
	if (!w) throw new Error(`no entry ${id}`);
	return w;
};

describe('classify', () => {
	it('names the script of a query', () => {
		expect(classify('гэр')).toBe('cyrillic');
		expect(classify('ГЭР')).toBe('cyrillic');
		expect(classify('ger')).toBe('latin');
		expect(classify('baγatur')).toBe('latin');
		expect(classify('čimay1i')).toBe('latin');
		expect(classify('Öndör')).toBe('latin');
		expect(classify(toScript('ger'))).toBe('bichig');
	});

	it('takes bichig over anything mixed with it, and Cyrillic over Latin', () => {
		expect(classify(`ger ${toScript('ger')}`)).toBe('bichig');
		expect(classify('гэр ger')).toBe('cyrillic');
		expect(classify(MVS + 'ger')).toBe('latin');
		expect(classify(MVS + FVS1)).toBeNull();
	});

	it('finds no script in text without letters', () => {
		for (const q of ['', '   ', '\t\n', '123', '"*()', '--', NNBSP, ZWJ, '😀']) {
			expect(classify(q)).toBeNull();
		}
	});
});

describe('foldCyrillic', () => {
	it('lowercases and keeps only the letters', () => {
		expect(foldCyrillic('  Гэр-ээ! ')).toBe('гэрээ');
		expect(foldCyrillic('ӨВӨЛ')).toBe('өвөл');
		expect(foldCyrillic('Ёс')).toBe('ёс');
		expect(foldCyrillic('ну 123 ? «»')).toBe('ну');
	});

	it('composes й and ё from a letter and a combining mark', () => {
		expect(foldCyrillic('й')).toBe('й');
		expect(foldCyrillic('ёс')).toBe('ёс');
	});

	it('reads Latin look-alikes in a Cyrillic word as Cyrillic', () => {
		expect(foldCyrillic('aймaг')).toBe('аймаг');
		expect(foldCyrillic('Hохой')).toBe('нохой');
		expect(foldCyrillic('мɵнх')).toBe('мөнх');
		expect(foldCyrillic('хұн')).toBe('хүн');
	});

	it('changes nothing in a word, and drops the capitals, spaces and marks of names and phrases', () => {
		for (const w of words) {
			for (const c of w.cyrillic) {
				if (/^[а-яёөү]+$/u.test(c)) expect(foldCyrillic(c)).toBe(c);
			}
		}
		expect(foldCyrillic('Баян-Өлгий')).toBe('баянөлгий');
		expect(foldCyrillic('Улсын Их Хурал')).toBe('улсыниххурал');
	});
});

describe('foldLoose', () => {
	it('folds ө, ү, й and drops ъ and ь', () => {
		expect(foldLoose('өвөл')).toBe('овол');
		expect(foldLoose('хүн')).toBe('хун');
		expect(foldLoose('сайн')).toBe('саин');
		expect(foldLoose('аньс')).toBe('анс');
		expect(foldLoose('объект')).toBe('обект');
		expect(foldLoose('Өндөр')).toBe('ондор');
	});

	it('keeps е, э and ё apart', () => {
		expect(foldLoose('ес')).not.toBe(foldLoose('эс'));
		expect(foldLoose('ёс')).toBe('ёс');
	});

	it('makes words that differ by ө and о meet', () => {
		expect(foldLoose(entry(3448).cyrillic[0])).toBe(foldLoose(entry(6355).cyrillic[0]));
	});
});

describe('foldRoman', () => {
	it('makes γ and g, q and k one letter', () => {
		expect(foldRoman('γer')).toBe(foldRoman('ger'));
		expect(foldRoman('qaγan')).toBe(foldRoman('kagan'));
		expect(foldRoman('qaγan')).toBe('kagan');
	});

	it('folds ǰ, č, š, ö, ü, ē and the ASCII spellings', () => {
		expect(foldRoman('ǰiluγu')).toBe('jilugu');
		expect(foldRoman('čečeg')).toBe('ceceg');
		expect(foldRoman('šine')).toBe('sine');
		expect(foldRoman('shine')).toBe('sine');
		expect(foldRoman('chimai')).toBe(foldRoman('čimai'));
		expect(foldRoman('baghatur')).toBe(foldRoman('baγatur'));
		expect(foldRoman('Öndür')).toBe('ondur');
		expect(foldRoman('aērobikh')).toBe('aerobikh');
	});

	it('reads the letters of loanwords and of English without their marks', () => {
		expect(foldRoman('žuurnal')).toBe('zuurnal');
		expect(foldRoman('ḳino')).toBe('kino');
		expect(foldRoman("Côte d'Ivoire")).toBe('cotediwoire');
	});

	it('drops FVS digits, hyphens and every other mark', () => {
		expect(foldRoman('čimay1i')).toBe('cimayi');
		expect(foldRoman('čima-yi')).toBe('cimayi');
		expect(foldRoman('nai3ma-duγar')).toBe('naimadugar');
		expect(foldRoman("a'b c.d=e_f")).toBe('abcdef');
		expect(foldRoman('  BAIN-A ')).toBe('baina');
	});

	it('leaves only a to z for every romanization in the data', () => {
		for (const w of words) {
			expect(foldRoman(w.roman)).toMatch(/^[a-z]+$/u);
			for (const m of w.misspellings ?? []) expect(foldRoman(m.roman)).toMatch(/^[a-z]+$/u);
		}
	});
});

describe('exactBichig', () => {
	const nom = toScript('nom');
	const un = toScript('un');

	it('keeps FVS and MVS as they are', () => {
		const w = entry(46540);
		expect(exactBichig(w.bichig)).toBe(w.bichig);
		expect(exactBichig(toScript('bain-a'))).toBe(toScript('bain-a'));
	});

	it('reads the legacy connector NNBSP as MVS', () => {
		expect(exactBichig(nom + NNBSP + un)).toBe(nom + MVS + un);
	});

	it('reads a space between two letters as MVS, and drops other space', () => {
		expect(exactBichig(nom + ' ' + un)).toBe(nom + MVS + un);
		expect(exactBichig(` ${nom}  `)).toBe(nom);
	});

	it('drops zero-width characters, punctuation and other scripts', () => {
		expect(exactBichig(nom + ZWJ + un)).toBe(nom + un);
		expect(exactBichig(ZWNJ + nom + '\u200B')).toBe(nom);
		expect(exactBichig(nom + '᠃᠂')).toBe(nom);
		expect(exactBichig(`${nom}abc гэр`)).toBe(nom);
	});

	it('keeps nirugu and Mongolian digits', () => {
		expect(exactBichig(nom + NIRUGU)).toBe(nom + NIRUGU);
		expect(exactBichig('᠑᠒')).toBe('᠑᠒');
	});

	it('changes nothing in a word, and joins a phrase the way it is typed', () => {
		for (const w of words) {
			if (/^[\u180B-\u180F\u1820-\u18AA]+$/u.test(w.bichig)) {
				expect(exactBichig(w.bichig)).toBe(w.bichig);
			}
		}
		expect(exactBichig(toScript('mongγol-un yeke qural'))).toBe(
			exactBichig(toScript('mongγol-un-yeke-qural'))
		);
	});
});

describe('foldBichig', () => {
	it('folds away every FVS, MVS and NNBSP', () => {
		const base = toScript('naima');
		for (const fvs of [FVS1, FVS2, FVS3, FVS4]) {
			expect(foldBichig(toScript('nai') + fvs + toScript('ma'))).toBe(base);
		}
		expect(foldBichig(toScript('nai-ma'))).toBe(base);
		expect(foldBichig(toScript('nai') + NNBSP + toScript('ma'))).toBe(base);
	});

	it('makes FVS and MVS spellings of one word meet', () => {
		const w = entry(46540);
		const folded = foldBichig(w.bichig);
		for (const roman of ['čimayi', 'čima-yi', 'čimay2i', 'čimay1i']) {
			expect(foldBichig(toScript(roman))).toBe(folded);
		}
	});

	it('leaves no control character in any entry or misspelling', () => {
		for (const w of words) {
			expect(foldBichig(w.bichig)).not.toMatch(CONTROLS);
			expect(foldBichig(w.bichig).length).toBeGreaterThan(0);
			for (const m of w.misspellings ?? []) expect(foldBichig(m.bichig)).not.toMatch(CONTROLS);
		}
	});
});

describe('capQuery', () => {
	it('cuts a long query at MAX_QUERY characters', () => {
		expect([...capQuery('а'.repeat(10_000))]).toHaveLength(MAX_QUERY);
		expect(capQuery('гэр')).toBe('гэр');
	});

	it('leaves every entry whole, in each of its spellings', () => {
		for (const w of words) {
			for (const form of [...w.cyrillic, w.bichig, w.roman, w.en ?? '']) {
				expect(capQuery(form)).toBe(form);
			}
		}
	});

	it('counts characters, not UTF-16 units', () => {
		const q = '😀'.repeat(MAX_QUERY + 5);
		expect([...capQuery(q)]).toHaveLength(MAX_QUERY);
		expect(capQuery(q)).toBe('😀'.repeat(MAX_QUERY));
	});
});
