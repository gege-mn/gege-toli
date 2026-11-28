import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import FreeText from '#lib/admin/FreeText.svelte';
import { inLocale, renderIn, skippedHeading } from '#lib/testing/render.ts';
import Badge from './Badge.svelte';
import Bichig from './Bichig.svelte';
import Button from './Button.svelte';
import Checkbox from './Checkbox.svelte';
import Figure from './Figure.svelte';
import { formatNumber, sayDate, sayFigures, sayNumber, sayNumbered, sayNumeral } from './format.ts';
import Gloss from './Gloss.svelte';
import { langOf } from './html.ts';
import Pagination from './Pagination.svelte';
import TabLinks from './TabLinks.svelte';
import Text from './Text.svelte';

const vh = (twin: string) => `<span class="vh" lang="mn-Cyrl">${twin}</span>`;

const MONGOLIAN_DIGIT = /[\u1810-\u1819]/;

describe('numbers, for screen readers', () => {
	it('are Latin digits on the bichig site, read as they are, with no twin and no upright box', () => {
		const { body } = renderIn('mn-Mong', Figure, { of: sayNumber(53643) });
		expect(body).toMatch(/^<span class="figure[^"]*">53,643<\/span>$/);
		expect(body).not.toContain('aria-hidden');
		expect(body).not.toContain('upright');
	});

	it('are plain text across, with nothing hidden', () => {
		for (const locale of ['mn-MN', 'en'] as const) {
			const { body } = renderIn(locale, Figure, { of: sayNumber(53643) });
			expect(body).toMatch(new RegExp(`^<span class="figure[^"]*">${formatNumber(53643)}</span>$`));
			expect(body).not.toContain('aria-hidden');
		}
	});

	it('give names, days and figures put together no twin either', () => {
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			inLocale(locale);
			expect(sayNumeral(26027)).toBe('26027');
			expect(sayNumbered(7)).toBe('№ 7');
			expect(sayFigures(() => `${formatNumber(40)}% / ${formatNumber(60)}%`)).toBe('40% / 60%');
		}
		inLocale('mn-Mong');
		expect(sayDate('2026-11-28')).toBe('2026.11.28');
	});

	it('in a badge, a tab and the pages of a list, lie in the column on the bichig site', () => {
		const badge = renderIn('mn-Mong', Badge, { label: m.admin_version, count: 12 }).body;
		expect(badge).toMatch(/>12</);
		const tabs = renderIn('mn-Mong', TabLinks, {
			label: m.ed_tabs,
			tabs: [{ href: '/review', label: m.ed_stateOpen, count: 1200 }]
		}).body;
		expect(tabs).toContain('1,200');
		const pages = renderIn('mn-Mong', Pagination, {
			page: 2,
			pages: 3,
			href: (p: number) => `/?p=${p}`
		}).body;
		expect(pages).toMatch(/>\s*3\s*<\/a>/);
		expect(pages).toMatch(/aria-label="[^"]*3[^"]*"/);
		for (const html of [badge, tabs, pages]) {
			expect(html).not.toMatch(MONGOLIAN_DIGIT);
			expect(html).not.toContain('upright-number');
		}
	});
});

describe('the language of what is read out', () => {
	it('tags a twin that is romanization as Latin', () => {
		expect(
			renderIn('mn-Mong', Bichig, { text: 'x', twin: 'eimü', twinLang: 'mn-Latn' }).body
		).toContain('<span class="vh" lang="mn-Latn">eimü</span>');
		expect(renderIn('mn-Mong', Bichig, { text: 'x', twin: 'ийм' }).body).toContain(vh('ийм'));
	});

	it('tags data and typed words by the script they are in', () => {
		expect(langOf(String.fromCodePoint(0x182a, 0x1820))).toBe('mn-Mong');
		expect(langOf('Батболд')).toBe('mn-Cyrl');
		expect(langOf('Batbold')).toBe('und-Latn');
		expect(renderIn('mn-Mong', Text, { of: 'Батболд' }).body).toContain('lang="mn-Cyrl"');
		expect(renderIn('mn-Mong', FreeText, { text: 'Төлөөний үг' }).body).toContain('lang="mn-Cyrl"');
		expect(renderIn('en', FreeText, { text: 'typo' }).body).toContain('lang="und-Latn"');
	});
});

describe('Gloss', () => {
	it('is the Cyrillic beside the script on the bichig site only, hidden from screen readers', () => {
		const { body } = renderIn('mn-Mong', Gloss, { of: m.siteDescription });
		expect(body).toContain('lang="mn-Cyrl" aria-hidden="true"');
		expect(body).toContain('Монгол бичгийн нээлттэй толь');
		expect(renderIn('mn-MN', Gloss, { of: m.siteDescription }).body).toBe('');
		expect(renderIn('en', Gloss, { of: m.siteDescription }).body).toBe('');
	});
});

describe('Button', () => {
	it('keeps its focus while busy: not disabled, but said to be and not pressable', () => {
		for (const locale of ['mn-Mong', 'en'] as const) {
			const { body } = renderIn(locale, Button, {
				label: m.account_save,
				type: 'submit',
				busy: true
			});
			expect(body).toContain('aria-disabled="true"');
			expect(body).toContain('aria-busy="true"');
			expect(body).not.toMatch(/<button[^>]*\sdisabled[\s>=]/);
		}
		const idle = renderIn('en', Button, { label: m.account_save, type: 'submit' }).body;
		expect(idle).not.toContain('aria-disabled');
		expect(idle).not.toContain('aria-busy');
	});

	it('is disabled when it is, busy or not', () => {
		const { body } = renderIn('en', Button, { label: m.account_save, disabled: true });
		expect(body).toMatch(/<button[^>]*\sdisabled[\s>=]/);
	});
});

describe('Checkbox', () => {
	it('grows its touch target on a label of the box, which names nothing more', () => {
		const { body } = renderIn('en', Checkbox, {
			label: m.account_deleteSure,
			id: 'c',
			name: 'sure'
		});
		expect(body).toMatch(/<label class="box[^"]*" for="c">\s*<input/);
		expect(body.match(/for="c"/g)).toHaveLength(2);
	});
});

describe('headings', () => {
	it('skipping a level is found', () => {
		expect(skippedHeading('<h1>a</h1><h3>b</h3>')).toBe('h1 then h3');
		expect(skippedHeading('<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>')).toBeNull();
		expect(skippedHeading('<h2>x</h2>')).toBe('starts at h2');
	});
});
