import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { problems } from '../testing/ink.ts';
import { LONG, LONGEST, seed, type Seeded, type Who } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// The dictionary's longest words where a page shows one word small or large
// (an entry's related cards, its history, a suggestion, an event, a profile),
// and the pages that list events: no spelling is broken or leaves its card,
// nothing is below a phone on its side, icons stand in their cards, and a list
// keeps its lines from one card to the next. ink.e2e.ts has the same ink checks
// for every page, without these places and the smallest window.

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
const LANDSCAPE = [
	{ width: 667, height: 375 },
	{ width: 844, height: 390 }
];
const SIZES = [PHONE, ...LANDSCAPE, { width: 1280, height: 800 }, DESKTOP];

const LANGUAGES = [
	{ id: 'bichig', prefix: '' },
	{ id: 'mn', prefix: '/mn' },
	{ id: 'en', prefix: '/en' }
] as const;

// It replaced the longest spelling there is that was replaced.
const REPLACES = 10595;

const SLACK = 1;

let seeded: Seeded;

type Case = { id: string; path: string | (() => string); who?: Who };

const ENTRIES: Case[] = [
	{ id: 'entry, with a long one replaced', path: `/w/${REPLACES}` },
	{ id: 'entry, long', path: `/w/${LONG}` },
	{ id: 'entry, longest', path: `/w/${LONGEST}` }
];
const HISTORIES: Case[] = [
	{ id: 'history, with misspellings', path: `/w/${REPLACES}/history` },
	{ id: 'history, long', path: `/w/${LONG}/history` },
	{ id: 'history, longest', path: `/w/${LONGEST}/history` }
];
const SUGGESTIONS: Case[] = ['open', 'edit', 'proposed', 'rejected'].map((s) => ({
	id: `suggestion, ${s}`,
	path: () => `/suggestions/${seeded.suggestions[s]}`,
	who: 'editor' as const
}));
const EVENTS: Case[] = [
	{ id: 'event, longest word', path: () => `/log/${seeded.imported}` },
	{ id: 'event, rejection', path: () => `/log/${seeded.event}` },
	{ id: 'event, role', path: () => `/log/${seeded.event + 3}` }
];
const LISTS: Case[] = [
	{ id: 'changes', path: '/changes' },
	{ id: 'log', path: '/log' },
	{ id: 'profile', path: '/u/1' },
	{ id: 'profile, long words', path: () => `/u/1?reviewed=${seeded.reviewed}` },
	{ id: 'profile, short', path: () => `/u/${seeded.ids.contributor}` },
	{ id: 'contributors', path: '/contributors' }
];

async function signIn(context: BrowserContext, baseURL: string, who: Who) {
	await context.addCookies([
		{
			name: 'toli-session',
			value: seeded.tokens[who],
			url: baseURL,
			httpOnly: true,
			sameSite: 'Lax'
		}
	]);
}

async function open(page: Page, prefix: string, c: Case) {
	const response = await page.goto(`${prefix}${typeof c.path === 'string' ? c.path : c.path()}`);
	expect(response?.status(), 'the page answers').toBe(200);
	await settled(page);
}

/** The words a page stands on their own, each with the card it must stand in. */
const WORDS = [
	['.other .spelling', '.other'],
	['.snapshot > .spelling', '.snapshot'],
	['.related .spelling', '.related a'],
	['.canvas-of-word .script', '.canvas-of-word'],
	['.head h1', 'main'],
	['.lead h1', 'main'],
	['.tile', '.tile'],
	['.panel .script', '.panel'],
	['.entries .script', '.entries li'],
	['.entry-card .script', '.entry-card'],
	['.field .spelling', '.field']
] as const;

/** What is wrong with them: broken over two columns, or out of its card. */
function broken(page: Page): Promise<string[]> {
	return page.evaluate(
		({ words, slack }) => {
			const found: string[] = [];
			for (const [selector, card] of words) {
				for (const word of document.querySelectorAll(`main ${selector}`)) {
					const text = word.querySelector('.bichig, [lang="mn-Mong"]');
					if (!text?.checkVisibility()) continue;
					const range = document.createRange();
					range.selectNodeContents(text);
					const runs = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
					if (runs.length === 0) continue;
					const name = `"${text.textContent?.trim()}" in ${selector}`;
					const columns = new Set(runs.map((r) => Math.round(r.left / 4)));
					if (Math.max(...runs.map((r) => r.left)) - Math.min(...runs.map((r) => r.left)) > 4)
						found.push(`${name} is broken over ${columns.size} columns`);
					const box = word.closest(card)?.getBoundingClientRect();
					if (!box) continue;
					const top = Math.min(...runs.map((r) => r.top));
					const bottom = Math.max(...runs.map((r) => r.bottom));
					if (top < box.top - slack || bottom > box.bottom + slack)
						found.push(
							`${name} [${Math.round(top)}, ${Math.round(bottom)}] leaves ${card} [${Math.round(box.top)}, ${Math.round(box.bottom)}]`
						);
				}
			}
			return found;
		},
		{ words: WORDS, slack: SLACK }
	);
}

