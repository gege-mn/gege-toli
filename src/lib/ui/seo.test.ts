import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { renderIn } from '#lib/testing/render.ts';
import { CARD } from './card.ts';
import Seo from './Seo.svelte';

/** A tag's content, with the invisible characters the page writes as references. */
const content = (head: string, property: string) =>
	new RegExp(`<meta property="${property}" content="([^"]*)"`)
		.exec(head)?.[1]
		.replace(/&#x([0-9A-F]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)));

describe('what a page tells search engines', () => {
	it('is its title and description, and its address in each language', () => {
		const { head } = renderIn('en', Seo, {
			title: 'Suggestions',
			description: 'Open ones',
			path: '/suggestions'
		});
		expect(head).toContain('<title>Suggestions · Gege Toli</title>');
		expect(head).toContain('<meta name="description" content="Open ones"/>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/suggestions"/>');
		expect(head).toContain('hreflang="mn-Mong" href="https://toli.gege.mn/suggestions"');
		expect(head).toContain('hreflang="mn-MN" href="https://toli.gege.mn/mn/suggestions"');
		expect(head).toContain('hreflang="en" href="https://toli.gege.mn/en/suggestions"');
		expect(head).toContain('hreflang="x-default" href="https://toli.gege.mn/suggestions"');
		expect(head).toContain(
			'<meta property="og:url" content="https://toli.gege.mn/en/suggestions"/>'
		);
		expect(head).toContain('<meta property="og:locale" content="en_US"/>');
		expect(head).toContain('<meta property="og:locale:alternate" content="mn_MN"/>');
		expect(head).not.toContain('noindex');
	});

	it('takes the site’s address from ORIGIN, as the root layout gives it', () => {
		const { head } = renderIn(
			'mn-MN',
			Seo,
			{ title: 'Санал', path: '/suggestions' },
			{ path: '/suggestions', data: { origin: 'http://localhost:4173' } }
		);
		expect(head).toContain('<link rel="canonical" href="http://localhost:4173/mn/suggestions"/>');
		expect(head).toContain('hreflang="en" href="http://localhost:4173/en/suggestions"');
		expect(head).toContain(
			'<meta property="og:url" content="http://localhost:4173/mn/suggestions"/>'
		);
		expect(head).toContain('content="http://localhost:4173/og/toli-1.png"');
		expect(head).not.toContain('toli.gege.mn');
	});

	it('names the bichig site in Cyrillic, which is what people search with', () => {
		const { head } = renderIn('mn-Mong', Seo, { title: 'Санал', path: '/suggestions' });
		expect(head).toContain('<title>Санал · Гэгэ толь</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/suggestions"/>');
		expect(head).toContain('<meta property="og:site_name" content="Гэгэ толь"/>');
	});

	it('keeps a page out of results without pointing anywhere', () => {
		const { head } = renderIn('en', Seo, { title: 'Page not found', path: '/x', index: false });
		expect(head).toContain('<meta name="robots" content="noindex"/>');
		expect(head).not.toContain('canonical');
		expect(head).not.toContain('hreflang');
	});

	it('writes structured data that no string can break out of', () => {
		const { head } = renderIn('en', Seo, {
			title: 'Gege Toli',
			bare: true,
			path: '/',
			data: { '@type': 'WebSite', name: '</script><script>alert(1)' }
		});
		expect(head).toContain('<title>Gege Toli</title>');
		expect(head).toContain('<script type="application/ld+json">{"@context":"https://schema.org"');
		expect(head).not.toContain('</script><script>alert');
		expect(head).toContain('\\u003c/script>');
		expect(head).toContain('summary_large_image');
	});

	it("gives every page the site's share card by default, its size and what it shows", () => {
		for (const [locale, alt] of [
			['mn-Mong', 'Гэгэ толь: Монгол бичгийн нээлттэй толь'],
			['mn-MN', 'Гэгэ толь: Монгол бичгийн нээлттэй толь'],
			['en', 'Gege Toli: The open dictionary of Mongol bichig']
		] as const) {
			const { head } = renderIn(locale, Seo, { title: 'Page', path: '/about' });
			expect(head).toContain(`<meta property="og:image" content="https://toli.gege.mn${CARD}"/>`);
			expect(head).toContain('<meta property="og:image:width" content="1200"/>');
			expect(head).toContain('<meta property="og:image:height" content="630"/>');
			expect(head).toContain(`<meta property="og:image:alt" content="${alt}"/>`);
			expect(head).toContain('<meta name="twitter:card" content="summary_large_image"/>');
		}
	});

	it('gives a page its own card, when it has one', () => {
		const { head } = renderIn('mn-MN', Seo, {
			title: 'хүн',
			path: '/w/1',
			image: { path: '/og/w/1.png?v=1', alt: 'хүн · Гэгэ толь' }
		});
		expect(head).toContain(
			'<meta property="og:image" content="https://toli.gege.mn/og/w/1.png?v=1"/>'
		);
		expect(head).toContain('<meta property="og:image:alt" content="хүн · Гэгэ толь"/>');
		expect(head).not.toContain(CARD);
	});

	it('tells link cards in bichig what it is, on the bichig site alone', () => {
		const { head } = renderIn('mn-Mong', Seo, {
			title: 'Өөрчлөлт',
			path: '/changes',
			bgTitle: m.changes_title,
			bgDescription: m.changes_lead
		});
		expect(content(head, 'bg:title')).toBe(m.changes_title({}, { locale: 'mn-Mong' }));
		expect(content(head, 'bg:description')).toBe(m.changes_lead({}, { locale: 'mn-Mong' }));
		expect(head.indexOf('bg:title')).toBeLessThan(head.indexOf('og:title'));

		const other = renderIn('mn-Mong', Seo, { title: 'Бүртгэл', path: '/account' }).head;
		expect(content(other, 'bg:title')).toBe(m.siteName({}, { locale: 'mn-Mong' }));
		expect(content(other, 'bg:description')).toBe(m.siteDescription({}, { locale: 'mn-Mong' }));

		for (const locale of ['mn-MN', 'en'] as const)
			expect(
				renderIn(locale, Seo, { title: 'x', path: '/changes', bgTitle: m.changes_title }).head
			).not.toContain('bg:');
	});

	it('has the card it points to, at the size it says', () => {
		const png = readFileSync(join(import.meta.dirname, '../../../static', CARD));
		expect(png.subarray(1, 4).toString()).toBe('PNG');
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
	});
});
