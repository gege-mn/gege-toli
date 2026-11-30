import { expect, test, type Page } from '@playwright/test';
import { LANGUAGES, PAGES, problems, signIn, SLACK, uprightDigits } from '../testing/ink.ts';
import { seed, type Seeded } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// The pages as a reader opens them: every folded part unfolded, at once. The
// letters, the hashes and the code in them stay in their cards and the cards in
// the window, and on the bichig site they lie on their side, no digit upright.
// Then what only a list that is long or short shows: the buttons between its
// pages, and a panel no taller than its rows.

const SIZES = [
	{ width: 390, height: 844 },
	{ width: 667, height: 375 },
	{ width: 844, height: 390 },
	{ width: 1280, height: 800 },
	{ width: 1440, height: 900 }
];
const LOW = SIZES.filter((s) => s.height < 544);

const MORE: typeof PAGES = [
	{ id: 'event, role', path: (seeded) => `/log/${seeded.event + 2}` },
	{ id: 'event, entry', path: (seeded) => `/log/${seeded.event + 1}` },
	{
		id: 'admin rollback, planned for an editor',
		path: '/admin/rollback?of=3&from=2026-01-01T00:00&to=2030-01-01T00:00',
		who: 'editor'
	}
];

// The pages that fold something, whatever the language.
const FOLDED = /^(account|entry|event|log|setup|suggestion,)/;

let seeded: Seeded;

test.beforeAll(async () => {
	seeded = await seed();
});

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
});

const pathOf = (p: (typeof PAGES)[number]) =>
	typeof p.path === 'string' ? p.path : p.path(seeded);

async function open(page: Page, prefix: string, p: (typeof PAGES)[number]) {
	const response = await page.goto(prefix + pathOf(p) || '/');
	expect(response?.status(), 'the page answers').toBe(p.status ?? 200);
	await settled(page);
}

/** Unfolds every part of the page, the script field's letters apart; how many there are. */
async function unfold(page: Page): Promise<number> {
	const n = await page.evaluate(() => {
		const all = [...document.querySelectorAll<HTMLDetailsElement>('main details:not(.more-info)')];
		for (const e of all) e.open = true;
		return all.filter((e) => e.checkVisibility()).length;
	});
	await settled(page);
	return n;
}

/** How far the page reaches past what its window shows, the way it does not scroll. */
const past = (page: Page) =>
	page.evaluate(() => {
		const canvas = document.querySelector('.canvas');
		return canvas
			? canvas.scrollHeight - canvas.clientHeight
			: document.documentElement.scrollWidth - innerWidth;
	});

/** Lines of code that leave the box they are set in, or that their box cuts. */
const cutCode = (page: Page) =>
	page.evaluate(() => {
		const found: string[] = [];
		for (const e of document.querySelectorAll('main :is(pre, .input, .hash, .file)')) {
			if (!e.checkVisibility()) continue;
			const r = e.getBoundingClientRect();
			const name = `${e.tagName}.${e.className}`;
			if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)
				found.push(`${name} holds more than it shows`);
			const range = document.createRange();
			range.selectNodeContents(e);
			for (const run of range.getClientRects())
				if (
					run.left < r.left - 1 ||
					run.top < r.top - 1 ||
					run.right > r.right + 1 ||
					run.bottom > r.bottom + 1
				)
					found.push(`a line leaves ${name}`);
		}
		return [...new Set(found)];
	});

for (const language of LANGUAGES) {
	test.describe(`unfolded, in ${language.id}`, () => {
		for (const p of [...PAGES, ...MORE].filter(
			(p) => !p.status && (language.id === 'bichig' || FOLDED.test(p.id))
		)) {
			test(p.id, async ({ page, context, baseURL }) => {
				test.setTimeout(90_000);
				if (p.who) await signIn(context, baseURL!, seeded, p.who);
				for (const size of SIZES) {
					await page.setViewportSize(size);
					await open(page, language.prefix, p);
					const folded = await unfold(page);
					const place = `${p.id} in ${language.id} at ${size.width}×${size.height}`;
					if (language.id === 'bichig') {
						expect.soft(await uprightDigits(page), place).toEqual([]);
						expect.soft(await past(page), `${place}, past the window`).toBeLessThanOrEqual(SLACK);
						expect.soft(await cutCode(page), place).toEqual([]);
					} else expect.soft(folded, `${place}, folded parts`).toBeGreaterThan(0);
					if (folded > 0) expect.soft(await problems(page), place).toEqual([]);
				}
			});
		}
	});
}

