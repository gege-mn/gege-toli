import { expect, test, type Page } from '@playwright/test';
import { inked } from '../../../lib/testing/ink.ts';
import { settled } from '../../../lib/testing/settle.ts';

// The entry page and its history, measured in all three languages at titem's
// sizes: the search field above the canvas; the word in bichig the figure on
// its canvas, whole and in the first screen, with its Cyrillic centred under
// it and its narrow toolbar beside it, none over another; at desktop width
// the trust and misspellings beside the canvas; the misspelling cards hold
// their words; the letter-by-letter detail stays folded; a rejected word
// stands beside the right one, as large, and the way to it directly by them,
// in the first screen; the field keeps its bichig keyboard and the page's
// title is whole; the byline's name and date stand apart; the history's events
// stand clear of each other and its misspellings are told apart.
// The shell's own checks are in `shell.e2e.ts`.

const SIZES = [
	{ width: 320, height: 568 },
	{ width: 360, height: 740 },
	{ width: 390, height: 844 },
	{ width: 667, height: 375 },
	{ width: 844, height: 390 },
	{ width: 1280, height: 800 },
	{ width: 1440, height: 900 }
];
const LANGUAGES = [
	{ id: 'bichig', prefix: '', vertical: true },
	{ id: 'mn', prefix: '/mn', vertical: false },
	{ id: 'en', prefix: '/en', vertical: false }
] as const;
// ийм (ruled, misspellings), iimü (rejected), аа (five Cyrillic spellings,
// a long tail), хүсч (the most of other spellings), наймдахь (eleven misspellings),
// наймалзаргана (a long one, rejected).
// Each with how long its word runs, in em: shaped, not guessed from its letters.
const ENTRIES = { 3230: 2.13, 4786: 2.13, 850: 1.91, 24581: 3.21, 10583: 4.08, 10630: 5.35 };
const REJECTED = [4786, 10630];

// How large each window sets a word: this long down its column, or, where its
// breadth stops it first, in a face this large, and never in one under `least`;
// all in px. A rejected word and the right one share the room. Measured off the
// page, so a change that leaves a word more room raises these.
type Room = { tall: number; face?: number; least?: number };
const ROOM: Record<'down' | 'across', Record<string, { one: Room; pair: Room }>> = {
	down: {
		'320×568': { one: { tall: 268, face: 127 }, pair: { tall: 174, face: 32.5 } },
		'360×740': { one: { tall: 440, face: 152 }, pair: { tall: 146 } },
		'390×844': { one: { tall: 544, face: 128 }, pair: { tall: 198, face: 81 } },
		'667×375': { one: { tall: 267, face: 120 }, pair: { tall: 179 } },
		'844×390': { one: { tall: 282, face: 120 }, pair: { tall: 194 } },
		'1280×800': { one: { tall: 540, face: 192 }, pair: { tall: 540, face: 192 } },
		'1440×900': { one: { tall: 640, face: 192 }, pair: { tall: 640, face: 192 } }
	},
	across: {
		'320×568': { one: { tall: 146 }, pair: { tall: 100, least: 20 } },
		'360×740': { one: { tall: 264, face: 110 }, pair: { tall: 272, face: 101.5 } },
		'390×844': { one: { tall: 352, face: 128 }, pair: { tall: 376, face: 114.6 } },
		'667×375': { one: { tall: 151, face: 64 }, pair: { tall: 70, least: 16 } },
		'844×390': { one: { tall: 166 }, pair: { tall: 134 } },
		'1280×800': { one: { tall: 340 }, pair: { tall: 288 } },
		'1440×900': { one: { tall: 440, face: 192 }, pair: { tall: 388, face: 161 } }
	}
};

type Box = { what: string; left: number; top: number; right: number; bottom: number };

const SLACK = 1;
const meet = (a: Box, b: Box) =>
	a.left < b.right - SLACK &&
	b.left < a.right - SLACK &&
	a.top < b.bottom - SLACK &&
	b.top < a.bottom - SLACK;
