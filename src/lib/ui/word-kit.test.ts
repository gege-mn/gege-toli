import { describe, expect, it } from 'vitest';
import { diffWords } from '#lib/diff.ts';
import { m } from '#lib/paraglide/messages.js';
import { realWords } from '#lib/server/test/words.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';
import { renderIn } from '#lib/testing/render.ts';
import Copy from './Copy.svelte';
import EventList from './EventList.svelte';
import type { ListedEvent } from './events.ts';
import FieldChanges from './FieldChanges.svelte';
import { clock, day, moment, numeral } from './format.ts';
import { escapePage, escapeScripts, pieces, scriptHtml } from './html.ts';
import Byline from './Byline.svelte';
import PersonName from './PersonName.svelte';
import When from './When.svelte';

const [eimu] = realWords([3230]);
const MVS = String.fromCodePoint(0x180e);
const NAMED = {
	id: 1,
	name: {
		bichig: { given: 'ᠪᠠᠲᠤᠮᠡᠨᠳᠦ', father: 'ᠭᠠᠩᠪᠠᠭᠠᠲᠤᠷ' },
		cyrillic: { given: 'Батмэнд', father: 'Ганбаатар' },
		latin: { given: 'Batmend', father: 'Ganbaatar' }
	}
};

describe('scriptHtml and pieces', () => {
	it('escape markup and write invisible characters as references', () => {
		expect(scriptHtml(`<a href="x">&'</a>`)).toBe(
			'&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;'
		);
		expect(scriptHtml(`ᠴᠢᠮᠠᠢ${MVS}ᠪᠠᠨ`)).toBe('ᠴᠢᠮᠠᠢ&#x180E;ᠪᠠᠨ');
		expect(scriptHtml('гэр')).toBe('гэр');
	});

	it('cut text where its invisible characters are', () => {
		expect(pieces(`a${MVS}b${MVS}`)).toEqual([
			{ text: 'a' },
			{ code: '\\u180E' },
			{ text: 'b' },
			{ code: '\\u180E' }
		]);
		expect(pieces('')).toEqual([]);
	});

	it('escape the invisible characters inside scripts, and leave the rest of the page', () => {
		const page = `<p>a${MVS}b</p><script type="application/ld+json">{"x":"a${MVS}b"}</script><script>c("${MVS}")</script>`;
		const out = escapeScripts(page);
		expect(out).toBe(
			`<p>a${MVS}b</p><script type="application/ld+json">{"x":"a\\u180Eb"}</script><script>c("\\u180E")</script>`
		);
		expect((JSON.parse(/\{.*?\}/.exec(out)![0]) as { x: string }).x).toBe(`a${MVS}b`);
	});

	it('write every invisible character of a page as a reference, outside its scripts too', () => {
		const ZWJ = String.fromCodePoint(0x200d);
		const page = `<title>a${ZWJ}</title><input value="${MVS}a"><p>b${ZWJ}c</p><script>c("${MVS}")</script><style>p{}</style>`;
		expect(escapePage(page)).toBe(
			'<title>a&#x200D;</title><input value="&#x180E;a"><p>b&#x200D;c</p><script>c("\\u180E")</script><style>p{}</style>'
		);
	});
});

describe('numbers and dates', () => {
	it('are Latin digits on the bichig site too, one date style in Mongolian', () => {
		expect(numeral(3230)).toBe('3230');
		expect(day('2026-11-27', 'en')).toBe('Nov 27, 2026');
		expect(day('2026-11-27T23:30:00.000Z', 'mn-MN')).toBe('2026.11.28');
		expect(day('2026-11-27', 'mn-Mong')).toBe('2026.11.27');
		// A moment is in Ulaanbaatar's time, eight hours ahead of UTC.
		expect(moment('2026-11-27T09:05:00.000Z', 'mn-MN')).toBe('2026.11.27 17:05');
		expect(moment('2026-11-27T20:30:00.000Z', 'mn-Mong')).toBe('2026.11.28 04:30');
		expect(moment('2026-11-27T09:05:00.000Z', 'en')).toBe('Nov 27, 2026, 17:05');
		expect(clock('2026-11-27T09:05:00.000Z')).toBe('17:05');
	});

	it('stand in a <time> with the machine date', () => {
		// The day shown is Ulaanbaatar's, the machine's the very moment.
		const night = renderIn('mn-MN', When, { at: '2026-11-29T23:10:00.000Z' }).body;
		expect(night).toContain('datetime="2026-11-29T23:10:00.000Z"');
		expect(night).toContain('2026.11.30');
		const en = renderIn('en', When, { at: '2026-11-27T09:05:00.000Z', time: true }).body;
		expect(en).toContain('datetime="2026-11-27T09:05:00.000Z"');
		expect(en).toContain('Nov 27, 2026, 17:05');
		const bichig = renderIn('mn-Mong', When, { at: '2026-11-27' }).body;
		// Latin digits lie in the column as they are: no twin.
		expect(bichig).toMatch(
			/<span class="mongol text[^"]*" lang="und-Latn"[^>]*>\s*2026\.11\.27\s*<\/span>/
		);
		expect(bichig).not.toContain('class="vh"');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});
});

