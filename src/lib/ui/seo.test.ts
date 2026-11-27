import { describe, expect, it } from 'vitest';
import { renderIn } from '#lib/testing/render.ts';
import Seo from './Seo.svelte';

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
			{ title: 'Санал', path: '/suggestions', image: '/og/home.png' },
			{ path: '/suggestions', data: { origin: 'http://localhost:4173' } }
		);
		expect(head).toContain('<link rel="canonical" href="http://localhost:4173/mn/suggestions"/>');
		expect(head).toContain('hreflang="en" href="http://localhost:4173/en/suggestions"');
		expect(head).toContain(
			'<meta property="og:url" content="http://localhost:4173/mn/suggestions"/>'
		);
		expect(head).toContain('content="http://localhost:4173/og/home.png"');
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
			image: '/og/home.png',
			data: { '@type': 'WebSite', name: '</script><script>alert(1)' }
		});
		expect(head).toContain('<title>Gege Toli</title>');
		expect(head).toContain('<script type="application/ld+json">{"@context":"https://schema.org"');
		expect(head).not.toContain('</script><script>alert');
		expect(head).toContain('\\u003c/script>');
		expect(head).toContain(
			'<meta property="og:image" content="https://toli.gege.mn/og/home.png"/>'
		);
		expect(head).toContain('summary_large_image');
	});
});