const inside = (a: Box, b: Box) =>
	a.left >= b.left - SLACK &&
	a.top >= b.top - SLACK &&
	a.right <= b.right + SLACK &&
	a.bottom <= b.bottom + SLACK;
const show = (b: Box) =>
	`${b.what} [${[b.left, b.top, b.right, b.bottom].map(Math.round).join(', ')}]`;

async function measureEntry(page: Page) {
	await settled(page);
	const { problems, ink } = await inked(page, {
		script: '.word:not(.right) .script',
		right: '.word.right .script',
		lead: '.lead-on a'
	});
	const boxes = await page.evaluate(() => {
		const box = (what: string, element: Element | null): Box | null => {
			if (!element) return null;
			const r = element.getBoundingClientRect();
			return { what, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
		};
		const script = document.querySelector('.word .script .mongol');
		const seen = (pattern: RegExp) => {
			const walker = document.createTreeWalker(
				document.querySelector('main')!,
				NodeFilter.SHOW_TEXT
			);
			while (walker.nextNode()) {
				const parent = walker.currentNode.parentElement;
				if (
					parent?.checkVisibility() &&
					!parent.closest('.vh') &&
					pattern.test(walker.currentNode.textContent ?? '')
				)
					return true;
			}
			return false;
		};
		const words = (e: Element) =>
			[...e.querySelectorAll('.words')].some((w) => w.checkVisibility());
		const toolbar = document.querySelector('[role="toolbar"]')!;
		const spine = script?.closest('.script')?.querySelector('.mongol');
		const by = document.querySelector('.trust .byline');
		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			tray: box('tray', document.querySelector('nav.tray'))!,
			panel: box('panel', document.querySelector('.panel'))!,
			// A column of script cut by its own box loses the end of the word.
			clipped: Math.max(
				...[...document.querySelectorAll('.word .script .mongol')].map(
					(e) => e.scrollHeight - e.clientHeight
				)
			),
			caption: box('caption', document.querySelector('#headword'))!,
			tools: box('toolbar', toolbar)!,
			toolWords: words(toolbar),
			field: box('search field', document.querySelector('main form[role="search"]')),
			side: box('trust', document.querySelector('.side')),
			lead: box('go to the right spelling', document.querySelector('.lead-on a')),
			// What lies on the way on, at its middle and near its corners.
			leadUnder: (() => {
				const a = document.querySelector('.lead-on a');
				if (!a) return [];
				const r = a.getBoundingClientRect();
				const points = [0.1, 0.5, 0.9].flatMap((x) =>
					[0.1, 0.5, 0.9].map((y) => [r.left + r.width * x, r.top + r.height * y])
				);
				return points
					.map(([x, y]) => document.elementFromPoint(x, y))
					.filter((e) => !e || !a.contains(e))
					.map((e) => e?.className || e?.tagName || 'nothing');
			})(),
			// The bichig canvas fades at the window's edge where more of it waits.
			fade: box('fade', document.querySelector('.cue.on')),
			bar: box('bar', document.querySelector('header')),
			keys: box('bichig keyboard', document.querySelector('main form[role="search"] .keys')),
			heading: box('title', document.querySelector('.heading')),
			title: box(
				'title’s words',
				document.querySelector('.heading .mongol') ?? document.querySelector('.heading')
			),
			titleCut: (() => {
				const e = document.querySelector('.heading .mongol');
				return e ? e.scrollHeight - e.clientHeight : 0;
			})(),
			// Where the glyph's column and the caption have their middles.
			middles: spine
				? {
						glyph: (() => {
							const r = spine.getBoundingClientRect();
							return (r.left + r.right) / 2 - 0.181 * parseFloat(getComputedStyle(spine).fontSize);
						})(),
						caption: (() => {
							const r = document.querySelector('#headword')!.getBoundingClientRect();
							return (r.left + r.right) / 2;
						})()
					}
				: null,
			cards: [...document.querySelectorAll('.cards .card')].map((card, i) => ({
				card: box(`card ${i}`, card)!,
				word: box(`card ${i} word`, card.querySelector('.spelling'))!
			})),
			byline: by
				? {
						who: box('name', by.querySelector('.who')),
						when: box('date', by.querySelector('.when'))
					}
				: null,
			called: [...document.querySelectorAll('.word :is(.cyrillic, .roman, .also)')].map((e, i) =>
				box(`caption ${i}`, e)!
			),
			also: box('other spellings', document.querySelector('.word .also')),
			tag: box('wrong mark', document.querySelector('.tag.bad')),
			letters: [...document.querySelectorAll('.letters')].some((e) => e.checkVisibility()),
			code: seen(/U\+18|MVS|FVS/)
		};
	});
	const named = (what: string, b: (typeof ink)[keyof typeof ink]) => (b ? { what, ...b } : null);
	return {
		...boxes,
		problems,
		script: named('word', ink.script)!,
		right: named('right word', ink.right)
	};
}