describe('PersonName, linked', () => {
	it('names a person shown by name in each language, and links them', () => {
		expect(renderIn('en', PersonName, { person: NAMED, link: true }).body).toMatch(
			/href="\/en\/u\/1"[^>]*>[\s\S]*Batmend Ganbaatar/
		);
		expect(renderIn('mn-MN', PersonName, { person: NAMED, link: true }).body).toContain(
			'Батмэнд Ганбаатар'
		);
		const bichig = renderIn('mn-Mong', PersonName, { person: NAMED, link: true }).body;
		expect(bichig).toContain('ᠪᠠᠲᠤᠮᠡᠨᠳᠦ');
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Батмэнд Ганбаатар</span>');
		expect(bichig).toContain('href="/u/1"');
	});

	it('shows anyone else by their number', () => {
		const en = renderIn('en', PersonName, { person: { id: 42, name: null }, link: true }).body;
		expect(en).toContain('№ 42');
		expect(en).toContain('href="/en/u/42"');
		expect(renderIn('en', PersonName, { person: { id: 42, name: null } }).body).not.toContain(
			'href'
		);
	});
});

describe('Byline', () => {
	it('says "name · date" in every language, the date alone without a person', () => {
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { body } = renderIn(locale, Byline, { person: NAMED, at: '2026-11-27' });
			expect(body, locale).toContain(locale === 'mn-Mong' ? 'class="byline v' : 'class="byline h');
			expect(body, locale).toMatch(/class="person who[^"]*"[\s\S]*>·<\/span>\s*<time/);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
		}
		const alone = renderIn('mn-MN', Byline, { at: '2026-11-27' }).body;
		expect(alone).not.toContain('·');
		expect(alone).not.toContain('href');
		expect(alone).toContain('2026.11.27');
	});
});

describe('Copy', () => {
	it('cannot be pressed until it can copy, and says what it copies', () => {
		const { body } = renderIn('mn-Mong', Copy, { text: 'eimü', what: m.word_copyRoman });
		expect(body).toMatch(/<button[^>]* disabled[^>]* aria-label="Галигийг хуулах"/);
		expect(body).toContain('role="status"></span>');
	});
});

