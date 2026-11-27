import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { renderIn } from '#lib/testing/render.ts';
import { formatNumber } from './format.ts';
import TabLinks from './TabLinks.svelte';

const tabs = [
	{ href: '/en/review', label: m.ed_stateOpen, count: 1200, current: true },
	{ href: '/en/review?tab=split', label: m.ed_tabSplit, count: 3 }
];

describe('TabLinks', () => {
	it('links each tab, marks the current one and counts as the language writes numbers', () => {
		const { body } = renderIn('en', TabLinks, { label: m.ed_tabs, tabs });
		expect(body).toContain('aria-label="Which suggestions"');
		expect(body).toMatch(/<a href="\/en\/review" aria-current="page"[^>]*>/);
		expect(body).not.toMatch(/tab=split" aria-current/);
		expect(body).toContain('1,200');
	});

	it('stands upright in the bichig site, with Mongolian digits and a Cyrillic name to read out', () => {
		const { body } = renderIn('mn-Mong', TabLinks, { label: m.ed_tabs, tabs });
		expect(body).toContain('class="tabs upright');
		expect(body).toContain('aria-label="Ямар санал"');
		expect(body).toContain(formatNumber(1200, 'mn-Mong'));
		expect(formatNumber(1200, 'mn-Mong')).toBe('\u1811\u00A0\u1812\u1810\u1810');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Нээлттэй</span>');
	});
});
