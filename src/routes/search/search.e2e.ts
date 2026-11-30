import { expect, test, type Page } from '@playwright/test';
import { settled } from '../../lib/testing/settle.ts';

// The home page, the search and a spelling's page, measured in all three
// languages at titem's sizes: the field whole and in the window, the first
// word found on the first screen, rows of one height, the query said back
// with a count in Latin digits, and the suggestions beside the line typed.

const SMALLEST = { width: 320, height: 568 };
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

const SLACK = 1;
const q = (text: string) => '/search?q=' + encodeURIComponent(text);

type Box = { left: number; top: number; right: number; bottom: number };

const boxOf = async (page: Page, selector: string): Promise<Box> => {
	const r = await page.locator(selector).first().boundingBox();
	if (!r) throw new Error('not shown: ' + selector);
	return { left: r.x, top: r.y, right: r.x + r.width, bottom: r.y + r.height };
};

/** The field, whole, inside the window and clear of the tool bar. */
async function fieldInSight(page: Page) {
	const size = page.viewportSize()!;
	const field = await boxOf(page, 'main form.search');
	const tray = await boxOf(page, 'nav.tray');
	expect(field.left, 'the field starts in the window').toBeGreaterThanOrEqual(-SLACK);
	expect(field.right, 'the field ends in the window').toBeLessThanOrEqual(size.width + SLACK);
	expect(field.top, 'the field is in the window').toBeGreaterThanOrEqual(-SLACK);
	expect(
		field.bottom <= tray.top + SLACK || field.left >= tray.right - SLACK,
		'the field is clear of the tool bar'
	).toBe(true);
	expect(field.bottom, 'the field ends in the window').toBeLessThanOrEqual(size.height + SLACK);
	// The smallest field keeps its keyboard and gives up the button that searches.
	const button = await boxOf(page, 'main form.search button:visible >> nth=-1');
	expect(button.right, 'the search button is inside the field').toBeLessThanOrEqual(
		field.right + SLACK
	);
}

const noMongolianDigits = async (page: Page) =>
	expect(await page.locator('main').innerText()).not.toMatch(/[᠐-᠙]/);

