import { expect, test, type Page } from '@playwright/test';

// The entry page and its history, measured in all three languages at titem's
// sizes: the search field above the canvas; the word in bichig the figure on
// its canvas, whole and in the first screen, with its Cyrillic centred under
// it and its narrow toolbar beside it, none over another; at desktop width
// the trust and misspellings beside the canvas; the misspelling cards hold
// their words; the letter-by-letter detail stays folded; a rejected word
// stands beside the right one, the toolbar by the right one; the byline's
// name and date stand apart; the history's events stand clear of each other.
// The shell's own checks are in `shell.e2e.ts`.

const SIZES = [
	{ width: 390, height: 844 },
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
// a long tail), наймдахь (eleven misspellings).
const ENTRIES = [3230, 4786, 850, 10583];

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

async function settle(page: Page) {
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(200);
}

async function measureEntry(page: Page) {
	await settle(page);
	return page.evaluate(() => {
		const box = (what: string, element: Element | null): Box | null => {
			if (!element) return null;
			const r = element.getBoundingClientRect();
			return { what, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
		};
		const script = document.querySelector('.word .script .mongol');
		// A column of script is as wide as its leading, its letters far
		// narrower: they stand about the spine, which is moved onto the middle
		// (`--vui-spine`, 0.181em left of the box's middle), and reach under
		// half an em to either side of it.
		const ink = (what: string, e: Element | null) => {
			const b = box(what, e);
			if (!b || !e) return b;
			const em = parseFloat(getComputedStyle(e).fontSize);
			const spine = (b.left + b.right) / 2 - 0.181 * em;
			return { ...b, left: spine - 0.45 * em, right: spine + 0.45 * em };
		};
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
		const rights = [...document.querySelectorAll('.word.right .script')];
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
			script: ink('word', script)!,
			// A column of script cut by its own box loses the end of the word.
			clipped: script ? script.scrollHeight - script.clientHeight : 0,
			caption: box('caption', document.querySelector('#headword'))!,
			tools: box('toolbar', toolbar)!,
			toolWords: words(toolbar),
			field: box('search field', document.querySelector('main form[role="search"]')),
			side: box('trust', document.querySelector('.side')),
			lead: box('go to the right spelling', document.querySelector('.lead-on a')),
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
			also: box('other spellings', document.querySelector('.word .also')),
			tag: box('wrong mark', document.querySelector('.tag.bad')),
			rights: rights.map((r, i) => ink(`right ${i}`, r.querySelector('.mongol'))!),
			letters: [...document.querySelectorAll('.letters')].some((e) => e.checkVisibility()),
			code: seen(/U\+18|MVS|FVS/)
		};
	});
}

for (const language of LANGUAGES) {
	for (const size of SIZES) {
		test.describe(`the entry page in ${language.id} at ${size.width}×${size.height}`, () => {
			test.use({ viewport: size });

			for (const id of ENTRIES) {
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
					// The word itself big: a figure, not a line of text, its face never
					// under 1.5rem (its letters' 0.9em at 24px), however long the word.
					expect(m.script.right - m.script.left, 'the word is a figure').toBeGreaterThanOrEqual(
						21.5
					);

					// The word and its toolbar in the first screen, clear of the tool bar.
					// Under 34rem the bichig canvas scrolls down too, and what is lower
					// is reached by scrolling.
					const seen = {
						what: 'window',
						left: 0,
						top: 0,
						right: m.window.width,
						bottom: m.window.height
					};
					const roomy = !language.vertical || size.height >= 544;
					if (roomy) {
						for (const b of [m.script, m.tools]) {
							expect(inside(b, seen), `${show(b)} out of the first screen`).toBe(true);
							expect(meet(b, m.tray), `${show(b)} under the tool bar`).toBe(false);
						}
					}

					// The field for the next word above the canvas, in the first screen.
					expect(m.field, 'the search field').not.toBeNull();
					if (size.height >= 544) {
						expect(m.field!.bottom, 'the field above the canvas').toBeLessThanOrEqual(
							m.panel.top + SLACK
						);
					}
					expect(inside(m.field!, seen), `${show(m.field!)} out of the first screen`).toBe(true);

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

					if (id === 4786) {
						expect(m.tag, 'the wrong mark').not.toBeNull();
						expect(m.rights.length, 'the right word').toBe(1);
						const [r] = m.rights;
						expect(inside(r, m.panel), `${show(r)} outside ${show(m.panel)}`).toBe(true);
						expect(meet(r, m.script), `${show(r)} over ${show(m.script)}`).toBe(false);
						expect(meet(r, m.tools), `${show(r)} over ${show(m.tools)}`).toBe(false);
						// The wrong and the right side by side (on a bichig phone, the
						// wrong one over the right one), the same size, the toolbar
						// beside the right one.
						expect(
							r.left > m.script.right || r.top > m.script.bottom,
							'the right word after the wrong one'
						).toBe(true);
						expect(
							Math.abs(r.bottom - r.top - (m.script.bottom - m.script.top)),
							'the same size'
						).toBeLessThanOrEqual(Math.max(8, (m.script.bottom - m.script.top) * 0.25));
						expect(m.tools.left, 'the toolbar by the right word').toBeGreaterThan(r.left);
						expect(m.lead, 'the way to the right spelling').not.toBeNull();
						expect(inside(m.lead!, m.panel), `${show(m.lead!)} outside the canvas`).toBe(true);
					}
				});
			}

			test('opens the letters on request, in plain words, inside the page', async ({ page }) => {
				await page.goto(`${language.prefix}/w/46526`);
				await settle(page);
				await page.locator('details.more summary').first().click();
				await settle(page);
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
				await settle(page);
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
						hash: /\b[0-9a-f]{12,}\b/.test(document.querySelector('main')!.innerText)
					};
				});
				expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
				expect(m.events.length).toBeGreaterThan(0);
				expect(m.hash, 'a hash in sight').toBe(false);
				for (const [i, e] of m.events.entries()) {
					expect(meet(e.node, e.body), `${show(e.node)} over ${show(e.body)}`).toBe(false);
					for (const other of m.events.slice(i + 1))
						expect(meet(e.all, other.all), `${show(e.all)} over ${show(other.all)}`).toBe(false);
				}
			});
		});
	}
}
