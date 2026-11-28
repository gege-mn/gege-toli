import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { RAW_INVISIBLE, renderIn, snippet } from '#lib/testing/render.ts';
import LinkCards from './LinkCards.svelte';
import Menu from './Menu.svelte';
import Selected from './Selected.svelte';
import Stat from './Stat.svelte';
import Stats from './Stats.svelte';
import ToolHead from './ToolHead.svelte';

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;

describe('ToolHead', () => {
	it('heads a page with one h1, in columns on the bichig site with a Cyrillic twin', () => {
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, ToolHead, {
				heading: m.navDownload,
				about: m.siteDescription,
				note: m.footerData
			});
			expect(body.match(/<h1/g), locale).toHaveLength(1);
			expect(body, locale).toContain(locale === 'mn-Mong' ? 'class="head v' : 'class="head h');
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
		}
		const v = renderIn('mn-Mong', ToolHead, { heading: m.navDownload }).body;
		expect(v).toContain('<span class="vh" lang="mn-Cyrl">Татах</span>');
	});
});

describe('Selected', () => {
	it('frames a spelling with four handles and its name on a tab', () => {
		const { body } = renderIn('en', Selected, {
			tag: snippet('<span>ийм</span>'),
			children: snippet('<span class="mongol">x</span>')
		});
		expect(body).toContain('<figcaption class="caption');
		expect(body.match(/class="handle/g)).toHaveLength(4);
		expect(body).toContain('ийм');
	});
});

describe('LinkCards', () => {
	const items = [
		{ href: '/en/changes', icon: 'changes' as const, title: m.navChanges, line: m.footerData },
		{ href: '/en/download', icon: 'download' as const, title: m.navDownload }
	];

	it('lists each place as a card with an icon tile, a name and a line', () => {
		const { body } = renderIn('en', LinkCards, { label: m.navLabel, items });
		expect(body).toContain('aria-label="Main"');
		expect(body.match(/class="card /g)).toHaveLength(2);
		expect(body.match(/class="tile/g)).toHaveLength(2);
		expect(body).toContain('href="/en/download"');
		expect(body).toContain('Changes');
	});

	it('stands in columns two high on the bichig site, named in Cyrillic', () => {
		const { body } = renderIn('mn-Mong', LinkCards, { label: m.navLabel, items, rows: 1 });
		expect(body).toContain('class="cards v');
		expect(body).toContain('--rows: 1');
		expect(body).toContain('aria-label="Үндсэн цэс"');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Өөрчлөлт</span>');
	});
});

describe('Stat', () => {
	it('shows a count in Latin digits beside its words', () => {
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, Stat, { value: 53643, label: m.navChanges });
			expect(body, locale).toContain('53,643');
			expect(body, locale).not.toMatch(/[᠐-᠙]/);
		}
	});

	it('drops its box when quiet, and sets quiet counts in a row', () => {
		expect(renderIn('en', Stat, { value: 3, label: m.navChanges, quiet: true }).body).toMatch(
			/class="stat [^"]*quiet/
		);
		expect(renderIn('en', Stat, { value: 3, label: m.navChanges }).body).not.toContain('quiet');
		const items = [
			{ value: 1200, label: m.navChanges, href: '/en/changes' },
			{ value: 2, label: m.navDownload, tone: 'warn' as const }
		];
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, Stats, { items });
			expect(body.match(/<li/g), locale).toHaveLength(2);
			expect(body.match(/quiet/g), locale).toHaveLength(2);
			expect(body, locale).toContain('1,200');
			expect(body, locale).toContain(locale === 'mn-Mong' ? 'class="stats v' : 'class="stats h');
		}
		expect(renderIn('en', Stats, { items }).body).toContain('href="/en/changes"');
	});
});

describe('Menu', () => {
	it('opens a list over the page, named for screen readers, with no tooltip over bichig', () => {
		const props = {
			label: 'Pick',
			items: [
				{ value: 1, label: 'One' },
				{ value: 2, label: 'Two' }
			],
			current: 2,
			onselect: () => {},
			children: snippet('<span>open</span>')
		};
		const en = renderIn('en', Menu<number>, props).body;
		expect(en).toMatch(
			/<button[^>]*popovertarget="[^"]+-menu"[^>]*aria-label="Pick"[^>]*title="Pick"/
		);
		expect(en).toMatch(/aria-current="true"[^>]*>\s*<span[^>]*>Two</);
		const v = renderIn('mn-Mong', Menu<number>, props).body;
		expect(v).not.toContain('title=');
	});
});
