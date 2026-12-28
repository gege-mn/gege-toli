import { expect, test, type Page } from '@playwright/test';
import { LANGUAGES } from '../testing/ink.ts';
import { settled } from '../testing/settle.ts';

// What every page has, used as a reader does: the search and its matches, the bichig keyboard,
// the shelf of words, the language switch; and that nothing moves as a page comes in.

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
const SIZES = [PHONE, DESKTOP];

const inWindow = (page: Page, selector: string) =>
	page.locator(selector).evaluateAll((all) =>
		all.every((e) => {
			const r = e.getBoundingClientRect();
			return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1;
		})
	);

/** How far the current word stands from the middle of the shelf. */
const offMiddle = (page: Page) =>
	page.evaluate(() => {
		const strip = document.querySelector('.shelf .strip')!.getBoundingClientRect();
		const word = document.querySelector('.shelf [aria-current="page"]')!.getBoundingClientRect();
		return Math.round((word.left + word.right) / 2 - (strip.left + strip.right) / 2);
	});

/** How much of the page has moved since it began to come in, as browsers score it. */
const shifted = (page: Page) =>
	page.evaluate(
		() =>
			new Promise<number>((done) => {
				let sum = 0;
				new PerformanceObserver((list) => {
					for (const entry of list.getEntries())
						sum += (entry as PerformanceEntry & { value: number }).value;
				}).observe({ type: 'layout-shift', buffered: true });
				setTimeout(() => done(sum), 100);
			})
	);

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const language of LANGUAGES) {
	const at = (path: string) => `${language.prefix}${path}` || '/';

	for (const size of SIZES) {
		test.describe(`${language.id} at ${size.width}×${size.height}`, () => {
			test.use({ viewport: size });

			for (const path of ['', '/w/12299', '/w/19786?tab=phrases', '/search?q=ном', '/names'])
				test(`nothing moves as ${path || 'the home page'} comes in`, async ({ page }) => {
					await page.goto(at(path));
					await settled(page);
					expect(await shifted(page)).toBeLessThan(0.01);
				});

			test('what matches stands under the field as one types, and the keys walk along it', async ({
				page
			}) => {
				await page.goto(at('/about'));
				await settled(page);
				const field = page.getByRole('combobox');
				await field.fill('ном');
				const options = page.getByRole('option');
				await expect(options.first()).toBeVisible();
				await expect(options.first()).toHaveAttribute('aria-selected', 'true');
				expect(await inWindow(page, '[role="option"][aria-selected="true"]')).toBe(true);
				const under = async () => {
					const [line, first] = await Promise.all([
						field.boundingBox(),
						options.first().boundingBox()
					]);
					return first!.y - (line!.y + line!.height);
				};
				expect(await under()).toBeGreaterThanOrEqual(0);
				expect(await under()).toBeLessThan(40);
				await field.press('ArrowRight');
				await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
				await field.press('ArrowLeft');
				await field.press('Enter');
				await expect(page).toHaveURL(new RegExp(`${language.prefix}/w/\\d+$`));
				await expect(field).toHaveValue('ном');
				await expect(page.getByRole('listbox')).toHaveCount(0);
			});

			test('the closest words stand there when nothing matches, none of them taken by Enter', async ({
				page
			}) => {
				await page.goto(at('/about'));
				await settled(page);
				const field = page.getByRole('combobox');
				const options = page.getByRole('option');
				// Inside entries, where the search page finds it too.
				await field.fill('ард улс');
				await expect(page.locator('[role="option"].all')).toBeVisible();
				await expect(page.locator('.matches .none')).toHaveCount(0);
				await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);
				await field.fill('монгл');
				await expect(page.locator('.matches .none')).toBeVisible();
				await expect(options.filter({ hasText: 'монгол' }).first()).toBeVisible();
				await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);
				expect(await inWindow(page, '.matches .none')).toBe(true);
				await field.press('Escape');
				await expect(options.first()).toBeHidden();
				await expect(field).toHaveValue('монгл');
				await field.press('Enter');
				await expect(page).toHaveURL(new RegExp(`${language.prefix}/search\\?q=`));
			});

			test('the word of the page stands in the middle of its shelf', async ({ page }) => {
				await page.goto(at('/w/12299'));
				await settled(page);
				expect(Math.abs(await offMiddle(page))).toBeLessThanOrEqual(2);
				const stood = await page.locator('.shelf li').count();
				const next = page.locator('.shelf li:has([aria-current="page"]) + li a');
				const href = await next.getAttribute('href');
				await next.click();
				await expect(page).toHaveURL(new RegExp(`${href}$`));
				await expect(page.locator(`.shelf a[href="${href}"]`)).toHaveAttribute(
					'aria-current',
					'page'
				);
				await expect.poll(() => offMiddle(page).then(Math.abs)).toBeLessThanOrEqual(2);
				// On a wide window more words come in on the way, and leave it there.
				if (size.width > 1000)
					await expect.poll(() => page.locator('.shelf li').count()).toBeGreaterThan(stood);
				expect(Math.abs(await offMiddle(page))).toBeLessThanOrEqual(2);
			});

			test('the shelf goes on at both ends, and stays where it was', async ({ page }) => {
				await page.goto(at('/w/12299'));
				await settled(page);
				const words = page.locator('.shelf li');
				const before = await words.count();
				const strip = page.locator('.shelf .strip');
				await strip.evaluate((e) => e.scrollTo({ left: e.scrollWidth, behavior: 'instant' }));
				await expect.poll(() => words.count()).toBeGreaterThan(before);
				const after = await words.count();
				await strip.evaluate((e) => e.scrollTo({ left: 0, behavior: 'instant' }));
				await expect.poll(() => words.count()).toBeGreaterThan(after);
				// The words that came in stand before what was seen, which has not moved.
				await expect.poll(() => strip.evaluate((e) => e.scrollLeft)).toBeGreaterThan(400);
			});

			test('the bichig keyboard opens in the window and writes what is searched', async ({
				page
			}) => {
				await page.goto(at('/about'));
				await settled(page);
				await page
					.locator('header')
					.getByRole('button', { name: /бичгээр|bichig/i })
					.click();
				const dialog = page.getByRole('dialog');
				await expect(dialog).toBeVisible();
				expect(await inWindow(page, 'dialog[open]')).toBe(true);
				expect(
					await inWindow(page, 'dialog[open] button[type="submit"], dialog[open] footer button')
				).toBe(true);
			});
		});
	}

	test(`one types at once on the home page, and on no other: ${language.id}`, async ({ page }) => {
		// The scripts come late, once something is typed.
		let come = () => {};
		const late = new Promise<void>((resolve) => (come = resolve));
		await page.route('**/*.js', async (route) => {
			await late;
			await route.continue().catch(() => {});
		});
		await page.goto(at(''), { waitUntil: 'commit' });
		const field = page.locator('header input[name="q"]');
		await expect(field).toBeFocused();
		await page.keyboard.type('ном');
		come();
		await expect(page.getByRole('option').first()).toBeVisible();
		await expect(field).toHaveValue('ном');
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(new RegExp(`${language.prefix}/w/\\d+$`));
		await settled(page);
		await expect(field).not.toBeFocused();
		await page.locator('header a.home').click();
		await expect(page).toHaveURL(new RegExp(`${at('')}$`));
		await expect(field).toBeFocused();
		await expect(field).toHaveValue('');
	});

	test(`what was typed on another page does not follow one home: ${language.id}`, async ({
		page
	}) => {
		const field = page.getByRole('combobox');
		for (const path of ['/w/12299', '/about']) {
			await page.goto(at(path));
			await settled(page);
			await field.fill('ном');
			await expect(page.getByRole('option').first()).toBeVisible();
			await page.locator('header a.home').click();
			await expect(page).toHaveURL(new RegExp(`${at('')}$`));
			await expect(field).toBeFocused();
			await expect(field).toHaveValue('');
			await expect(page.getByRole('listbox')).toHaveCount(0);
		}
	});

	test(`what is typed while home is on its way stays: ${language.id}`, async ({ page }) => {
		let come = () => {};
		const slow = new Promise<void>((resolve) => (come = resolve));
		await page.goto(at('/about'));
		await settled(page);
		await page.route(/__data\.json/, async (route) => {
			await slow;
			await route.continue().catch(() => {});
		});
		await page.locator('header a.home').click();
		const field = page.getByRole('combobox');
		await field.click();
		await page.keyboard.type('мон');
		await expect(page).toHaveURL(/\/about$/);
		come();
		await expect(page).toHaveURL(new RegExp(`${at('')}$`));
		await expect(field).toBeFocused();
		await page.keyboard.type('гол');
		await expect(field).toHaveValue('монгол');
	});

	test(`the script stands in the face one chooses, and stays in it: ${language.id}`, async ({
		page
	}) => {
		const face = () =>
			page
				.locator('.shelf .spelling')
				.first()
				.evaluate((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g, ''));
		const choose = (name: string) =>
			page.getByRole('contentinfo').locator('label', { hasText: name }).click();
		await page.goto(at('/w/12299'));
		await settled(page);
		expect(await face()).toBe('Bulga');
		await choose('Zuram');
		await expect.poll(face).toBe('Zuram');
		await page.reload();
		await settled(page);
		expect(await face()).toBe('Zuram');
		await expect(page.getByRole('radio', { name: 'Zuram' })).toBeChecked();
		await choose('Bulga');
		await expect.poll(face).toBe('Bulga');
		expect((await page.context().cookies()).filter((c) => c.name === 'toli-face')).toEqual([]);
	});

	test(`the keys walk along the shelf, one stop for all of it: ${language.id}`, async ({
		page
	}) => {
		await page.goto(at('/w/12299'));
		await settled(page);
		await page.locator('.shelf [aria-current="page"]').focus();
		const next = await page
			.locator('.shelf li:has([aria-current="page"]) + li a')
			.getAttribute('data-id');
		await page.keyboard.press('ArrowRight');
		await expect(page.locator(`.shelf a[data-id="${next}"]`)).toBeFocused();
		await expect(page.locator('.shelf a[tabindex="0"]')).toHaveCount(1);
	});

	test(`the tabs of a word stand still over what they lead to: ${language.id}`, async ({
		page
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto(at('/w/19786'));
		await settled(page);
		const tabs = page.locator('nav.tabs.large');
		const phrases = page.locator('main .content li[lang="mn-Cyrl"], main .content .standing li');
		const field = page.locator('main input[name="q"]');
		const from = await tabs.boundingBox();
		await tabs.locator('a[href$="?tab=phrases"]').click();
		await expect(page).toHaveURL(/\?tab=phrases$/);
		await settled(page);
		expect(await tabs.boundingBox()).toEqual(from);
		// The list follows what is typed, which the address keeps once it is entered.
		const all = await phrases.count();
		await field.fill('цай');
		await expect.poll(() => phrases.count()).toBeLessThan(all / 4);
		await expect(page).toHaveURL(/\?tab=phrases$/);
		await field.press('Enter');
		await expect(page).toHaveURL(/\?tab=phrases&q=/);
		await page.locator('main nav.ways a').nth(1).click();
		await expect(page).toHaveURL(/\?tab=phrases&of=1&q=/);
		await expect(field).toHaveValue('цай');
		// Narrowing is no page of its own to go back through; a tab is.
		await page.goBack();
		await expect(page).toHaveURL(new RegExp(`${language.prefix}/w/19786$`));
		await page.goForward();
		await expect(field).toHaveValue('цай');
	});

	test(`the language switch leads to the same page: ${language.id}`, async ({ page }) => {
		await page.goto(at('/w/12299'));
		const open = page.locator('header button.open');
		await open.click();
		for (const other of LANGUAGES)
			await expect(
				page.locator(`header a[hreflang][href="${other.prefix}/w/12299"]`)
			).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('header a[hreflang]').first()).toBeHidden();
		await expect(open).toBeFocused();
	});

	test(`the first stop of the keyboard leads past the head: ${language.id}`, async ({ page }) => {
		await page.goto(at('/about'));
		await settled(page);
		await page.keyboard.press('Tab');
		await expect(page.locator('.skip')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.locator('main')).toBeFocused();
	});
}

