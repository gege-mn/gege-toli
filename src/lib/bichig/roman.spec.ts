import { describe, expect, it } from 'vitest';
import { insertAt, parseRoman, romanizable, romanize, toScript } from './roman';

describe('parseRoman', () => {
	it('turns romanization into script', () => {
		expect(parseRoman('aγula')).toEqual({ ok: true, script: toScript('aγula') });
		expect(parseRoman('agula')).toEqual(parseRoman('aγula'));
	});

	it('writes the connector and the selectors', () => {
		const r = parseRoman('nay1ma-yin');
		expect(r.ok && [...r.script].map((c) => c.codePointAt(0))).toEqual([
			0x1828, 0x1820, 0x1836, 0x180b, 0x182e, 0x1820, 0x180e, 0x1836, 0x1822, 0x1828
		]);
	});

	it('says where it stopped', () => {
		expect(parseRoman('aqx')).toEqual({ ok: false, offset: 2, char: 'x' });
		expect(parseRoman('lham;')).toEqual({ ok: false, offset: 4, char: ';' });
	});

	it('writes the letters of names and loanwords, and phrases', () => {
		const cps = (roman: string) => [...toScript(roman)].map((c) => c.codePointAt(0));
		expect(cps('lham')).toEqual([0x1840, 0x1820, 0x182e]);
		expect(cps('l.ham')).toEqual([0x182f, 0x183e, 0x1820, 0x182e]);
		expect(cps('khoh')).toEqual([0x183b, 0x1823, 0x183e]);
		expect(cps('žoḳi')).toEqual([0x183f, 0x1823, 0x183a, 0x1822]);
		expect(cps('a, a a')).toEqual([0x1820, 0x1802, 0x20, 0x1820, 0x20, 0x1820]);
	});
});

describe('romanize', () => {
	const roundTrip = (roman: string) => {
		const script = toScript(roman);
		const back = romanize(script);
		expect(back).not.toBeNull();
		expect(toScript(back ?? '')).toBe(script);
		return back;
	};

	it('reads by vowel harmony', () => {
		expect(roundTrip('aγula')).toBe('aγula');
		expect(roundTrip('ger')).toBe('ger');
		expect(roundTrip('qar-a')).toBe('qar-a');
		expect(roundTrip('kümün')).toBe('kümün');
	});

	it('keeps selectors, connectors and loan letters', () => {
		expect(roundTrip('nay1ma')).toBe('nay1ma');
		expect(roundTrip('aγula-yin')).toBe('aγula-yin');
		expect(roundTrip('khirill')).toBe('khirill');
		expect(roundTrip('ǰiši')).toBe('ǰiši');
		expect(roundTrip('š.i')).toBe('š.i');
	});

	it('reads each word of a phrase by its own harmony', () => {
		expect(roundTrip('kiǰaγar ügei')).toBe('qiǰaγar ügei');
		expect(roundTrip('mongγul bangkhi')).toBe('mongγul bangkhi');
	});

	it('keeps the letters of names apart', () => {
		expect(roundTrip('lhaγbasü1rüng')).toBe('lhaγbasü1rüng');
		expect(roundTrip('al.hamdu')).toBe('al.hamdu');
		expect(roundTrip('ek.hem')).toBe('ek.hem');
	});

	it('keeps NA GA apart from ANG', () => {
		const back = roundTrip('eǰen.güiregsen');
		expect(back).toBe('eǰen.güiregsen');
		expect(roundTrip('mongγol')).toBe('mongγol');
	});

	it('has none for what the romanization cannot write', () => {
		expect(romanize('')).toBe('');
		expect(romanize('᠐')).toBeNull();
		expect(romanize(toScript('nom') + '\u202F' + toScript('un'))).toBeNull();
		expect(romanize('ᡃ')).toBeNull();
		expect(romanizable('ᠠ')).toBe(true);
		expect(romanizable('\u180E')).toBe(true);
		expect(romanizable('᠐')).toBe(false);
	});
});

describe('insertAt', () => {
	it('replaces the selection and puts the caret after', () => {
		expect(insertAt('aula', 1, 1, 'γ')).toEqual({ text: 'aγula', caret: 2 });
		expect(insertAt('axxla', 1, 3, 'γu')).toEqual({ text: 'aγula', caret: 3 });
	});

	it('clamps a stale selection', () => {
		expect(insertAt('ab', 5, 9, 'ü')).toEqual({ text: 'abü', caret: 3 });
		expect(insertAt('ab', 2, 0, 'ü')).toEqual({ text: 'abü', caret: 3 });
	});
});
