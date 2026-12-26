import { describe, expect, it } from 'vitest';
import { DEFAULT_LABELS } from '#lib/bichig/labels.ts';
import Found from '#lib/shelf/Found.svelte';
import Rack from '#lib/shelf/Rack.svelte';
import { renderIn, strayInvisibles, unhyphenated } from '#lib/testing/render.ts';
import { lintLocale, scriptInputLabels } from './script-labels.ts';
import SearchField from './SearchField.svelte';

describe('SearchField', () => {
	it('is a form that sends q to the search page in the page’s language', () => {
		for (const [locale, action, label, placeholder] of [
			['mn-Mong', '/search', 'Хайх үг', 'Үг хайх'],
			['mn-MN', '/mn/search', 'Хайх үг', 'Үг хайх'],
			['en', '/en/search', 'Word to look up', 'Look up a word']
		] as const) {
			const { body } = renderIn(locale, SearchField, { q: 'гэр' });
			expect(body, locale).toContain(`action="${action}" method="get"`);
			expect(body, locale).toContain('role="search"');
			expect(body, locale).toContain(`>${label}</label>`);
			expect(body, locale).toContain(`placeholder="${placeholder}"`);
			expect(body, locale).toContain('value="гэр"');
			expect(body, locale).toContain('type="submit"');
		}
	});

	it('has no combobox and no bichig keyboard until the script runs', () => {
		const { body } = renderIn('en', SearchField, {});
		for (const later of ['role="combobox"', 'role="listbox"', '<dialog', 'aria-expanded'])
			expect(body).not.toContain(later);
	});
});

describe('words on a shelf', () => {
	const saya = { id: 31911, bichig: 'ᠰᠠᠶ\u180Bᠢ', roman: 'say1i', caption: 'сая', under: 'дөнгөж' };

	it.each([
		['mn-Mong', '/w/31911'],
		['mn-MN', '/mn/w/31911'],
		['en', '/en/w/31911']
	] as const)('lead to their entries, named by their Cyrillic, in %s', (locale, href) => {
		for (const body of [
			renderIn(locale, Rack, { words: [saya] }).body,
			renderIn(locale, Found, { words: [saya] }).body
		].map(unhyphenated)) {
			expect(body).toContain(`href="${href}"`);
			expect(body).toMatch(/lang="mn-Cyrl">сая</);
			expect(body).toContain('дөнгөж');
			expect(body).toMatch(/<span class="[^"]*" aria-hidden="true"><span class="spelling mongol/);
			expect(strayInvisibles(body)).toEqual([]);
		}
	});

	it('shows the romanization across, never beside the script on the bichig site', () => {
		expect(renderIn('en', Found, { words: [saya] }).body).toContain('say1i');
		expect(renderIn('mn-Mong', Found, { words: [saya] }).body).not.toContain('say1i');
	});
});

describe('ScriptInput’s words', () => {
	it('are the page’s language: bichig on the bichig site, its accessible names Cyrillic', () => {
		const en = scriptInputLabels('en');
		expect(en.romanHint).toBe(DEFAULT_LABELS.romanHint);
		expect(en.helperKey?.('γ')).toBe(DEFAULT_LABELS.helperKey('γ'));
		expect(en.helperKey?.('1')).toBe(DEFAULT_LABELS.helperKey('1'));
		expect(en.helperKey?.('-')).toBe(DEFAULT_LABELS.helperKey('-'));
		expect(en.romanError?.('x', 3)).toBe(DEFAULT_LABELS.romanError('x', 3));
		expect(en.provenance).toEqual(DEFAULT_LABELS.provenance);
		expect(en.draftUse?.('aγula')).toBe(DEFAULT_LABELS.draftUse('aγula'));
		expect(en.verbForm).toBe(DEFAULT_LABELS.verbForm);
		expect(scriptInputLabels('mn-MN').provenance?.harvested).toBe('магадлалтай бичлэг');
		expect(scriptInputLabels('mn-MN').label).toBe('Монгол бичгээр');
		const bi = scriptInputLabels('mn-Mong');
		expect(bi.label).toMatch(/^[\u1800-\u18AF]/u);
		expect(bi.romanHint).toMatch(/[\u1800-\u18AF]/u);
		expect(bi.modeGroup).toBe(scriptInputLabels('mn-MN').modeGroup);
		expect(bi.erase).toBe(scriptInputLabels('mn-MN').erase);
		expect(scriptInputLabels('mn-Mong').helperKey?.('-')).toBe(
			scriptInputLabels('mn-MN').helperKey?.('-')
		);
		expect(scriptInputLabels('mn-MN').helperKey?.('2')).toBe('2 оруулах: хувилбар сонгогч FVS2');
		expect([lintLocale('en'), lintLocale('mn-MN'), lintLocale('mn-Mong')]).toEqual([
			'en',
			'mn',
			'mn'
		]);
	});
});
