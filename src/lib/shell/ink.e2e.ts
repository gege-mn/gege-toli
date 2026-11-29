import { expect, test } from '@playwright/test';
import { LANGUAGES, PAGES, problems, signIn, SIZES } from '../testing/ink.ts';
import { seed, type Seeded } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// No word leaves its place, on any page: the ink of every visible text stays
// inside each card, row, button or badge it is in, is not cut by a box that
// hides its overflow, and lies over no other text or icon. Every public page,
// and the account, editorial and admin pages signed in, in all three languages
// at five sizes, with the dictionary's longest words as well as short ones.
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
				for (const size of SIZES) {
					await test.step(`at ${size.width}×${size.height}`, async () => {
						await page.setViewportSize(size);
						const response = await page.goto(`${language.prefix}${path}` || '/');
						expect(response?.status(), 'the page answers').toBe(p.status ?? 200);
						const asked = new URL(`${language.prefix}${path}` || '/', baseURL);
						expect(decodeURI(new URL(page.url()).pathname), 'the page asked for').toBe(
							decodeURI(asked.pathname)
						);
						await settled(page);
						const place = `${p.id} in ${language.id} at ${size.width}×${size.height}`;
						expect.soft(await problems(page), place).toEqual([]);
					});
				}
			});
		}
	});
}