test.beforeAll(async () => {
	seeded = await seed();
});

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
});

for (const language of LANGUAGES) {
	test.describe(`long words, in ${language.id}`, () => {
		for (const c of [...ENTRIES, ...HISTORIES, ...SUGGESTIONS, ...EVENTS, ...LISTS]) {
			test(c.id, async ({ page, context, baseURL }) => {
				test.setTimeout(90_000);
				if (c.who) await signIn(context, baseURL!, c.who);
				for (const size of SIZES) {
					await page.setViewportSize(size);
					await open(page, language.prefix, c);
					const place = `${c.id} in ${language.id} at ${size.width}×${size.height}`;
					expect.soft(await broken(page), place).toEqual([]);
					expect.soft(await problems(page), place).toEqual([]);
				}
			});
		}
	});
}

test.describe('on the bichig site', () => {
	for (const c of [...ENTRIES, ...HISTORIES, ...SUGGESTIONS, ...EVENTS, ...LISTS]) {
		test(`nothing on ${c.id} is below a phone on its side`, async ({ page, context, baseURL }) => {
			if (c.who) await signIn(context, baseURL!, c.who);
			for (const size of LANDSCAPE) {
				await page.setViewportSize(size);
				await open(page, '', c);
				const [whole, seen] = await page
					.locator('.canvas')
					.evaluate((e) => [e.scrollHeight, e.clientHeight]);
				expect
					.soft(whole, `${c.id} at ${size.width}×${size.height}`)
					.toBeLessThanOrEqual(seen + SLACK);
			}
		});
	}

	for (const c of [...HISTORIES, ...SUGGESTIONS, ...EVENTS]) {
		test(`the word of ${c.id} stands on a canvas as tall as the column`, async ({
			page,
			context,
			baseURL
		}) => {
			if (c.who) await signIn(context, baseURL!, c.who);
			for (const size of SIZES) {
				await page.setViewportSize(size);
				await open(page, '', c);
				const tall = await page.evaluate(() => {
					const main = document.querySelector('main')!;
					const canvas = main.querySelector('.dotted');
					const room = document.createElement('div');
					room.style.cssText = 'position:absolute;height:var(--room)';
					(main.firstElementChild ?? main).appendChild(room);
					const of = room.getBoundingClientRect().height;
					room.remove();
					return (canvas?.getBoundingClientRect().height ?? 0) / of;
				});
				expect
					.soft(tall, `${c.id} at ${size.width}×${size.height}: how much of the column it fills`)
					.toBeGreaterThan(0.95);
			}
		});
	}

	test('what people wrote is turned as a page is turned, wherever it is quoted', async ({
		page,
		context,
		baseURL
	}) => {
		await signIn(context, baseURL!, 'editor');
		await page.setViewportSize(DESKTOP);
		for (const c of [SUGGESTIONS[3], HISTORIES[2], EVENTS[1], LISTS[0]]) {
			await open(page, '', c);
			const modes = await page.evaluate(() =>
				[...document.querySelectorAll('main :is(p, div, blockquote)')]
					.filter((e) =>
						[...e.childNodes].some(
							(n) => n.nodeType === Node.TEXT_NODE && /[Ѐ-ӿ ]{40}/.test(n.textContent!)
						)
					)
					.map((e) => getComputedStyle(e).writingMode)
			);
			expect.soft(modes.length, `${c.id} quotes somebody`).toBeGreaterThan(0);
			expect.soft([...new Set(modes)], c.id).toEqual(['vertical-rl']);
		}
	});

	for (const { id, path, parts } of [
		{ id: 'log', path: '/log', parts: ['.icon', '.what', '.meta'] },
		{ id: 'changes', path: '/changes', parts: ['.icon', '.what', '.meta'] }
	]) {
		for (const size of SIZES) {
			test(`the events of ${id} keep one line at ${size.width}×${size.height}`, async ({
				page
			}) => {
				await page.setViewportSize(size);
				await open(page, '', { id, path });
				const events = await page.evaluate((parts) => {
					const ink = (e: Element) => {
						const range = document.createRange();
						range.selectNodeContents(e);
						const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
						const r = e.getBoundingClientRect();
						return {
							left: r.left,
							top: rects.length ? Math.min(...rects.map((x) => x.top)) : r.top
						};
					};
					return [...document.querySelectorAll('main .event')].map((e) => {
						const r = e.getBoundingClientRect();
						return {
							left: Math.round(r.left),
							top: r.top,
							parts: parts.map((p) => {
								const part = ink(e.querySelector(p)!);
								return { left: part.left - r.left, top: part.top - r.top };
							})
						};
					});
				}, parts);
				expect(events.length).toBeGreaterThan(3);
				const [, what, meta] = [0, 1, 2];
				for (const [i, e] of events.entries()) {
					// The title and the byline begin on one line, the same on every card.
					expect
						.soft(Math.abs(e.parts[what].top - e.parts[meta].top), `event ${i}, title and byline`)
						.toBeLessThanOrEqual(3);
					for (const [k, part] of parts.entries()) {
						expect
							.soft(Math.abs(e.parts[k].top - events[0].parts[k].top), `event ${i}, ${part}`)
							.toBeLessThanOrEqual(3);
					}
					// One under another, each part stands under the one above it.
					for (const other of events.filter((o) => o !== e && o.left === e.left)) {
						for (const [k, part] of parts.entries()) {
							expect
								.soft(Math.abs(e.parts[k].left - other.parts[k].left), `event ${i}, ${part}`)
								.toBeLessThanOrEqual(3);
						}
					}
				}
			});
		}
	}
});