for (const language of LANGUAGES) {
	const { prefix, vertical } = language;
	const at = (path: string) => prefix + path;
	test.describe(`${language.id}: home, search and spellings`, () => {
		for (const size of [SMALLEST, ...SIZES]) {
			test.describe(`${size.width}×${size.height}, the field`, () => {
				test.use({ viewport: size });

				test('the home page opens on its field and real words', async ({ page }) => {
					await page.goto(prefix || '/');
					await settled(page);
					await fieldInSight(page);
					await noMongolianDigits(page);
					const keys = await boxOf(page, 'main form.search .keys');
					const field = await boxOf(page, 'main form.search');
					expect(keys.right, 'the bichig keyboard is inside the field').toBeLessThanOrEqual(
						field.right + SLACK
					);
					// Words ruled lately, never an empty "no changes".
					expect(await page.locator('main .entry-list li').count()).toBeGreaterThan(0);
					if (!vertical) {
						const wider = await page.evaluate(
							() => document.documentElement.scrollWidth - window.innerWidth
						);
						expect(wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					}
				});

				test('the bichig keyboard opens as large as it needs, its button in sight', async ({
					page
				}) => {
					await page.goto(prefix || '/');
					await settled(page);
					await page.locator('main form.search .keys').first().click();
					await expect(page.locator('dialog[open] .script-input')).toBeVisible();
					await settled(page);
					const screen = page.viewportSize()!;
					const whole = async (when: string) => {
						const dialog = await boxOf(page, 'dialog[open]');
						const button = await boxOf(page, 'dialog[open] footer button');
						const scroller = await boxOf(page, 'dialog[open] .body');
						expect(dialog.left, when).toBeGreaterThanOrEqual(-SLACK);
						expect(dialog.top, when).toBeGreaterThanOrEqual(-SLACK);
						expect(dialog.right, when).toBeLessThanOrEqual(screen.width + SLACK);
						expect(dialog.bottom, when).toBeLessThanOrEqual(screen.height + SLACK);
						expect(button.right, `the button, ${when}`).toBeLessThanOrEqual(dialog.right + SLACK);
						expect(button.bottom, `the button, ${when}`).toBeLessThanOrEqual(dialog.bottom + SLACK);
						expect(
							button.left < scroller.right - SLACK &&
								scroller.left < button.right - SLACK &&
								button.top < scroller.bottom - SLACK &&
								scroller.top < button.bottom - SLACK,
							`the button over what scrolls, ${when}`
						).toBe(false);
						return dialog;
					};
					const opened = await whole('opened');
					if (vertical && screen.width >= 1280)
						expect(opened.right - opened.left, 'as wide as what it holds').toBeLessThan(
							screen.width * 0.7
						);
					await page.locator('dialog .roman').fill('mongγul');
					await page.locator('dialog summary').click();
					await settled(page);
					await whole('its details open');
				});
			});
		}

		for (const size of SIZES) {
			test.describe(`${size.width}×${size.height}`, () => {
				test.use({ viewport: size });

				test('a search says back what was asked and lists rows of one height', async ({ page }) => {
					await page.goto(at(q('гал')));
					await settled(page);
					await fieldInSight(page);
					await noMongolianDigits(page);
					await expect(page.locator('.found .query')).toContainText('гал');
					expect(await page.locator('.found .count').innerText()).toMatch(/\d/);
					const first = await boxOf(page, 'main .entry-list li');
					const tray = await boxOf(page, 'nav.tray');
					const screen = page.viewportSize()!;
					expect(first.left, 'the first word is in the window').toBeGreaterThanOrEqual(-SLACK);
					expect(first.right, 'the first word is in the window').toBeLessThanOrEqual(
						screen.width + SLACK
					);
					if (screen.height > 500) {
						expect(first.top, 'the first word is on the first screen').toBeLessThan(tray.top);
					}
					const sizes = await page.locator('main .entry-list li').evaluateAll((items) =>
						items.slice(0, 12).map((li) => {
							const r = li.getBoundingClientRect();
							return Math.round(li.closest('.v') ? r.width : r.height);
						})
					);
					// Across, rows are one height; in columns, tiles are one width.
					expect(Math.max(...sizes) - Math.min(...sizes), 'uneven rows').toBeLessThanOrEqual(2);
				});

				test('a search for nothing says what found nothing, and what to do', async ({ page }) => {
					await page.goto(at(q('жмхщ')));
					await settled(page);
					await fieldInSight(page);
					await expect(page.locator('main')).toContainText('жмхщ');
					await expect(page.locator(`main a[href="${prefix}/new"]`)).toBeVisible();
				});

				test('a spelling of several words lists them all', async ({ page }) => {
					await page.goto(at('/s/' + encodeURIComponent('аа')));
					await settled(page);
					expect(await page.locator('main .entry-list li').count()).toBeGreaterThan(1);
					const first = await boxOf(page, 'main .entry-list li');
					expect(first.right).toBeLessThanOrEqual(page.viewportSize()!.width + SLACK);
					await noMongolianDigits(page);
				});

				test('a spelling of no word says so, with a field to search', async ({ page }) => {
					const response = await page.goto(at('/s/' + encodeURIComponent('жмхщ')));
					expect(response?.status()).toBe(404);
					await settled(page);
					await fieldInSight(page);
					await expect(page.locator(`main a[href="${prefix}/new"]`)).toBeVisible();
				});
			});
		}

		test.describe('on a phone', () => {
			test.use({ viewport: { width: 390, height: 844 } });

			test('the suggestions open beside what is typed, in the window', async ({ page }) => {
				await page.goto(prefix || '/');
				await settled(page);
				const input = page.locator('main form.search input');
				await expect(input).toHaveAttribute('role', 'combobox');
				await input.pressSequentially('гал', { delay: 40 });
				const list = page.locator('main [role="listbox"]');
				await expect(list).toBeVisible();
				const box = await boxOf(page, 'main [role="listbox"]');
				const field = await boxOf(page, 'main form.search .bar');
				if (vertical) {
					expect(box.left, 'the list starts right of the field').toBeGreaterThanOrEqual(
						field.right - SLACK
					);
					expect(Math.abs(box.top - field.top), 'level with its top').toBeLessThanOrEqual(SLACK);
				} else {
					expect(box.top, 'the list starts under the field').toBeGreaterThanOrEqual(
						field.bottom - SLACK
					);
				}
				expect(box.left).toBeGreaterThanOrEqual(-SLACK);
				expect(box.right).toBeLessThanOrEqual(390 + SLACK);
				expect(box.bottom, 'the list ends in the window').toBeLessThanOrEqual(844 + SLACK);
				// The tool bar steps aside while a search is typed, and comes back after.
				await expect(page.locator('nav.tray')).toBeHidden();
				await input.blur();
				await expect(page.locator('nav.tray')).toBeVisible();
			});
		});
	});
}

test.describe('the bichig field stands in a column', () => {
	const PAGES = ['/', '/search', q('гал'), '/w/3230', '/s/' + encodeURIComponent('жмхщ'), '/nope'];
	for (const size of [SMALLEST, ...SIZES]) {
		test(`at ${size.width}×${size.height}`, async ({ page }) => {
			await page.setViewportSize(size);
			for (const path of PAGES) {
				await page.goto(path);
				await settled(page);
				const input = page.locator('main form.search input');
				expect(await input.evaluate((e) => getComputedStyle(e).writingMode), path).toBe(
					'vertical-lr'
				);
				const bar = await boxOf(page, 'main form.search .bar');
				const tall = bar.bottom - bar.top;
				expect(tall, `${path}: a column`).toBeGreaterThan(3 * (bar.right - bar.left));
				// All of the page's height, as its other columns have it.
				const room = await page.locator('.canvas').evaluate((c) => {
					const style = getComputedStyle(c);
					return c.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
				});
				expect(Math.abs(tall - room), `${path}: as tall as the page`).toBeLessThanOrEqual(2);
				const typed = (await input.boundingBox())!;
				expect(typed.height, `${path}: room to type`).toBeGreaterThan(96);
			}
		});
	}

	test('and the home page’s columns end level with it', async ({ page }) => {
		for (const size of [SIZES[2], SIZES[3], { width: 1920, height: 1080 }]) {
			await page.setViewportSize(size);
			await page.goto('/');
			await settled(page);
			const bar = await boxOf(page, 'main form.search .bar');
			for (const part of ['.glance', '.paths .cards']) {
				const box = await boxOf(page, `main ${part}`);
				expect(Math.abs(box.top - bar.top), `${part}, its top`).toBeLessThanOrEqual(2);
				expect(Math.abs(box.bottom - bar.bottom), `${part}, its foot`).toBeLessThanOrEqual(2);
			}
			const list = await boxOf(page, 'main .ruled .entry-list');
			expect(Math.abs(list.bottom - bar.bottom), 'the list, its foot').toBeLessThanOrEqual(6);
			const feet = await page
				.locator('main .statuses .number')
				.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().bottom));
			expect(Math.max(...feet) - Math.min(...feet), 'the numbers end level').toBeLessThanOrEqual(1);
		}
	});

	test('its caret goes up and down, past a letter and its selector together', async ({ page }) => {
		await page.goto('/');
		await settled(page);
		const input = page.locator('main form.search input');
		await expect(input).toHaveAttribute('role', 'combobox');
		await input.fill('\u1830\u1820\u1836\u180B\u1822');
		const at = () =>
			input.evaluate((e) => [
				(e as HTMLInputElement).selectionStart,
				(e as HTMLInputElement).selectionEnd
			]);
		await page.keyboard.press('ArrowUp');
		expect(await at()).toEqual([4, 4]);
		await page.keyboard.press('ArrowUp');
		expect(await at()).toEqual([2, 2]);
		await page.keyboard.press('Shift+ArrowDown');
		expect(await at()).toEqual([2, 4]);
		await page.keyboard.press('ArrowUp');
		expect(await at()).toEqual([2, 2]);
	});

	test('what is typed past its foot is kept in sight', async ({ page }) => {
		await page.setViewportSize({ width: 844, height: 390 });
		await page.goto('/');
		await settled(page);
		const input = page.locator('main form.search input');
		await input.click();
		await page.keyboard.type('хайрцаглагдсан хайрцаглагдсан хайрцаглагдсан');
		const scrolled = await input.evaluate((e) => [e.scrollTop, e.scrollHeight - e.clientHeight]);
		expect(scrolled[1]).toBeGreaterThan(0);
		expect(scrolled[0]).toBeGreaterThanOrEqual(scrolled[1] - 2);
	});
});