test.describe('on the bichig site', () => {
	test('both buttons between the pages of a list fit a phone on its side', async ({ page }) => {
		for (const path of [`/log?before=${seeded.imported + 10}`]) {
			for (const size of LOW) {
				await page.setViewportSize(size);
				await open(page, '', { id: path, path });
				expect(await page.locator('main nav .button').count(), 'the buttons').toBe(2);
				expect
					.soft(await past(page), `${path} at ${size.width}×${size.height}`)
					.toBeLessThanOrEqual(SLACK);
			}
		}
	});

	test('an editor’s entry heads its page with its word as large as the column holds', async ({
		page,
		context,
		baseURL
	}) => {
		await signIn(context, baseURL!, seeded, 'editor');
		for (const size of SIZES) {
			await page.setViewportSize(size);
			for (const id of [3230, 19255]) {
				await open(page, '', { id: 'entry', path: `/admin/entry/${id}` });
				const word = await page.evaluate(() => {
					const e = document.querySelector('main h1 .bichig')!;
					const range = document.createRange();
					range.selectNodeContents(e);
					const runs = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
					const heading = document.querySelector('main h1')!.getBoundingClientRect();
					return {
						columns: new Set(runs.map((r) => Math.round(r.left))).size,
						end: Math.max(...runs.map((r) => r.bottom)),
						heading: heading.top,
						face: parseFloat(getComputedStyle(e).fontSize),
						canvas: document.querySelector('.canvas')!.getBoundingClientRect().bottom
					};
				});
				const place = `${id} at ${size.width}×${size.height}`;
				expect.soft(word.columns, `${place}: in one column`).toBe(1);
				expect.soft(word.end, `${place}: whole`).toBeLessThanOrEqual(word.canvas);
				const tall = word.end - word.heading;
				expect
					.soft(
						word.face >= 40 || tall > (word.canvas - word.heading) * 0.75,
						`${place}: ${Math.round(tall)}px long in ${word.face}px`
					)
					.toBe(true);
			}
		}
	});

	test('a person’s number stands by their name', async ({ page, context, baseURL }) => {
		await signIn(context, baseURL!, seeded, 'editor');
		for (const size of SIZES) {
			await page.setViewportSize(size);
			await open(page, '', { id: 'person', path: `/admin/people/${seeded.ids.contributor}` });
			const gap = await page.evaluate(() => {
				const ink = (e: Element) => {
					const range = document.createRange();
					range.selectNodeContents(e);
					return [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
				};
				const names = ink(document.querySelector('main h1 .bichig')!);
				const number = document.querySelector('main h1 .number')!.getBoundingClientRect();
				// From the nearest of the name's columns: beside its head, or under its foot.
				const under = number.top - Math.max(...names.map((r) => r.bottom));
				const beside = number.left - Math.max(...names.map((r) => r.right));
				return Math.round(Math.max(under, beside));
			});
			expect.soft(gap, `at ${size.width}×${size.height}`).toBeLessThanOrEqual(24);
		}
	});

	for (const { id, path, who } of [
		{ id: 'suggestions', path: '/suggestions', who: 'contributor' },
		{ id: 'review', path: '/review', who: 'editor' },
		{ id: 'review, split', path: '/review?tab=split', who: 'editor' }
	] as const) {
		test(`the panel of ${id} is filled with its rows`, async ({ page, context, baseURL }) => {
			await signIn(context, baseURL!, seeded, who);
			for (const size of SIZES) {
				await page.setViewportSize(size);
				await open(page, '', { id, path });
				const list = await page.evaluate(() => {
					const items = [...document.querySelectorAll('main ul:has(> li) > li')].filter((e) =>
						e.querySelector('.glyph')
					);
					const panel = items[0].parentElement!.getBoundingClientRect();
					const rows = items.map((e) => e.getBoundingClientRect());
					const first = rows.filter((r) => Math.abs(r.left - rows[0].left) < 2);
					return {
						empty: panel.bottom - Math.max(...first.map((r) => r.bottom)),
						stacked: first.length,
						// The longest run of nothing down the first column of rows.
						bare: Math.max(
							...first.map((r, i) => {
								const ink = [...items[rows.indexOf(r)].querySelectorAll('*')].map(
									(e) => e.getBoundingClientRect().bottom
								);
								return (i === first.length - 1 ? panel.bottom : r.bottom) - Math.max(...ink);
							})
						),
						panel: panel.height
					};
				});
				const place = `${id} at ${size.width}×${size.height}`;
				expect.soft(list.empty, `${place}: under its last row`).toBeLessThanOrEqual(8);
				if (size.height >= 720)
					expect.soft(list.bare / list.panel, `${place}: bare`).toBeLessThanOrEqual(0.5);
				expect.soft(list.stacked, `${place}: rows in a column`).toBe(size.height < 720 ? 1 : 2);
			}
		});
	}
});
