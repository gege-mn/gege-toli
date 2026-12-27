import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { normalizePart, SETUP_PARTS } from '../../contributors.ts';
import { nameValues, readName } from './names.ts';

const BAYAR = toScript('bayar');
const DORJI = toScript('dorji');
const ZWSP = String.fromCodePoint(0x200b);

describe('normalizePart', () => {
	it('trims, joins spaces and capitalizes Cyrillic and Latin parts', () => {
		expect(normalizePart('cyrillic', '  бАЯР ')).toBe('Баяр');
		expect(normalizePart('cyrillic', 'бат - эрдэнэ')).toBe('Бат-Эрдэнэ');
		expect(normalizePart('cyrillic', 'өлзий')).toBe('Өлзий');
		expect(normalizePart('cyrillic', `үүрийн${String.fromCodePoint(0x2010)}гэрэл`)).toBe(
			'Үүрийн-Гэрэл'
		);
		expect(normalizePart('latin', ' bat   erdene ')).toBe('Bat Erdene');
		expect(normalizePart('latin', "o'NEIL-smith")).toBe("O'neil-Smith");
		expect(normalizePart('bichig', ` ${BAYAR} `)).toBe(BAYAR);
	});

	it('composes and drops what pasting brings along', () => {
		const decomposed = 'Ани' + String.fromCodePoint(0x0438, 0x0306);
		expect(normalizePart('cyrillic', decomposed)).toBe('Аний');
		expect(normalizePart('bichig', BAYAR + ZWSP)).toBe(BAYAR);
		expect(normalizePart('latin', undefined)).toBe('');
		expect(normalizePart('latin', 5)).toBe('');
	});
});

describe('readName', () => {
	it('reads a name in all three scripts, in the canonical order', () => {
		const form = new FormData();
		form.set('latin.father', 'dorj');
		form.set('latin.given', 'bayar');
		form.set('cyrillic.given', 'баяр');
		form.set('cyrillic.father', 'дорж');
		form.set('bichig.given', BAYAR);
		form.set('bichig.father', DORJI);
		const result = readName(form);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(JSON.stringify(result.name)).toBe(
			JSON.stringify({
				bichig: { given: BAYAR, father: DORJI },
				cyrillic: { given: 'Баяр', father: 'Дорж' },
				latin: { given: 'Bayar', father: 'Dorj' }
			})
		);
		expect(nameValues(result.name)).toEqual(result.values);
	});

	it('takes bichig alone, with a middle, a father’s and a family name', () => {
		const result = readName({
			'bichig.given': BAYAR,
			'bichig.middle': BAYAR,
			'bichig.father': DORJI,
			'bichig.family': DORJI
		});
		expect(result).toMatchObject({ ok: true });
		if (result.ok)
			expect(Object.keys(result.name.bichig)).toEqual(['given', 'middle', 'father', 'family']);
	});

	it('requires the bichig name, its given name and a father’s or family name', () => {
		expect(readName({ 'cyrillic.given': 'Баяр', 'cyrillic.father': 'Дорж' })).toMatchObject({
			ok: false,
			errors: [
				{ code: 'missing', field: 'bichig.given' },
				{ code: 'father-or-family', script: 'bichig' },
				{ code: 'parts-differ' }
			]
		});
		expect(readName({ 'bichig.father': DORJI })).toMatchObject({
			ok: false,
			errors: [{ code: 'missing', field: 'bichig.given' }]
		});
		expect(readName({ 'bichig.given': BAYAR, 'bichig.middle': BAYAR })).toMatchObject({
			ok: false,
			errors: [{ code: 'father-or-family', script: 'bichig' }]
		});
	});

	it('passes over the parts a form does not ask for, and then needs the father’s name', () => {
		const input = {
			'bichig.given': BAYAR,
			'bichig.father': DORJI,
			'bichig.family': DORJI,
			'cyrillic.given': 'Баяр',
			'cyrillic.father': 'Дорж',
			'cyrillic.middle': 'Энх'
		};
		expect(readName(input, SETUP_PARTS)).toMatchObject({
			ok: true,
			name: {
				bichig: { given: BAYAR, father: DORJI },
				cyrillic: { given: 'Баяр', father: 'Дорж' }
			},
			values: { 'bichig.family': '', 'cyrillic.middle': '' }
		});
		expect(readName({ ...input, 'bichig.father': '' }, SETUP_PARTS)).toMatchObject({
			ok: false,
			errors: [{ code: 'missing', field: 'bichig.father' }, { code: 'parts-differ' }]
		});
	});

	it('wants the same parts in every script given', () => {
		const result = readName({
			'bichig.given': BAYAR,
			'bichig.father': DORJI,
			'latin.given': 'Bayar',
			'latin.family': 'Dorj'
		});
		expect(result).toMatchObject({ ok: false, errors: [{ code: 'parts-differ' }] });
	});

	it('says which part is not written in its script, or too long', () => {
		const result = readName({
			'bichig.given': 'bayar',
			'bichig.father': DORJI,
			'cyrillic.given': 'Bayar',
			'cyrillic.father': 'Бат эрдэнэ',
			'latin.given': 'Bayar',
			'latin.father': 'D'.repeat(41)
		});
		expect(result).toMatchObject({
			ok: false,
			errors: [
				{ code: 'script', field: 'bichig.given' },
				{ code: 'script', field: 'cyrillic.given' },
				{ code: 'script', field: 'cyrillic.father' },
				{ code: 'too-long', field: 'latin.father' }
			]
		});
		if (!result.ok) expect(result.values['cyrillic.father']).toBe('Бат Эрдэнэ');
	});

	it('ignores fields it does not know', () => {
		expect(
			readName({ 'bichig.given': BAYAR, 'bichig.father': DORJI, 'bichig.nick': 'x', email: 'x' })
		).toMatchObject({ ok: true });
	});
});

describe('nameValues', () => {
	it('is empty for a person without a name', () => {
		expect(Object.values(nameValues(null)).every((v) => v === '')).toBe(true);
	});
});
