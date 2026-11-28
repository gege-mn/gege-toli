import { describe, expect, it } from 'vitest';
import { DEFAULT_LABELS } from '#lib/bichig/labels.ts';
import { renderIn, snippet, strayInvisibles } from '#lib/testing/render.ts';
import EntryItem from './EntryItem.svelte';
import EntryList from './EntryList.svelte';
import Examples from './Examples.svelte';
import { lintLocale, scriptInputLabels } from './script-labels.ts';
import SearchBox from './SearchBox.svelte';

const saya = { id: 31911, bichig: 'ᠰᠠᠶ\u180Bᠢ', roman: 'say1i', cyrillic: ['сая'] };

describe('SearchBox', () => {
	it('is a form that sends q to the search page in the page’s language', () => {
		for (const [locale, action, label] of [
			['mn-Mong', '/search', 'Хайх үг'],
			['mn-MN', '/mn/search', 'Хайх үг'],
			['en', '/en/search', 'Word to look up']
		] as const) {
			const { body } = renderIn(locale, SearchBox, { q: 'гэр', size: 'lg' });
			expect(body, locale).toContain(`action="${action}" method="get"`);
			expect(body, locale).toContain('role="search"');
			expect(body, locale).toMatch(/<label class="vh" for="([^"]+)">/);
			expect(body, locale).toContain(`>${label}</label>`);
			expect(body, locale).toContain('type="search"');
			expect(body, locale).toContain('value="гэр"');
			expect(body, locale).toContain('type="submit"');
		}
	});

	it('renders no combobox and no bichig keyboard until the script runs', () => {
		const { body } = renderIn('en', SearchBox, {});
		expect(body).not.toContain('role="combobox"');
		expect(body).not.toContain('role="listbox"');
		expect(body).not.toContain('<dialog');
		expect(body).not.toContain('aria-expanded');
	});

	it('names its search button in Cyrillic on the bichig site, where it is an icon', () => {
		const { body } = renderIn('mn-Mong', SearchBox, {});
		expect(body).toContain('aria-label="Хайх"');
		expect(body).toMatch(/class="search md v/);
		const en = renderIn('en', SearchBox, {}).body;
		expect(en).toContain('Search');
		expect(en).not.toContain('icon-only go');
	});
});

describe('EntryItem', () => {
	it('shows the bichig, Cyrillic, romanization and status, and leads to the entry', () => {
		for (const [locale, prefix, status] of [
			['mn-Mong', '', 'Хянасан'],
			['mn-MN', '/mn', 'Хянасан'],
			['en', '/en', 'Proposed']
		] as const) {
			const entry = { ...saya, id: 26027, status: 'proposed' as const };
			const { body } = renderIn(locale, EntryItem, { entry });
			expect(body, locale).toContain(`href="${prefix}/w/26027"`);
			expect(body, locale).toContain('lang="mn-Mong"');
			expect(body, locale).toMatch(/<span class="cyrillic[^"]*" lang="mn-Cyrl">сая<\/span>/);
			// On the bichig site the romanization is read out, not shown.
			const roman = locale === 'mn-Mong' ? 'vh' : 'roman[^"]*';
			expect(body, locale).toMatch(
				new RegExp(`<span class="${roman}" lang="mn-Latn">say1i</span>`)
			);
			expect(body, locale).toContain(status);
			expect(body, locale).toMatch(/<span class="script[^"]*" aria-hidden="true">/);
			expect(strayInvisibles(body), locale).toEqual([]);
		}
	});

	it('marks a rejected entry and leads to its replacement', () => {
		const entry = { ...saya, status: 'rejected' as const, replacedBy: 31916 };
		const { body } = renderIn('en', EntryItem, { entry });
		expect(body).toMatch(/class="entry rejected/);
		expect(body).toContain('Rejected');
		expect(body).toContain('<a class="replaced');
		expect(body).toContain('href="/en/w/31916"');
		expect(body).toContain('Replaced by');
		const v = renderIn('mn-Mong', EntryItem, { entry }).body;
		expect(v).toContain('<span class="vh" lang="mn-Cyrl">Оронд нь орсон үг</span>');
	});
});

describe('EntryList', () => {
	it('names its list, puts its line on top, and lays out across or in columns', () => {
		const props = {
			label: 'Matches',
			head: snippet('<span>3 found</span>'),
			children: snippet('<li>сая</li>')
		};
		const en = renderIn('en', EntryList, props).body;
		expect(en).toMatch(/class="entry-list h plain/);
		expect(en).toContain('<ul aria-label="Matches"');
		expect(en.indexOf('3 found')).toBeLessThan(en.indexOf('<li>сая</li>'));
		const v = renderIn('mn-Mong', EntryList, { ...props, tone: 'accent' as const }).body;
		expect(v).toMatch(/class="entry-list v accent/);
		expect(renderIn('en', EntryList, { ...props, head: undefined }).body).not.toContain(
			'class="head'
		);
	});
});

describe('Examples', () => {
	it('links a search in each script', () => {
		const { body } = renderIn('mn-MN', Examples, {});
		expect(body).toContain('Жишээ нь');
		for (const q of ['гэр', 'baatar', 'qaγan', 'ᠮᠣᠩᠭᠤᠯ']) {
			expect(body).toContain(`href="/mn/search?q=${encodeURIComponent(q)}"`);
		}
		const v = renderIn('mn-Mong', Examples, {}).body;
		expect(v).toContain('<span class="vh" lang="mn-Cyrl">Жишээ нь</span>');
		expect(v).toContain('<span class="vh" lang="mn-Cyrl">монгол</span>');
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
		expect(en.previewAlt?.('aγula')).toBe(DEFAULT_LABELS.previewAlt('aγula'));
		expect(en.provenance).toEqual(DEFAULT_LABELS.provenance);
		expect(en.draftUse?.('aγula')).toBe(DEFAULT_LABELS.draftUse('aγula'));
		expect(en.verbForm).toBe(DEFAULT_LABELS.verbForm);
		expect(scriptInputLabels('mn-MN').provenance?.harvested).toBe('магадлалтай бичлэг');
		expect(scriptInputLabels('mn-MN').label).toBe('Монгол бичгээр');
		const bi = scriptInputLabels('mn-Mong');
		expect(bi.label).toMatch(/^[\u1800-\u18AF]/u);
		expect(bi.romanHint).toMatch(/[\u1800-\u18AF]/u);
		expect(bi.modeGroup).toBe(scriptInputLabels('mn-MN').modeGroup);
		expect(bi.previewAlt?.('aγula')).toBe(scriptInputLabels('mn-MN').previewAlt?.('aγula'));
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