for (const language of LANGUAGES) {
	test(`icons and badges stand inside their cards, in ${language.id}`, async ({ page }) => {
		test.setTimeout(90_000);
		for (const c of [LISTS[2], LISTS[3], ENTRIES[0], LISTS[0], ...HISTORIES]) {
			for (const size of SIZES) {
				await page.setViewportSize(size);
				await open(page, language.prefix, c);
				const out = await page.evaluate((slack) => {
					const found: string[] = [];
					for (const card of document.querySelectorAll(
						'main :is(.entries li, .other, .event, .snapshot)'
					)) {
						const r = card.getBoundingClientRect();
						for (const icon of card.querySelectorAll('svg, .badge')) {
							if (!icon.checkVisibility()) continue;
							const i = icon.getBoundingClientRect();
							if (
								i.left < r.left - slack ||
								i.top < r.top - slack ||
								i.right > r.right + slack ||
								i.bottom > r.bottom + slack
							)
								found.push(
									`${card.textContent?.trim().slice(0, 24)}: icon at ${Math.round(i.left)}, ${Math.round(i.top)}, card to ${Math.round(r.right)}, ${Math.round(r.bottom)}`
								);
						}
					}
					return found;
				}, SLACK);
				expect.soft(out, `${c.id} at ${size.width}×${size.height}`).toEqual([]);
			}
		}
	});

	test(`the way back from a history keeps its shape, in ${language.id}`, async ({ page }) => {
		for (const c of HISTORIES) {
			const id = /\d+/.exec(c.path as string)![0];
			for (const size of SIZES) {
				await page.setViewportSize(size);
				await open(page, language.prefix, c);
				const place = `${c.id} at ${size.width}×${size.height}`;
				const way = page.locator(`main a[href="${language.prefix}/w/${id}"]`).first();
				await expect(way, place).toBeVisible();
				const pill = await way.evaluate((e) => {
					const s = getComputedStyle(e);
					const r = e.getBoundingClientRect();
					return {
						drawn: s.boxShadow !== 'none' || parseFloat(s.borderTopWidth) > 0,
						width: r.width,
						height: r.height
					};
				});
				// A pill is one line of words; a word of any length stands on its canvas.
				if (language.id === 'bichig') expect.soft(pill.drawn, `${place}: a pill`).toBe(false);
				else {
					expect.soft(pill.height, `${place}: its height`).toBeLessThanOrEqual(56);
					expect.soft(pill.width / pill.height, `${place}: its shape`).toBeGreaterThan(2);
				}
			}
		}
	});
}
