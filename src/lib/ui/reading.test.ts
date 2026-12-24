import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { inLocale, renderIn } from '#lib/testing/render.ts';
import { formatBytes, formatDate, formatNumber, sayFormatted, sayNumber } from './format.ts';
import PersonName from './PersonName.svelte';
import Prose from './Prose.svelte';

describe('numbers, days and sizes', () => {
	it('are written as each language writes them, in Latin digits on the bichig site too', () => {
		expect(formatNumber(53599)).toBe('53,599');
		expect(formatNumber(7)).toBe('7');
		expect(formatDate('2026-11-28', 'en')).toBe('Nov 28, 2026');
		expect(formatDate('2026-11-28T10:00:00.000Z', 'mn-MN')).toBe('2026.11.28');
		expect(formatDate('2026-11-28', 'mn-Mong')).toBe('2026.11.28');
		expect(formatBytes(512, 'en')).toBe('512 B');
		expect(formatBytes(1_234_567, 'en')).toBe('1.2 MB');
		expect(formatBytes(123_456_789, 'mn-MN')).toBe('123 МБ');
	});

	it('need no twin, but a message with them does on the bichig site, for its words', () => {
		inLocale('mn-Mong');
		expect(sayNumber(1200)).toBe('1,200');
		expect(sayFormatted(m.info_joined, { date: { date: '2026-11-28' } })).toEqual({
			text: m.info_joined({ date: formatDate('2026-11-28', 'mn-Mong') }, { locale: 'mn-Mong' }),
			twin: 'Бүртгүүлсэн: 2026.11.28'
		});
		inLocale('en');
		expect(sayNumber(1200)).toBe('1,200');
		expect(sayFormatted(m.info_joined, { date: { date: '2026-11-28' } })).toBe(
			'Joined Nov 28, 2026'
		);
	});
});

describe('Prose', () => {
	const html = '<p>Text</p>\n<ul>\n<li>one</li>\n</ul>';

	it('sets a text as it is given, across or in columns by the page’s language', () => {
		expect(renderIn('en', Prose, { html }).body).toMatch(/^<div class="prose h[^"]*">/);
		expect(renderIn('en', Prose, { html }).body).toContain(html);
		expect(renderIn('mn-Mong', Prose, { html }).body).toMatch(/^<div class="prose v[^"]*">/);
	});
});

describe('PersonName', () => {
	const name = {
		bichig: { given: toScript('bat'), father: toScript('dorji') },
		cyrillic: { given: 'Бат', father: 'Дорж' }
	};

	it('names a person in the page’s script, and falls back to another', () => {
		expect(renderIn('mn-MN', PersonName, { person: { id: 3, name } }).body).toContain(
			'<span lang="mn-Cyrl">Бат Дорж</span>'
		);
		// No Latin given: English shows the Cyrillic.
		expect(renderIn('en', PersonName, { person: { id: 3, name } }).body).toContain('Бат Дорж');
		const bichig = renderIn('mn-Mong', PersonName, { person: { id: 3, name } }).body;
		expect(bichig).toContain(`${toScript('bat')} ${toScript('dorji')}`);
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Бат Дорж</span>');
	});

	it('stands the bichig up across when that is all the person gave', () => {
		const only = { bichig: name.bichig };
		const { body } = renderIn('en', PersonName, { person: { id: 5, name: only }, link: true });
		expect(body).toMatch(/^<a class="person[^"]*" href="\/en\/u\/5">/);
		expect(body).toContain('lang="mn-Mong"');
		// Read out in romanization, which a screen reader can say.
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">bat dorǰi</span>');
	});

	it('gives only the number of someone shown by it, in every language', () => {
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { body } = renderIn(locale, PersonName, { person: { id: 2, name: null } });
			expect(body).toContain('№ 2');
			expect(body).not.toContain('lang=');
		}
	});
});
