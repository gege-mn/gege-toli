import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { RAW_INVISIBLE, renderIn, snippet } from '#lib/testing/render.ts';
import Copy from './Copy.svelte';
import Page from './Page.svelte';
import Part from './Part.svelte';

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;

describe('Page', () => {
	it('has one h1 and the line about it, in columns on the bichig site with a Cyrillic twin', () => {
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, Page, {
				title: m.navDownload,
				lead: m.siteDescription,
				children: snippet('<p>x</p>')
			});
			expect(body.match(/<h1/g), locale).toHaveLength(1);
			expect(body, locale).toContain(locale === 'mn-Mong' ? 'class="page v' : 'class="page h');
			expect(body, locale).toContain('class="lead');
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
		}
		const v = renderIn('mn-Mong', Page, { title: m.navDownload }).body;
		expect(v).toContain('<span class="vh" lang="mn-Cyrl">Татах</span>');
		expect(v).not.toContain('class="lead');
	});
});

describe('Part', () => {
	it('is a region named by its heading, of the level it is given', () => {
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, Part, {
				title: m.navChanges,
				level: 3,
				children: snippet('<p>x</p>')
			});
			const id = /<section [^>]*aria-labelledby="([^"]+)"/.exec(body)?.[1];
			expect(id, locale).toBeTruthy();
			expect(body, locale).toContain(`<h3 id="${id}"`);
		}
	});
});

describe('Copy', () => {
	it('is a word to press, dead until the page runs, and tells a screen reader what it copies', () => {
		const en = renderIn('en', Copy, { text: 'x', what: m.scriptName }).body;
		expect(en).toMatch(/<button[^>]*disabled[^>]*aria-label="Mongol bichig"/);
		expect(en).toContain(m.word_copy({}, { locale: 'en' }));
		expect(en).toMatch(/role="status"[^>]*><\/span>/);
		const v = renderIn('mn-Mong', Copy, { text: 'x' }).body;
		expect(v).toContain(`aria-label="${m.word_copy({}, { locale: 'mn-MN' })}"`);
	});
});