for (const language of LANGUAGES) {
	for (const size of SIZES) {
		test.describe(`the entry page in ${language.id} at ${size.width}×${size.height}`, () => {
			test.use({ viewport: size });

			for (const [id, length] of Object.entries(ENTRIES).map(([id, l]) => [Number(id), l])) {
				test(`stands ${id}'s word whole on its canvas`, async ({ page }) => {
					await page.goto(`${language.prefix}/w/${id}`);
					const m = await measureEntry(page);
					expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					expect(m.clipped, 'the word is cut short').toBeLessThanOrEqual(SLACK);

					// The word, its Cyrillic and its toolbar on the canvas, none over another.
					for (const b of [m.script, m.caption, m.tools, ...(m.also ? [m.also] : [])])
						expect(inside(b, m.panel), `${show(b)} outside ${show(m.panel)}`).toBe(true);
					expect(meet(m.script, m.caption), `${show(m.script)} over ${show(m.caption)}`).toBe(
						false
					);
					expect(meet(m.script, m.tools), `${show(m.script)} over ${show(m.tools)}`).toBe(false);
					expect(meet(m.caption, m.tools), `${show(m.caption)} over ${show(m.tools)}`).toBe(false);
					if (m.also) {
						expect(meet(m.also, m.tools), `${show(m.also)} over ${show(m.tools)}`).toBe(false);
						expect(meet(m.also, m.script), `${show(m.also)} over ${show(m.script)}`).toBe(false);
					}
					// The word as large as the window lets it be.
					const room =
						ROOM[language.vertical ? 'down' : 'across'][`${size.width}×${size.height}`][
							REJECTED.includes(id) ? 'pair' : 'one'
						];
					const face = Math.max(
						room.least ?? 0,
						Math.min(room.tall / length, room.face ?? Infinity)
					);
					const tall = m.script.bottom - m.script.top;
					expect(tall, `the word at ${face}px or so`).toBeGreaterThanOrEqual(face * length * 0.98);

					// The word and its toolbar in the first screen, clear of the tool bar.
					const seen = {
						what: 'window',
						left: 0,
						top: 0,
						right: m.window.width,
						bottom: m.window.height
					};
					for (const b of [m.script, m.tools]) {
						expect(inside(b, seen), `${show(b)} out of the first screen`).toBe(true);
						expect(meet(b, m.tray), `${show(b)} under the tool bar`).toBe(false);
					}

					// The page's title whole, none of it under the canvas.
					expect(m.titleCut, 'the title is cut short').toBeLessThanOrEqual(SLACK);
					expect(meet(m.title!, m.panel), `${show(m.title!)} over ${show(m.panel)}`).toBe(false);

					// The bichig keyboard in the field, whole, at every width.
					expect(m.keys, 'the bichig keyboard').not.toBeNull();
					expect(m.keys!.right - m.keys!.left, 'the keyboard’s width').toBeGreaterThanOrEqual(24);
					expect(inside(m.keys!, m.field!), `${show(m.keys!)} outside ${show(m.field!)}`).toBe(
						true
					);

					// The field for the next word above the canvas, or in columns before it, in the
					// first screen; a bichig phone too narrow for both has it next, wholly.
					expect(m.field, 'the search field').not.toBeNull();
					if (language.vertical && size.width < 384) {
						expect(m.field!.left, 'the field after the canvas').toBeGreaterThanOrEqual(
							m.window.width - SLACK
						);
					} else {
						if (language.vertical)
							expect(m.field!.right, 'the field before the canvas').toBeLessThanOrEqual(
								m.panel.left + SLACK
							);
						else if (size.height >= 544)
							expect(m.field!.bottom, 'the field above the canvas').toBeLessThanOrEqual(
								m.panel.top + SLACK
							);
						expect(inside(m.field!, seen), `${show(m.field!)} out of the first screen`).toBe(true);
					}

					// A narrow toolbar, its words short; icons alone where room is short.
					if (!language.vertical) {
						const short = size.width < 640 || size.height < 544;
						expect(m.toolWords, 'words on the toolbar').toBe(!short);
						if (!short)
							expect(m.tools.right - m.tools.left, 'a narrow toolbar').toBeLessThanOrEqual(112);
						// The Cyrillic stands centred under the glyph's spine.
						if (m.middles)
							expect(
								Math.abs(m.middles.glyph - m.middles.caption),
								'the caption under the word'
							).toBeLessThanOrEqual(24);
						// On a phone on its side the tool bar touches none of what the word is called.
						if (size.height < 544)
							for (const b of m.called)
								expect(meet(b, m.tray), `${show(b)} under the tool bar`).toBe(false);
						// At desktop width the trust stands beside the canvas.
						if (size.width >= 1024)
							expect(m.side!.left, 'the trust beside the canvas').toBeGreaterThanOrEqual(
								m.panel.right
							);
					}

					// Each misspelling's word inside its card.
					for (const c of m.cards)
						expect(inside(c.word, c.card), `${show(c.word)} outside ${show(c.card)}`).toBe(true);

					// The name and the date of the byline never touch.
					if (m.byline?.who && m.byline.when)
						expect(meet(m.byline.who, m.byline.when), 'the name on the date').toBe(false);

					// The letters and their codes wait, folded, for those who look.
					expect(m.letters, 'the letters are folded away').toBe(false);
					expect(m.code, 'a code point in sight').toBe(false);

					if (REJECTED.includes(id)) {
						expect(m.tag, 'the wrong mark').not.toBeNull();
						expect(m.right, 'the right word').not.toBeNull();
						const r = m.right!;
						expect(inside(r, m.panel), `${show(r)} outside ${show(m.panel)}`).toBe(true);
						expect(meet(r, m.script), `${show(r)} over ${show(m.script)}`).toBe(false);
						expect(meet(r, m.tools), `${show(r)} over ${show(m.tools)}`).toBe(false);
						// The wrong and the right side by side (on a bichig phone, the
						// wrong one over the right one), the same size.
						expect(
							r.left > m.script.right || r.top > m.script.bottom,
							'the right word after the wrong one'
						).toBe(true);
						expect(
							Math.abs(r.bottom - r.top - (m.script.bottom - m.script.top)),
							'the same size'
						).toBeLessThanOrEqual(Math.max(8, (m.script.bottom - m.script.top) * 0.25));
						expect(inside(r, seen), `${show(r)} out of the first screen`).toBe(true);
						expect(meet(r, m.tray), `${show(r)} under the tool bar`).toBe(false);
						// The toolbar is the right word's: beside it, or under it, or over
						// the way on; never before the wrong one.
						expect(
							m.tools.left >= m.script.right || m.tools.top >= m.script.bottom,
							`${show(m.tools)} before ${show(m.script)}`
						).toBe(true);
						if (size.width >= 1024)
							expect(m.tools.left, 'the toolbar beside the right word').toBeGreaterThan(r.right);
						// The way to the right one on the canvas, by the words, over none
						// of them, and in the first screen.
						expect(m.lead, 'the way to the right spelling').not.toBeNull();
						const lead = m.lead!;
						expect(inside(lead, m.panel), `${show(lead)} outside the canvas`).toBe(true);
						expect(inside(lead, seen), `${show(lead)} out of the first screen`).toBe(true);
						expect(m.leadUnder, 'on the way on').toEqual([]);
						for (const b of [
							m.tray,
							m.script,
							r,
							m.caption,
							m.tools,
							m.bar!,
							...(m.fade ? [m.fade] : [])
						])
							expect(meet(lead, b), `${show(lead)} over ${show(b)}`).toBe(false);
						expect(
							Math.max(lead.top - r.bottom, lead.left - r.right),
							'the way on by the right word'
						).toBeLessThanOrEqual(144);
					}

					// No ink of the page cut, off its box or over another's.
					expect(m.problems).toEqual([]);
				});
			}

			test('opens the letters on request, in plain words, inside the page', async ({ page }) => {
				await page.goto(`${language.prefix}/w/46526`);
				await settled(page);
				await page.locator('details.more summary').first().click();
				await settled(page);
				const open = await page.evaluate(() => {
					const letters = document.querySelector('.letters')!;
					const r = letters.getBoundingClientRect();
					return {
						height: r.height,
						wider: document.documentElement.scrollWidth - innerWidth,
						marks: [...letters.querySelectorAll('li.mark .name')].map((e) => e.textContent)
					};
				});
				expect(open.height).toBeGreaterThan(0);
				expect(open.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
				expect(open.marks.length, 'the separator is named').toBeGreaterThan(0);
				for (const name of open.marks) expect(name).not.toMatch(/MVS|FVS|MONGOLIAN/);
			});
		});

		test.describe(`the history in ${language.id} at ${size.width}×${size.height}`, () => {
			test.use({ viewport: size });

			test('stands its events apart, each with its dot', async ({ page }) => {
				await page.goto(`${language.prefix}/w/3230/history`);
				await settled(page);
				const m = await page.evaluate(() => {
					const box = (what: string, e: Element) => {
						const r = e.getBoundingClientRect();
						return { what, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
					};
					return {
						wider: document.documentElement.scrollWidth - innerWidth,
						events: [...document.querySelectorAll('.timeline .event')].map((e, i) => ({
							node: box(`dot ${i}`, e.querySelector('.node')!),
							body: box(`event ${i}`, e.querySelector('.body')!),
							all: box(`event ${i}`, e)
						})),
						wrongs: [...document.querySelectorAll('.wrongs .card')].map((e, i) => ({
							card: box(`misspelling ${i}`, e),
							roman: box(`romanization ${i}`, e.querySelector('.latin')!),
							marked: !!e.querySelector('.differs') && !!e.querySelector('.latin mark, .latin .gap')
						})),
						hash: /\b[0-9a-f]{12,}\b/.test(document.querySelector('main')!.innerText)
					};
				});
				expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
				expect(m.events.length).toBeGreaterThan(0);
				expect(m.hash, 'a hash in sight').toBe(false);
				// Each misspelling with its romanization, where it is wrong marked in both.
				expect(m.wrongs.length, 'misspellings').toBeGreaterThan(0);
				for (const w of m.wrongs) {
					expect(inside(w.roman, w.card), `${show(w.roman)} outside ${show(w.card)}`).toBe(true);
					expect(w.marked, 'what is wrong is marked').toBe(true);
				}
				for (const [i, e] of m.events.entries()) {
					expect(meet(e.node, e.body), `${show(e.node)} over ${show(e.body)}`).toBe(false);
					for (const other of m.events.slice(i + 1))
						expect(meet(e.all, other.all), `${show(e.all)} over ${show(other.all)}`).toBe(false);
				}
			});
		});
	}
}
