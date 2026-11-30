import { describe, expect, it } from 'vitest';
import { diffWords } from '#lib/diff.ts';
import type { EventView } from '#lib/history.ts';
import { m } from '#lib/paraglide/messages.js';
import { realWords } from '#lib/server/test/words.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';
import { renderIn } from '#lib/testing/render.ts';
import CopyButton from './CopyButton.svelte';
import EntryCard from './EntryCard.svelte';
import Beginning from './Beginning.svelte';
import EventCard from './EventCard.svelte';
import EventList from './EventList.svelte';
import FieldChanges from './FieldChanges.svelte';
import { clock, day, moment, numeral } from './format.ts';
import Hash from './Hash.svelte';
import { escapePage, escapeScripts, pieces, scriptHtml } from './html.ts';
import Byline from './Byline.svelte';
import PersonName from './PersonName.svelte';
import Segments from './Segments.svelte';
import When from './When.svelte';

const words = realWords([3230, 46526]);
const eimu = words.find((w) => w.id === 3230)!;
const chimai = words.find((w) => w.id === 46526)!;
const MVS = String.fromCodePoint(0x180e);
const NAMED = {
	id: 1,
	name: {
		bichig: { given: 'ᠪᠠᠲᠤᠮᠡᠨᠳᠦ', father: 'ᠭᠠᠩᠪᠠᠭᠠᠲᠤᠷ' },
		cyrillic: { given: 'Батмэнд', father: 'Ганбаатар' },
		latin: { given: 'Batmend', father: 'Ganbaatar' }
	}
};
const HASH = 'ab'.repeat(32);
const link = (w: typeof eimu) => ({
	id: w.id,
	bichig: w.bichig,
	roman: w.roman,
	cyrillic: w.cyrillic,
	status: w.status
});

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
			/<span class="mongol text[^"]*" lang="und-Latn">\s*2026\.11\.27\s*<\/span>/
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

describe('EntryCard', () => {
	it('links an entry with its bichig, Cyrillic and romanization', () => {
		const en = renderIn('en', EntryCard, { entry: link(eimu) }).body;
		expect(en).toContain('href="/en/w/3230"');
		expect(en).toContain('ᠡᠢᠮᠦ');
		expect(en).toContain('ийм');
		expect(en).toContain('eimü');
		const bichig = renderIn('mn-Mong', EntryCard, { entry: link(chimai) }).body;
		expect(bichig).toContain('href="/w/46526"');
		expect(bichig).toContain('&#x180E;');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">чамайгаа</span>');
	});
});

describe('Hash', () => {
	it('shows the first characters and keeps the whole hash a click away', () => {
		const { body } = renderIn('en', Hash, { hash: HASH, label: m.history_hash });
		expect(body).toContain('<details');
		expect(body).toContain('aria-label="Hash: abababababab"');
		expect(body).toContain(HASH);
		expect(renderIn('mn-Mong', Hash, { hash: HASH, label: m.history_hash }).body).toContain(
			'aria-label="Хэш: abababababab"'
		);
	});
});

describe('Segments', () => {
	const items = [
		{ value: 'all', label: m.changes_all, href: '/changes' },
		{ value: 'roles', label: m.changes_roles, href: '/changes?type=roles' }
	] as const;

	it('links each view and marks the one shown', () => {
		const en = renderIn('en', Segments, { label: m.changes_filter, items, value: 'roles' }).body;
		expect(en).toContain('<nav');
		expect(en).toContain('aria-label="Show"');
		expect(en).toMatch(/href="\/changes\?type=roles" aria-current="page"/);
		expect(en).not.toMatch(/href="\/changes" aria-current/);
		const bichig = renderIn('mn-Mong', Segments, { label: m.changes_filter, items, value: 'all' });
		expect(bichig.body).toContain('<span class="vh" lang="mn-Cyrl">Эрх</span>');
	});
});

describe('CopyButton', () => {
	it('is not in the page until it can copy, so the text stays the thing to select', () => {
		expect(
			renderIn('en', CopyButton, { text: 'eimü', label: m.word_copyRoman }).body
		).not.toContain('<button');
	});
});

