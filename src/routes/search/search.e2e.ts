import { expect, test, type Page } from '@playwright/test';

// The home page, the search and a spelling's page, measured in all three
// languages at titem's sizes: the field whole and in the window, the first
// word found on the first screen, rows of one height, the query said back
// with a count in Latin digits, and the suggestions under the field.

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

const settle = async (page: Page) => {
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(200);
};

/** The field, whole, inside the window and clear of the tool bar. */
async function fieldInSight(page: Page) {
	const size = page.viewportSize()!;
	const field = await boxOf(page, 'main form.search');
	const tray = await boxOf(page, 'nav.tray');
	expect(field.left, 'the field starts in the window').toBeGreaterThanOrEqual(-SLACK);
	expect(field.right, 'the field ends in the window').toBeLessThanOrEqual(size.width + SLACK);
	expect(field.top, 'the field is in the window').toBeGreaterThanOrEqual(-SLACK);
	expect(field.bottom, 'the field is clear of the tool bar').toBeLessThanOrEqual(tray.top + SLACK);
	const button = await boxOf(page, 'main form.search button[type="submit"]');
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
		for (const size of SIZES) {
			test.describe(`${size.width}×${size.height}`, () => {
				test.use({ viewport: size });

				test('the home page opens on its field and real words', async ({ page }) => {
					await page.goto(prefix || '/');
					await settle(page);
					await fieldInSight(page);
					await noMongolianDigits(page);
					// Words ruled lately, never an empty "no changes".
					expect(await page.locator('main .entry-list li').count()).toBeGreaterThan(0);
					if (!vertical) {
						const wider = await page.evaluate(
							() => document.documentElement.scrollWidth - window.innerWidth
						);
						expect(wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					}
				});

				test('a search says back what was asked and lists rows of one height', async ({ page }) => {
					await page.goto(at(q('гал')));
					await settle(page);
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
					await settle(page);
					await fieldInSight(page);
					await expect(page.locator('main')).toContainText('жмхщ');
					await expect(page.locator(`main a[href="${prefix}/new"]`)).toBeVisible();
				});

				test('a spelling of several words lists them all', async ({ page }) => {
					await page.goto(at('/s/' + encodeURIComponent('аа')));
					await settle(page);
					expect(await page.locator('main .entry-list li').count()).toBeGreaterThan(1);
					const first = await boxOf(page, 'main .entry-list li');
					expect(first.right).toBeLessThanOrEqual(page.viewportSize()!.width + SLACK);
					await noMongolianDigits(page);
				});

				test('a spelling of no word says so, with a field to search', async ({ page }) => {
					const response = await page.goto(at('/s/' + encodeURIComponent('жмхщ')));
					expect(response?.status()).toBe(404);
					await settle(page);
					await fieldInSight(page);
					await expect(page.locator(`main a[href="${prefix}/new"]`)).toBeVisible();
				});
			});
		}

		test.describe('on a phone', () => {
			test.use({ viewport: { width: 390, height: 844 } });

			test('the suggestions open under the field, in the window', async ({ page }) => {
				await page.goto(prefix || '/');
				await settle(page);
				const input = page.locator('main form.search input');
				await expect(input).toHaveAttribute('role', 'combobox');
				await input.pressSequentially('гал', { delay: 40 });
				const list = page.locator('main [role="listbox"]');
				await expect(list).toBeVisible();
				const box = await boxOf(page, 'main [role="listbox"]');
				const field = await boxOf(page, 'main form.search .bar');
				const tray = await boxOf(page, 'nav.tray');
				expect(box.top, 'the list starts under the field').toBeGreaterThanOrEqual(
					field.bottom - SLACK
				);
				expect(box.left).toBeGreaterThanOrEqual(-SLACK);
				expect(box.right).toBeLessThanOrEqual(390 + SLACK);
				expect(box.bottom, 'the list ends above the tool bar').toBeLessThanOrEqual(
					tray.top + SLACK
				);
			});
		});
	});
}

test('the home page and the about page count the same words', async ({ page }) => {
	await page.goto('/en');
	const home = (await page.locator('main .counts h2').innerText()).match(/[\d,]+/)?.[0];
	await page.goto('/en/about');
	expect(home).toBeTruthy();
	await expect(page.locator('main')).toContainText(home!);
});