/** Every bichig list on a page: its panel, and each tile's box. */
const listBoxes = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll('main .entry-list.v')].map((panel) => {
			const box = (r: DOMRect) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
			return {
				panel: box(panel.getBoundingClientRect()),
				items: [...panel.querySelectorAll('li')].map((li) => box(li.getBoundingClientRect()))
			};
		})
	);

test.describe('bichig lists stay on their panels', () => {
	const PAGES = [
		'/',
		q('гал'),
		q('ийм'),
		q('гал') + '&offset=20',
		q('жмхщ'),
		'/s/' + encodeURIComponent('аа')
	];
	const AT = [
		{ width: 320, height: 568 },
		{ width: 390, height: 844 },
		{ width: 844, height: 390 },
		{ width: 1024, height: 700 },
		{ width: 1280, height: 800 },
		{ width: 1440, height: 900 },
		{ width: 1920, height: 1080 }
	];
	for (const size of AT) {
		test(`at ${size.width}×${size.height}`, async ({ page }) => {
			await page.setViewportSize(size);
			for (const path of PAGES) {
				await page.goto(path);
				await settled(page);
				const lists = await listBoxes(page);
				const out: string[] = [];
				for (const [i, { panel, items }] of lists.entries()) {
					for (const [j, item] of items.entries()) {
						if (
							item.left < panel.left - SLACK ||
							item.right > panel.right + SLACK ||
							item.top < panel.top - SLACK ||
							item.bottom > panel.bottom + SLACK
						)
							out.push(`${path}: list ${i}, item ${j}`);
					}
					// No panel lies over the next.
					const next = lists[i + 1]?.panel;
					if (next && next.left < panel.right - SLACK && next.top < panel.bottom - SLACK)
						out.push(`${path}: list ${i} runs under list ${i + 1}`);
				}
				expect(out, 'tiles outside their panel').toEqual([]);
			}
		});
	}

	test('a spelling on a narrow phone shows the first of its words', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await page.goto('/s/' + encodeURIComponent('аа'));
		await settled(page);
		const tile = (await page.locator('main .entry .main').first().boundingBox())!;
		expect(tile.x + tile.width, 'the first word and its caption').toBeLessThanOrEqual(320 + SLACK);
	});

	test('a short list is only as tall as its tiles', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/s/' + encodeURIComponent('аа'));
		await settled(page);
		const [list] = await listBoxes(page);
		const last = list.items.at(-1)!;
		expect(list.panel.bottom - last.bottom, 'no empty panel under the tiles').toBeLessThan(40);
	});
});

test('the home page and the about page count the same words', async ({ page }) => {
	await page.goto('/en');
	const home = (await page.locator('main .counts h2').innerText()).match(/[\d,]+/)?.[0];
	await page.goto('/en/about');
	expect(home).toBeTruthy();
	await expect(page.locator('main')).toContainText(home!);
});
