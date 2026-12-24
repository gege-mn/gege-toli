import { describe, expect, it } from 'vitest';
import { foldLoose } from './fold.ts';
import { latinToCyrillic, MAX_READINGS } from './latin.ts';
import { loadWords } from './test/words.ts';

const first = (q: string) => latinToCyrillic(q)[0];

describe('latinToCyrillic', () => {
	it('reads plain letters one for one', () => {
		expect(first('baatar')).toBe('баатар');
		expect(first('nom')).toBe('ном');
		expect(first('Sain')).toBe('сайн');
		expect(first('tsagaan')).toBe('цагаан');
	});

	it('reads kh, h and x as х', () => {
		expect(first('khaan')).toBe('хаан');
		expect(first('haan')).toBe('хаан');
		expect(first('xaan')).toBe('хаан');
		expect(first('KHAAN')).toBe('хаан');
	});

	it('reads ts, ch, sh, zh and j', () => {
		expect(first('tsetseg')).toBe('цэцэг');
		expect(first('chamaig')).toBe('чамайг');
		expect(first('shine')).toBe('шинэ');
		expect(first('jil')).toBe('жил');
		expect(first('zhil')).toBe('жил');
	});

	it('reads "tsh" as т and ш, and also as ц and х', () => {
		expect(first('batshugar')).toBe('батшугар');
		expect(latinToCyrillic('byatshan')).toContain('бяцхан');
	});

	it('reads ya, yo, yu, ye as one letter', () => {
		expect(first('yaduu')).toBe('ядуу');
		expect(first('yos')).toBe('ёс');
		expect(first('yum')).toBe('юм');
		expect(first('yes')).toBe('ес');
		expect(first('bayar')).toBe('баяр');
	});

	it('follows vowel harmony for o and u', () => {
		expect(first('ger')).toBe('гэр');
		expect(first('ondor')).toBe('ондор');
		expect(latinToCyrillic('ondor')).toContain('өндөр');
		expect(first('khoner')).toBe('хөнэр');
		expect(first('uder')).toBe('үдэр');
		expect(first('ulaan')).toBe('улаан');
	});

	it('keeps a word in one harmony', () => {
		for (const r of latinToCyrillic('ondor')) expect(r).not.toMatch(/о.*ө|ө.*о/u);
	});

	it('takes ö and ü as typed', () => {
		expect(first('öndör')).toBe('өндөр');
		expect(first('üg')).toBe('үг');
		expect(first('nüden')).toBe('нүдэн');
	});

	it('reads the passport spelling of ө and ү as u', () => {
		expect(latinToCyrillic('munkh')).toContain('мөнх');
		expect(latinToCyrillic('bukhurkhuu')).toContain('бөхөрхөө');
	});

	it('reads a ө beside back vowels in a name made of two words', () => {
		expect(first('munkhbat')).toBe('мунхбат');
		expect(latinToCyrillic('munkhbat')).toContain('мөнхбат');
		expect(latinToCyrillic('batmunkh')).toContain('батмөнх');
		expect(latinToCyrillic('tumurbaatar')).toContain('төмөрбаатар');
		expect(latinToCyrillic('munkhtuyaa')).toContain('мөнхтуяа');
	});

	it('reads "uu" as one long vowel', () => {
		expect(latinToCyrillic('batsuuri')).toContain('батсуурь');
		expect(latinToCyrillic('suuder').some((r) => /[уүө]{2}/u.test(r) && !/(.)\1/u.test(r))).toBe(
			false
		);
	});

	it('reads v as ү where it cannot be в', () => {
		expect(first('khvn')).toBe('хүн');
		expect(first('bvv')).toBe('бүү');
		expect(first('gvikh')).toBe('гүйх');
		expect(first('tservvv')).toBe('цэрвүү');
		expect(first('avah')).toBe('авах');
		expect(first('vandan')).toBe('вандан');
	});

	it('reads i after a vowel as й, and y after a consonant as ы', () => {
		expect(first('bai')).toBe('бай');
		expect(first('ulsyn')).toBe('улсын');
		expect(latinToCyrillic('altnii')).toContain('алтны');
		expect(latinToCyrillic('naimiig')).toContain('наймыг');
	});

	it('offers ь where the passport writes "i"', () => {
		expect(latinToCyrillic('anis')).toContain('аньс');
		expect(latinToCyrillic('aviyaas')).toContain('авьяас');
		expect(latinToCyrillic('mori')).toContain('морь');
	});

	it('ignores punctuation and keeps spaces and hyphens', () => {
		expect(first('baatar!')).toBe('баатар');
		expect(first('"nom"')).toBe('ном');
		expect(first('bain-a')).toBe('байн-а');
		expect(first('ulaan  baatar')).toBe('улаан баатар');
	});

	it('strips accents other than ö and ü', () => {
		expect(first('bátar')).toBe('батар');
	});

	it('reads nothing into classical romanization or other scripts', () => {
		for (const q of [
			'baγatur',
			'čimai',
			'šine',
			'ǰil',
			'nay1ma',
			'aērobik',
			'гэр',
			'ᠭᠡᠷ',
			'abc日本'
		]) {
			expect(latinToCyrillic(q)).toEqual([]);
		}
	});

	it('reads nothing into empty text or text without letters', () => {
		for (const q of ['', ' ', '\t', '-', "'", '?!', '...']) expect(latinToCyrillic(q)).toEqual([]);
	});

	it('returns distinct readings, at most the limit', () => {
		for (const q of ['tsetseg', 'uuruu', 'oyuu', 'chuluu', 'khvvkhed', 'yy', 'iiiiiiii']) {
			const r = latinToCyrillic(q);
			expect(r.length).toBeLessThanOrEqual(MAX_READINGS);
			expect(new Set(r).size).toBe(r.length);
		}
		expect(latinToCyrillic('tsetseg', 2)).toHaveLength(2);
		expect(latinToCyrillic('tsetseg', 0)).toEqual([]);
	});

	it('stays bounded and quick on long, ambiguous text', () => {
		const q = 'vuoiyetsshkh'.repeat(6);
		const start = performance.now();
		const r = latinToCyrillic(q);
		expect(performance.now() - start).toBeLessThan(200);
		expect(r.length).toBeGreaterThan(0);
		expect(r.length).toBeLessThanOrEqual(MAX_READINGS);
	});
});

