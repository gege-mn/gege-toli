import { expect, test, type Page } from '@playwright/test';

// The pages of the dictionary's activity, measured: the changes, the log and
// one event of it, the contributors and a profile, in all three languages.
// Each reads as words, not as data: no machine times, no whole hashes and no
// Mongolian digits in sight, nothing running off the window, on the bichig
// site no Cyrillic but data, and on the first screen what the page is for.

const SIZES = [
	{ width: 320, height: 568 },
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

/** Each page, and what its first screen must show of what it is for. */
const PAGES = [
	{ id: 'changes', path: '/changes', first: 'main .events > :first-child' },
	{ id: 'log', path: '/log', first: 'main ol.events > li:first-child' },
	{ id: 'event', path: '/log/1', first: 'main h1' },
	{ id: 'contributors', path: '/contributors', first: 'main .person' },
	{ id: 'profile', path: '/u/1', first: 'main h1' }
];

type Box = { what: string; left: number; top: number; right: number; bottom: number };

async function measure(page: Page) {
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(200);
	return page.evaluate(() => {
		const label = (e: Element) =>
			e.tagName.toLowerCase() +
			(typeof e.className === 'string' && e.className
				? '.' + e.className.trim().split(/\s+/).join('.')
				: '');
		const hidden = (e: Element) =>
			!!e.closest('.vh, details:not([open]) > :not(summary), [hidden]') ||
			getComputedStyle(e).visibility === 'hidden';
		const texts: Box[] = [];
		const strays: string[] = [];
		const digits: string[] = [];
		const main = document.querySelector('main')!;
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const parent = node.parentElement;
			const text = node.textContent?.trim() ?? '';
			if (!parent || !text || hidden(parent)) continue;
			if (/[᠐-᠙]/.test(text)) digits.push(text);
			// Cyrillic on the bichig site is data marked as such (a word's spelling, a name).
			if (
				/[А-Яа-яЁёӨөҮү]/.test(text) &&
				parent.closest('[lang]')?.getAttribute('lang') !== 'mn-Cyrl'
			)
				strays.push(text);
			range.selectNodeContents(node);
			const vertical = getComputedStyle(parent).writingMode.startsWith('vertical');
			const own = parent.getBoundingClientRect();
			for (const r of range.getClientRects()) {
				if (!r.width || !r.height) continue;
				texts.push(
					vertical
						? {
								what: label(parent),
								left: own.left,
								top: r.top,
								right: own.right,
								bottom: r.bottom
							}
						: { what: label(parent), left: r.left, top: r.top, right: r.right, bottom: r.bottom }
				);
			}
		}
		const tray = document.querySelector('nav.tray')!.getBoundingClientRect();
		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			read: main.innerText,
			texts,
			strays,
			digits,
			tray: { what: 'tray', left: tray.left, top: tray.top, right: tray.right, bottom: tray.bottom }
		};
	});
}

const SLACK = 1;
const meet = (a: Box, b: Box) =>
	a.left < b.right - SLACK &&
	b.left < a.right - SLACK &&
	a.top < b.bottom - SLACK &&
	b.top < a.bottom - SLACK;
const show = (b: Box) =>
	`${b.what} [${[b.left, b.top, b.right, b.bottom].map(Math.round).join(', ')}]`;

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const { id, prefix, vertical } of LANGUAGES) {
	for (const size of SIZES) {
		test.describe(`${id}, at ${size.width}x${size.height}`, () => {
			test.use({ viewport: size });

			for (const p of PAGES) {
				test(`${p.id} reads as words, in the window`, async ({ page }) => {
					const response = await page.goto(prefix + p.path);
					expect(response?.status()).toBeLessThan(400);
					const m = await measure(page);

					expect(m.digits, 'Mongolian digits').toEqual([]);
					expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					expect(m.read, 'a machine time').not.toMatch(/\d{4}-\d{2}-\d{2}T\d/);
					expect(m.read, 'a whole hash').not.toMatch(/[0-9a-f]{40}/);

					if (vertical) {
						expect(m.strays, 'Cyrillic that is not data, on the bichig site').toEqual([]);
						// A short window scrolls down as well, and the shell's own tests reach it.
						if (size.height >= 544) {
							const under = m.texts.filter((t) => meet(t, m.tray)).map(show);
							expect(under, `under ${show(m.tray)}`).toEqual([]);
						}
					} else {
						const off = m.texts
							.filter((t) => t.right > m.window.width + SLACK || t.left < -SLACK)
							.map(show);
						expect(off, 'text runs off the window').toEqual([]);
					}

					// What the page is for is on its first screen. On the narrowest
					// bichig phone the changes' filters fill it, and the heading says it.
					const what = vertical && size.width < 360 ? 'main h1' : p.first;
					const first = (await page.locator(what).first().boundingBox())!;
					expect(first, what).not.toBeNull();
					if (vertical) expect(first.x, `${what} in sight`).toBeLessThan(size.width);
					else expect(first.y, `${what} in sight`).toBeLessThan(size.height);
				});
			}
		});
	}
}

test('the log keeps its chain to check, folded at the end', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto('/en/log');
	const check = page.locator('details.check');
	await expect(check.locator('pre').first()).toBeHidden();
	await check.locator(':scope > summary').click();
	await expect(check.locator('pre').first()).toBeVisible();
	await expect(check).toContainText('createHash');
	await page.goto('/en/log/1');
	const raw = page.locator('details.raw');
	await expect(raw.locator('pre.json')).toBeHidden();
	await raw.locator(':scope > summary').click();
	await expect(raw.locator('pre.json')).toBeVisible();
	await expect(raw.locator('.hash code')).toHaveText(/^[0-9a-f]{64}$/);
});