describe('FieldChanges', () => {
	it('lists what changed, old and new, and what was added and taken away', () => {
		const after = {
			...eimu,
			pos: 'pronoun' as const,
			cyrillic: [...eimu.cyrillic, 'иймэрхүү'],
			misspellings: eimu.misspellings?.slice(0, 1),
			status: 'rejected' as const,
			replacedBy: 4786
		};
		const changes = diffWords(eimu, after);
		const en = renderIn('en', FieldChanges, { changes, people: { 1: NAMED } }).body;
		expect(en).toContain('<ul class="changes');
		expect(en).toContain('Part of speech');
		expect(en).toContain('Pronoun');
		expect(en).toContain('Added Cyrillic forms');
		expect(en).toContain('иймэрхүү');
		expect(en).toContain('Removed misspellings');
		expect(en).toContain('iimü');
		expect(en).toContain('Changed the status');
		expect(en).toContain('Rejected');
		expect(en).toContain('href="/en/w/4786"');
		// What it was comes before what it became.
		expect(en.indexOf('Ruled')).toBeLessThan(en.indexOf('Rejected'));
		const bichig = renderIn('mn-Mong', FieldChanges, { changes }).body;
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Үгсийн аймаг</span>');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});

	it('shows a first state, review and all', () => {
		const en = renderIn('en', FieldChanges, {
			changes: diffWords(null, eimu),
			people: { 1: NAMED }
		}).body;
		expect(en).toContain('Bichig');
		expect(en).toContain('ᠡᠢᠮᠦ');
		expect(en).toContain('Checked by');
		expect(en).not.toContain('Language');
		expect(en).toContain('Batmend Ganbaatar');
		expect(en).toContain('Nov 27, 2026');
	});
});

describe('EventCard', () => {
	const event: EventView = {
		id: 12,
		at: '2026-11-27T09:05:00.000Z',
		type: 'word.edit',
		actor: 1,
		wordId: 3230,
		suggestionId: 7,
		subject: null,
		reason: 'Төлөөний үг',
		prevHash: 'cd'.repeat(32),
		hash: HASH,
		changes: diffWords(eimu, { ...eimu, pos: 'pronoun' })
	};
	const props = { event, people: { 1: NAMED }, entries: { 3230: link(eimu) } };

	it('says what happened, when, by whom and why, and where it sits in the log', () => {
		const en = renderIn('en', EventCard, props).body;
		expect(en).toContain('<li');
		expect(en).toContain('Edited');
		expect(en).toContain('Nov 27, 2026, 17:05');
		expect(en).toContain('Batmend Ganbaatar');
		expect(en).toContain('Төлөөний үг');
		expect(en).toContain('href="/en/suggestions/7"');
		expect(en).toContain('href="/en/log/12"');
		expect(en).toContain('Pronoun');
		expect(en).not.toContain('href="/en/w/3230"');
		expect(en).toContain(HASH.slice(0, 12));
	});

	it('keeps its hash out of a summary unless asked for it', () => {
		expect(renderIn('en', EventCard, { ...props, detail: 'summary' }).body).not.toContain(
			HASH.slice(0, 12)
		);
		expect(
			renderIn('en', EventCard, { ...props, detail: 'summary', showHash: true }).body
		).toContain(HASH.slice(0, 12));
		expect(renderIn('en', EventCard, { ...props, showHash: false }).body).not.toContain(
			HASH.slice(0, 12)
		);
	});

	it('names the entry and the fields in a summary', () => {
		const en = renderIn('en', EventCard, { ...props, detail: 'summary' }).body;
		expect(en).toContain('href="/en/w/3230"');
		expect(en).toContain('Changed');
		expect(en).toContain('Part of speech');
		expect(en).not.toContain('Pronoun');
	});

	it('shows a role change, and stands in columns on the bichig site', () => {
		const role: EventView = {
			...event,
			type: 'role.change',
			wordId: null,
			suggestionId: null,
			subject: 2,
			reason: null,
			changes: undefined,
			role: { from: 'contributor', to: 'reviewer' }
		};
		const en = renderIn('en', EventCard, { ...props, event: role }).body;
		expect(en).toContain('Role changed');
		expect(en).toContain('№ 2');
		expect(en).toContain('Reviewer');
		const bichig = renderIn('mn-Mong', EventCard, { ...props, event: role }).body;
		expect(bichig).toMatch(/class="[^"]*event v/);
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Эрх өөрчилсөн</span>');
		expect(bichig).not.toContain('upright-number');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});
});

describe('EventList', () => {
	const events = [
		{
			id: 53643,
			at: '2026-11-27T00:00:00.000Z',
			type: 'word.import' as const,
			actor: NAMED,
			entry: { id: 3230, bichig: eimu.bichig, cyrillic: 'ийм' },
			hash: HASH
		},
		{
			id: 53644,
			at: '2026-11-28T09:05:00.000Z',
			type: 'role.change' as const,
			actor: NAMED,
			person: { id: 2, name: null },
			role: { from: 'contributor' as const, to: 'reviewer' as const }
		}
	];

	it('says in plain words what happened to which word, who did it and when', () => {
		const en = renderIn('en', EventList, { events, label: m.log_title }).body;
		expect(en).toMatch(/<ol class="events h[ "]/);
		expect(en).toContain('href="/en/w/3230"');
		expect(en).toContain('ийм');
		expect(en).toContain('Imported');
		expect(en).toContain('Batmend Ganbaatar');
		expect(en).toContain('Nov 27, 2026, 08:00');
		expect(en).toContain('href="/en/log/53643"');
		expect(en).toContain(HASH.slice(0, 12));
		expect(en).not.toContain(HASH);
		expect(en).toContain('Role changed');
		expect(en).toContain('Reviewer');
	});

	it('stands in columns on the bichig site, the word in bichig, the numbers in Latin digits', () => {
		const bichig = renderIn('mn-Mong', EventList, { events, label: m.log_title }).body;
		expect(bichig).toMatch(/<ol class="events v[ "]/);
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Анх оруулсан</span>');
		expect(bichig).toContain('lang="mn-Mong"');
		expect(bichig).toContain('2026.11.27 08:00');
		expect(bichig).not.toMatch(/[\u1810-\u1819]/);
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});
});

