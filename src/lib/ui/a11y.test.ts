import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import FreeText from '#lib/admin/FreeText.svelte';
import { inLocale, renderIn, skippedHeading } from '#lib/testing/render.ts';
import Badge from './Badge.svelte';
import Bichig from './Bichig.svelte';
import Button from './Button.svelte';
import Checkbox from './Checkbox.svelte';
import Figure from './Figure.svelte';
import {
	formatDate,
	formatNumber,
	sayDate,
	sayFigures,
	sayNumber,
	sayNumbered,
	sayNumeral
} from './format.ts';
import { mongolianDigits } from '#lib/shell/text.ts';
import Gloss from './Gloss.svelte';
import { langOf, uprightDigits } from './html.ts';
import Pagination from './Pagination.svelte';
import TabLinks from './TabLinks.svelte';
import Text from './Text.svelte';

const vh = (twin: string) => `<span class="vh" lang="mn-Cyrl">${twin}</span>`;

describe('numbers, for screen readers', () => {
	it('are Mongolian digits hidden from screen readers on the bichig site, the Cyrillic form read beside them', () => {
		inLocale('mn-Mong');
		const { body } = renderIn('mn-Mong', Figure, { of: sayNumber(53643) });
		expect(body).toContain(`aria-hidden="true">${formatNumber(53643, 'mn-Mong')}</span>`);
		expect(body).toContain(vh(formatNumber(53643, 'mn-MN')));
		expect(body).toContain('upright-number');
	});

	it('are plain text across, with nothing hidden', () => {
		for (const locale of ['mn-MN', 'en'] as const) {
			inLocale(locale);
			const { body } = renderIn(locale, Figure, { of: sayNumber(53643) });
			expect(body).toMatch(
				new RegExp(`^<span class="figure[^"]*">${formatNumber(53643, locale)}</span>$`)
			);
			expect(body).not.toContain('aria-hidden');
		}
	});

	it('give names, days and figures put together a twin too', () => {
		inLocale('mn-Mong');
		expect(sayNumeral(26027)).toEqual({ text: mongolianDigits('26027'), twin: '26027' });
		expect(sayNumbered(7)).toEqual({ text: `№ ${mongolianDigits('7')}`, twin: '№ 7' });
		expect(sayDate('2026-11-28')).toEqual({
			text: formatDate('2026-11-28', 'mn-Mong'),
			twin: '2026.11.28'
		});
		expect(sayFigures((l) => `${formatNumber(40, l)}% / ${formatNumber(60, l)}%`)).toEqual({
			text: `${mongolianDigits('40')}% / ${mongolianDigits('60')}%`,
			twin: '40% / 60%'
		});
		inLocale('en');
		expect(sayNumbered(7)).toBe('№ 7');
		expect(sayNumeral(26027)).toBe('26027');
	});

	it('in a badge, a tab and the pages of a list, are read in Cyrillic on the bichig site', () => {
		const badge = renderIn('mn-Mong', Badge, { label: m.admin_version, count: 12 }).body;
		expect(badge).toContain(vh('12'));
		const tabs = renderIn('mn-Mong', TabLinks, {
			label: m.ed_tabs,
			tabs: [{ href: '/review', label: m.ed_stateOpen, count: 1200 }]
		}).body;
		expect(tabs).toContain(vh(formatNumber(1200, 'mn-MN')));
		const pages = renderIn('mn-Mong', Pagination, {
			page: 2,
			pages: 3,
			href: (p: number) => `/?p=${p}`
		}).body;
		expect(pages).toContain(`>${mongolianDigits('3')}</a>`);
		expect(pages).toMatch(/aria-label="[^"]*3[^"]*"/);
	});
});

describe('short numbers in a column', () => {
	it('stand upright up to three digits; a longer one and a dotted date stay on their side', () => {
		const [d1, d2, d4] = [mongolianDigits('5'), mongolianDigits('28'), mongolianDigits('2026')];
		expect(uprightDigits(`${d4} a ${d1} b ${d2}`)).toBe(
			`${d4} a <span class="up">${d1}</span> b <span class="up">${d2}</span>`
		);
		const dotted = formatDate('2026-11-28', 'mn-Mong');
		expect(uprightDigits(dotted)).toBe(dotted);
	});

	it('are stood upright inside the words of a day on the bichig site', () => {
		const { body } = renderIn('mn-Mong', Text, {
			of: {
				text: m.log_date(
					{
						year: mongolianDigits('2026'),
						month: mongolianDigits('11'),
						day: mongolianDigits('5')
					},
					{ locale: 'mn-Mong' }
				),
				twin: '2026.11.05'
			}
		});
		expect(body).toContain(`<span class="up">${mongolianDigits('11')}</span>`);
		expect(body).toContain(`<span class="up">${mongolianDigits('5')}</span>`);
		expect(body).not.toContain(`<span class="up">${mongolianDigits('2026')}</span>`);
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