describe('FieldChanges', () => {
	const read = (html: string) =>
		html
			.replace(/<[^>]*>/g, ' ')
			.replace(/\s+/g, ' ')
			.replaceAll(' ,', ',');

	it('says each change in plain words, what was before what is', () => {
		const after = {
			...eimu,
			bichig: 'ᠢᠢᠮᠦ',
			roman: 'iimü',
			pos: ['pronoun' as const],
			cyrillic: [...eimu.cyrillic, 'иймэрхүү'],
			misspellings: eimu.misspellings?.slice(0, 1),
			status: 'rejected' as const,
			replacedBy: 4786
		};
		const props = { changes: diffWords(eimu, after), people: { 1: NAMED } };
		const en = read(renderIn('en', FieldChanges, props).body);
		expect(en).toMatch(/Changed the spelling .*Before: eimü.*After: iimü/);
		expect(en).toMatch(/Part of speech Pronoun/);
		expect(en).toMatch(/Added Cyrillic forms иймэрхүү/);
		expect(en).toMatch(/Status Before: Checked After: Rejected/);
		expect(en).toMatch(/Removed misspellings .*iimü/);
		expect(renderIn('en', FieldChanges, props).body).toContain('href="/en/w/4786"');
		const bichig = renderIn('mn-Mong', FieldChanges, props).body;
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Үгсийн аймаг</span>');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});

	it('says what a name names, where it lies and what it comes from, the places by name', () => {
		const name = { ...eimu, misspellings: undefined, reviews: undefined };
		const changes = diffWords(name, {
			...name,
			short: ['УБ'],
			en: 'Ulaanbaatar',
			names: ['capital', 'city'],
			code: 'MN',
			within: { city: [104, 999] },
			origin: ['mn', 'bo'],
			bearers: 12044,
			variantOf: 105
		});
		const place = (id: number, cyrillic: string) => ({
			id,
			bichig: eimu.bichig,
			roman: eimu.roman,
			cyrillic: [cyrillic],
			status: 'checked' as const
		});
		const entries = { 104: place(104, 'Төв аймаг'), 105: place(105, 'ийм') };
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { body } = renderIn(locale, FieldChanges, { changes, entries });
			const said = read(body);
			for (const value of ['УБ', 'Ulaanbaatar', 'MN', 'Төв аймаг', '№ 999', '12,044', 'ийм'])
				expect(said, locale).toContain(value);
			expect(said, locale).not.toContain('undefined');
			expect(body.match(/<li/g), locale).toHaveLength(changes.length);
		}
		expect(read(renderIn('mn-MN', FieldChanges, { changes, entries }).body)).toMatch(
			/монгол, төвөд/
		);
	});

	it('gives an entry as it was, field by field, checked by whom and when', () => {
		const props = { changes: diffWords(null, eimu), state: true, people: { 1: NAMED } };
		const en = read(renderIn('en', FieldChanges, props).body);
		expect(en).toContain('ᠡᠢᠮᠦ');
		expect(en).toMatch(/Confirmed by Batmend Ganbaatar · Nov 27, 2026/);
		expect(en).toMatch(/wrong: eyimü/i);
		expect(en).not.toContain('Language');
	});
});

describe('EventList', () => {
	const events: ListedEvent[] = [
		{
			id: 53645,
			at: '2026-11-28T09:05:00.000Z',
			type: 'role.change',
			actor: NAMED,
			person: { id: 2, name: null },
			role: { from: 'contributor', to: 'reviewer' }
		},
		{
			id: 53644,
			at: '2026-11-27T10:00:00.000Z',
			type: 'word.edit',
			actor: NAMED,
			entry: { id: 3230, bichig: eimu.bichig, cyrillic: 'ийм' },
			changes: diffWords(eimu, { ...eimu, pos: ['pronoun'] }),
			suggestion: 7,
			reason: 'Төлөөний үг'
		},
		{
			id: 53643,
			at: '2026-11-27T00:00:00.000Z',
			type: 'word.import',
			actor: NAMED,
			entry: { id: 3230, bichig: eimu.bichig, cyrillic: 'ийм' }
		}
	];
	const show = (locale: 'mn-Mong' | 'mn-MN' | 'en', props = {}) =>
		renderIn(locale, EventList, { events, label: m.log_title, ...props }).body;

	it('says under each day what was done to which word, by whom and when', () => {
		const en = show('en');
		expect([...en.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((h) => h[1].trim())).toEqual([
			'Nov 28, 2026',
			'Nov 27, 2026'
		]);
		expect(en.match(/<li/g)!.length).toBeGreaterThanOrEqual(events.length);
		for (const said of ['Role changed', 'Reviewer', 'ийм', 'Imported', 'Pronoun', 'Төлөөний үг'])
			expect(en).toContain(said);
		// An edit's changes say it; what an edit is called would say it twice.
		expect(en).not.toContain('Edited');
		for (const to of ['/en/w/3230', '/en/u/1', '/en/u/2', '/en/suggestions/7', '/en/log/53643'])
			expect(en).toContain(`href="${to}"`);
		expect(en).toMatch(/datetime="2026-11-27T00:00:00\.000Z"/);
		expect(en).toContain('08:00');
	});

	it('gives the numbers of the log where they are asked for', () => {
		expect(show('en', { numbered: true })).toMatch(/href="\/en\/log\/53643"[^>]*>53643</);
		expect(show('en')).not.toContain('>53643<');
	});

	it('leaves out the word where the page is about it, and gives what it was after each', () => {
		const about = { bichig: eimu.bichig, roman: eimu.roman };
		const state = diffWords(null, eimu);
		const one = show('en', { about, events: [{ ...events[2], state }] });
		expect(one).not.toContain('href="/en/w/3230"');
		expect(one).toMatch(/<details[\s\S]*As it was then[\s\S]*eimü[\s\S]*<\/details>/);
		// A person's own page lists their roles without naming them.
		const roles = [{ ...events[0], person: undefined }];
		expect(show('en', { events: roles })).not.toContain('class="subject');
		expect(show('en', { events: [events[0]] })).toContain('class="subject');
	});

	it('leads to the older ones and the newest', () => {
		const paged = show('en', { older: '/en/changes?before=5', newest: '/en/changes' });
		expect(paged).toMatch(/href="\/en\/changes\?before=5" rel="next"/);
		expect(paged).toContain('href="/en/changes"');
		expect(show('en')).not.toContain('<nav');
	});

	it('stands in columns on the bichig site, the word in bichig, the numbers in Latin digits', () => {
		const bichig = show('mn-Mong');
		expect(bichig).toMatch(/class="events v[ "]/);
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Анх оруулсан</span>');
		expect(bichig).toContain('lang="mn-Mong"');
		expect(bichig).toContain('2026.11.27');
		expect(bichig).not.toMatch(/[\u1810-\u1819]/);
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});
});