test.describe('without scripts', () => {
	test.use({ javaScriptEnabled: false, viewport: DESKTOP });
	for (const { id, prefix } of LANGUAGES)
		test(`the parts of a word are links and a form: ${id}`, async ({ page }) => {
			await page.goto(`${prefix}/w/19786`);
			const strip = (await page.locator('.shelf .strip').boundingBox())!;
			const word = (await page.locator('.shelf [aria-current="page"]').boundingBox())!;
			expect(Math.abs(word.x + word.width / 2 - (strip.x + strip.width / 2))).toBeLessThan(3);
			await page.locator('nav.tabs.large a[href$="?tab=phrases"]').click();
			const phrases = page.locator('main .content li[lang="mn-Cyrl"], main .content .standing li');
			const all = await phrases.count();
			await page.locator('main nav.ways a').nth(1).click();
			await expect(page).toHaveURL(/\?tab=phrases&of=1$/);
			const some = await phrases.count();
			expect(some).toBeLessThan(all);
			await page.locator('main input[name="q"]').fill('цай');
			await page.locator('main input[name="q"]').press('Enter');
			await expect(page).toHaveURL(/\?tab=phrases&q=[^&]+&of=1$/);
			expect(await phrases.count()).toBeLessThan(some);
		});
});

test('a title in bichig is bold in the face that has a bold, and not in Zuram', async ({
	page
}) => {
	const weights = () =>
		page.evaluate(() =>
			['h1 .mongol', 'main h2 .mongol', '.prose strong', '.prose p'].map(
				(what) => getComputedStyle(document.querySelector(what)!).fontWeight
			)
		);
	await page.goto('/about');
	await settled(page);
	expect(await weights()).toEqual(['600', '600', '600', '400']);
	await page.getByRole('contentinfo').locator('label', { hasText: 'Zuram' }).click();
	await expect.poll(weights).toEqual(['400', '400', '400', '400']);
});

test('a browser that reads Cyrillic is offered it once, in the head, and nothing moves', async ({
	browser
}) => {
	for (const width of [320, 390, 1280]) {
		const context = await browser.newContext({
			locale: 'mn-MN',
			viewport: { width, height: 800 }
		});
		const page = await context.newPage();
		await page.goto('/w/12299');
		const offer = page.locator('.offer');
		await expect(offer.locator('a')).toHaveAttribute('href', '/mn/w/12299');
		expect(await shifted(page), String(width)).toBeLessThan(0.01);
		const inside = await offer.evaluate((el) => {
			const own = el.getBoundingClientRect();
			const next = el.nextElementSibling!.getBoundingClientRect();
			return own.left >= 0 && own.right <= next.left && next.right <= innerWidth;
		});
		expect(inside, String(width)).toBe(true);
		await offer.locator('button').click();
		await expect(offer).toHaveCount(0);
		await page.reload();
		await settled(page);
		await expect(offer).toHaveCount(0);
		await context.close();
	}
});
