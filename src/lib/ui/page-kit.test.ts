import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { RAW_INVISIBLE, renderIn, snippet } from '#lib/testing/render.ts';
import Copy from './Copy.svelte';
import Gate from './Gate.svelte';
import Page from './Page.svelte';
import Panel from './Panel.svelte';
import Panels from './Panels.svelte';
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

describe('Panel', () => {
	it('is a region named by its title, with what is pressed last in it', () => {
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, Panel, {
				title: m.navChanges,
				step: 2,
				children: snippet('<p>inside</p>'),
				foot: snippet('<b>foot</b>')
			});
			const id = /<section [^>]*aria-labelledby="([^"]+)"/.exec(body)?.[1];
			expect(id, locale).toBeTruthy();
			expect(body, locale).toContain(`<h2 id="${id}"`);
			// Its place among the steps is for the eye: a screen reader hears them in their order.
			expect(body, locale).toMatch(/class="step[^"]*" aria-hidden="true"><span[^>]*>2</);
			expect(body.indexOf('inside'), locale).toBeLessThan(body.indexOf('foot</b>'));
		}
	});

	it('is a plain surface where what is in it says it alone', () => {
		const { body } = renderIn('en', Panel, { children: snippet('<p>x</p>') });
		expect(body).not.toMatch(/<section|<h2|aria-labelledby/);
		expect(body).toMatch(/^<div class="panel h bare/);
	});
});

describe('Panels', () => {
	it('have what the page asks for last after the rest, which is read first', () => {
		const props = { children: snippet('<p>rest</p>') };
		const alone = renderIn('mn-Mong', Panels, props).body;
		expect(alone).toContain('class="panels v');
		expect(alone).not.toContain('beside');
		const two = renderIn('en', Panels, { ...props, beside: snippet('<b>why</b>') }).body;
		expect(two).toMatch(/class="panels h two/);
		expect(two.indexOf('rest</p>')).toBeLessThan(two.indexOf('why</b>'));
	});
});

describe('Gate', () => {
	it('is one panel that says one thing under the page’s only heading', () => {
		for (const locale of LOCALES) {
			const { body } = renderIn(locale, Gate, {
				title: m.navDownload,
				lead: m.siteDescription,
				children: snippet('<p>asked</p>'),
				foot: snippet('<b>press</b>')
			});
			expect(body.match(/<h1/g), locale).toHaveLength(1);
			const order = ['<h1', 'class="lead', 'asked</p>', 'press</b>'].map((s) => body.indexOf(s));
			expect(order, locale).toEqual([...order].sort((a, b) => a - b));
			expect(order[0], locale).toBeGreaterThan(-1);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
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