describe('Beginning', () => {
	const of = { count: 53643, at: '2026-11-27T00:00:00.000Z', actor: NAMED, first: 1, last: 53643 };

	it('reads the import as one line: how many words, when, by whom, and where to see them', () => {
		const en = renderIn('en', Beginning, { of }).body;
		expect(en).toContain('The dictionary began with 53,643 entries');
		expect(en).toContain('Nov 27, 2026');
		expect(en).toContain('href="/en/u/1"');
		expect(en).toContain('href="/en/log?before=53644"');
		expect(renderIn('mn-MN', Beginning, { of }).body).toContain('Толь 53,643 мөртэй эхэлсэн');
		const bichig = renderIn('mn-Mong', Beginning, { of, as: 'li' }).body;
		expect(bichig).toMatch(/<li class="beginning v[ "]/);
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Толь 53,643 мөртэй эхэлсэн</span>');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
		expect(en).not.toContain('class="split');
	});

	it('says how many of the entries are words when some are rejected spellings', () => {
		const split = { ...of, words: 53599, rejected: 44 };
		expect(renderIn('en', Beginning, { of: split }).body).toContain(
			'Of these, 53,599 are words and 44 are spellings marked wrong.'
		);
		expect(renderIn('mn-MN', Beginning, { of: split }).body).toContain(
			'Үүний 53,599 нь үг, 44 нь буруу гэж хассан хэлбэр.'
		);
		expect(renderIn('mn-Mong', Beginning, { of: split }).body).toContain(
			'<span class="vh" lang="mn-Cyrl">Үүний 53,599 нь үг, 44 нь буруу гэж хассан хэлбэр.</span>'
		);
	});
});
