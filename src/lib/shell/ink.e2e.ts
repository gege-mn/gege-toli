import { expect, test } from '@playwright/test';
import { LANGUAGES, PAGES, problems, signIn, SIZES, uprightDigits } from '../testing/ink.ts';
import { seed, type Seeded } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// Every page in every language at five sizes, as it opens and with every folded part
// unfolded: no page is wider than its window, no word leaves its row, button or the window,
// is cut or lies over another, and on the bichig site numbers among the columns lie on their
// side. With the dictionary's longest words as well as short ones.
//
// How ink is measured: `../testing/ink.ts`.

let seeded: Seeded;

test.beforeAll(async () => {
	seeded = await seed();
});

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	// The check's widget loads from Cloudflare; the page must stand without it.
	await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
});

for (const language of LANGUAGES) {
	test.describe(`every word in its place, in ${language.id}`, () => {
		for (const p of PAGES) {
			test(p.id, async ({ page, context, baseURL }) => {
				test.setTimeout(90_000);
				if (p.who) await signIn(context, baseURL!, seeded, p.who);
				const path = typeof p.path === 'string' ? p.path : p.path(seeded);
				await page.setViewportSize(SIZES[0]);
				const response = await page.goto(`${language.prefix}${path}` || '/');
				expect(response?.status(), 'the page answers').toBe(p.status ?? 200);
				const asked = new URL(`${language.prefix}${path}` || '/', baseURL);
				expect(decodeURI(new URL(page.url()).pathname), 'the page asked for').toBe(
					decodeURI(asked.pathname)
				);
				const folds = page.locator('main details');
				for (const unfolded of (await folds.count()) > 0 ? [false, true] : [false]) {
					if (unfolded)
						await folds.evaluateAll((all) =>
							(all as HTMLDetailsElement[]).forEach((fold) => (fold.open = true))
						);
					for (const size of SIZES) {
						await page.setViewportSize(size);
						await settled(page);
						const place = `${size.width}×${size.height}${unfolded ? ', unfolded' : ''}`;
						expect.soft(await problems(page), place).toEqual([]);
					}
				}
				if (language.id === 'bichig')
					expect.soft(await uprightDigits(page), 'numbers in the columns').toEqual([]);
			});
		}
	});
}