// Each headword in the data, written in Latin letters three common ways, must
// come back among its readings, letter for letter or loosely (which is how
// search matches it).
const PASSPORT: Record<string, string> = {
	а: 'a',
	б: 'b',
	в: 'v',
	г: 'g',
	д: 'd',
	е: 'ye',
	ё: 'yo',
	ж: 'j',
	з: 'z',
	и: 'i',
	й: 'i',
	к: 'k',
	л: 'l',
	м: 'm',
	н: 'n',
	о: 'o',
	ө: 'u',
	п: 'p',
	р: 'r',
	с: 's',
	т: 't',
	у: 'u',
	ү: 'u',
	ф: 'f',
	х: 'kh',
	ц: 'ts',
	ч: 'ch',
	ш: 'sh',
	щ: 'sh',
	ъ: 'i',
	ы: 'y',
	ь: 'i',
	э: 'e',
	ю: 'yu',
	я: 'ya'
};
const STYLES: [string, Record<string, string>, number][] = [
	['passport (MNS 5217)', PASSPORT, 0.98],
	['casual: ө o, х h', { ...PASSPORT, ө: 'o', х: 'h', ы: 'ii', ь: '', ъ: '' }, 0.99],
	['ү as v', { ...PASSPORT, ө: 'o', ү: 'v', х: 'h', ь: '', ъ: '' }, 0.99]
];

describe('latinToCyrillic over the data', () => {
	const headwords = loadWords()
		.filter((w) => w.status !== 'rejected')
		.map((w) => w.cyrillic[0]);

	it.each(STYLES)('finds headwords typed the %s way', (_, table, share) => {
		let found = 0;
		for (const c of headwords) {
			const latin = [...c.toLowerCase()].map((ch) => table[ch] ?? ch).join('');
			const loose = foldLoose(c);
			if (latinToCyrillic(latin).some((r) => r === c || foldLoose(r) === loose)) found++;
		}
		expect(found / headwords.length).toBeGreaterThanOrEqual(share);
	});
});
