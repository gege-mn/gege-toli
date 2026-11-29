import { expect, test, type Page } from '@playwright/test';
import { settled } from '../testing/settle.ts';

// The shell, measured, in all three languages at titem's sizes: the top bar
// and its controls in the window, the bichig rail clear of the page, the tool
// bar over nothing, no page wider than the window, numbers in Latin digits,
// and on the bichig site the field level with the heading and no page taller
// than a phone on its side, where it scrolls sideways only. Page content has
// its own tests; these hold for every page that sits in the shell.

const PHONES = [
	{ width: 320, height: 568 },
	{ width: 360, height: 740 },
	{ width: 390, height: 844 },
	{ width: 430, height: 932 }
];
/** Phones held on their side, where the old rail lost its sign-in. */
const LANDSCAPES = [
	{ width: 667, height: 375 },
	{ width: 844, height: 390 }
];
const DESKTOPS = [
	{ width: 1024, height: 700 },
	{ width: 1440, height: 900 }
];

const LANGUAGES = [
	{ id: 'bichig', prefix: '', vertical: true, sizes: [...PHONES, ...LANDSCAPES, ...DESKTOPS] },
	{ id: 'mn', prefix: '/mn', vertical: false, sizes: [PHONES[0], PHONES[2], ...DESKTOPS] },
	{ id: 'en', prefix: '/en', vertical: false, sizes: [PHONES[0], PHONES[2], ...DESKTOPS] }
] as const;

const PAGES: { id: string; path: string; field: boolean }[] = [
	{ id: 'home', path: '/', field: true },
	{ id: 'entry', path: '/w/3230', field: false },
	{ id: 'rejected entry', path: '/w/4786', field: false },
	{ id: 'history', path: '/w/3230/history', field: false },
	{ id: 'history of a long word', path: '/w/10670/history', field: false },
	{ id: 'search', path: '/search?q=' + encodeURIComponent('гал'), field: true },
	{ id: 'changes', path: '/log', field: false },
	{ id: 'profile', path: '/u/1', field: false },
	{ id: 'about', path: '/about', field: false }
];

type Box = { what: string; left: number; top: number; right: number; bottom: number };

type Measured = {
	window: { width: number; height: number };
	wider: number;
	scrolled: number;
	/** How far a bichig page runs below its canvas. */
	deeper: number;
	bar: Box;
	controls: Box[];
	tray: Box;
	rail?: Box;
	main: Box;
	/** Every run of text on the page proper, in sight. */
	texts: Box[];
	heading?: Box;
	field?: Box;
	digits: string[];
};

async function measure(page: Page): Promise<Measured> {
	await settled(page);
	return page.evaluate(() => {
		const box = (what: string, r: DOMRect): Box => ({
			what,
			left: r.left,
			top: r.top,
			right: r.right,
			bottom: r.bottom
		});
		const one = (selector: string) => {
			const element = document.querySelector(selector);
			if (!element) throw new Error('missing: ' + selector);
			return box(selector, element.getBoundingClientRect());
		};
		const maybe = (selector: string) =>
			document.querySelector(selector) ? one(selector) : undefined;
		const label = (element: Element) =>
			element.tagName.toLowerCase() +
			(typeof element.className === 'string' && element.className
				? '.' + element.className.trim().split(/\s+/).join('.')
				: '');
		const hidden = (element: Element) =>
			!!element.closest('.vh, [popover]:not(:popover-open), dialog:not([open]), [hidden]') ||
			getComputedStyle(element).visibility === 'hidden';

		// Across a column of script a browser reports the height of the face,
		// not of the column: there the element's own box stands for the ink.
		const texts: Box[] = [];
		const main = document.querySelector('main')!;
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const parent = node.parentElement;
			if (!parent || hidden(parent) || !node.textContent?.trim()) continue;
			range.selectNodeContents(node);
			const vertical = getComputedStyle(parent).writingMode.startsWith('vertical');
			const own = parent.getBoundingClientRect();
			for (const r of range.getClientRects()) {
				if (!r.width || !r.height) continue;
				const b = vertical
					? {
							what: `text in ${label(parent)}`,
							left: own.left,
							top: r.top,
							right: own.right,
							bottom: r.bottom
						}
					: box(`text in ${label(parent)}`, r);
				if (b.right > 0 && b.left < innerWidth) texts.push(b);
			}
		}

		const digits: string[] = [];
		const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (all.nextNode()) {
			const text = all.currentNode.textContent ?? '';
			if (/[᠐-᠙]/.test(text)) digits.push(text.trim());
		}

		const canvas = document.querySelector('.canvas');
		const field = document.querySelector('main form:has(input[name="q"])');
		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			scrolled: canvas ? canvas.scrollLeft : scrollY,
			deeper: canvas ? canvas.scrollHeight - canvas.clientHeight : 0,
			bar: one('header.top'),
			controls: [...document.querySelectorAll('header.top .brand, header.top .end > *')]
				.filter((e) => e.getBoundingClientRect().width > 0)
				.map((e) => box(label(e), e.getBoundingClientRect())),
			tray: one('nav.tray'),
			rail: maybe('.rail'),
			main: one('main'),
			texts,
			heading: maybe('main h1'),
			field: field ? box('field', field.getBoundingClientRect()) : undefined,
			digits
		};
	});
}

const SLACK = 1;

const meet = (a: Box, b: Box) =>
	a.left < b.right - SLACK &&
	b.left < a.right - SLACK &&
	a.top < b.bottom - SLACK &&
	b.top < a.bottom - SLACK;

const inWindow = (b: Box, m: Measured) =>
	b.left >= -SLACK &&
	b.top >= -SLACK &&
	b.right <= m.window.width + SLACK &&
	b.bottom <= m.window.height + SLACK;

const show = (b: Box) =>
	`${b.what} [${[b.left, b.top, b.right, b.bottom].map(Math.round).join(', ')}]`;

/** What holds on every page, in either mode, at every size. */
function sound(m: Measured, vertical: boolean) {
	expect(m.digits, 'Mongolian digits on the page').toEqual([]);
	expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);

	// The top bar at the top, each of its controls whole and in the window,
	// none over another.
	expect(m.bar.top, 'the top bar is at the top').toBeLessThanOrEqual(SLACK);
	expect(m.bar.bottom, 'the top bar is slim').toBeLessThanOrEqual(72);
	for (const c of m.controls) expect(inWindow(c, m), `${show(c)} is out of the window`).toBe(true);
	const over: string[] = [];
	for (const [i, a] of m.controls.entries())
		for (const b of m.controls.slice(i + 1))
			if (meet(a, b)) over.push(`${show(a)} over ${show(b)}`);
	expect(over, 'controls in the top bar lie over each other').toEqual([]);

	// The tool bar in the window, clear of the top bar.
	expect(inWindow(m.tray, m), `${show(m.tray)} is out of the window`).toBe(true);
	expect(meet(m.tray, m.bar), 'the tool bar lies over the top bar').toBe(false);

	// The page begins under the top bar.
	expect(m.main.top, 'the page starts under the top bar').toBeGreaterThanOrEqual(
		m.bar.bottom - SLACK
	);

	if (vertical) {
		// The page stands in the window's height, and nothing of it runs under the tool bar.
		expect(m.deeper, 'the page is no taller than its canvas').toBeLessThanOrEqual(SLACK);
		const under = m.texts.filter((t) => meet(t, m.tray)).map(show);
		expect(under, `under ${show(m.tray)}`).toEqual([]);

		// The mark and the name down the left edge stand clear of the page.
		expect(m.rail, 'the rail').toBeDefined();
		expect(m.rail!.left, 'the rail is at the left edge').toBeLessThanOrEqual(SLACK);
		if (m.scrolled === 0) {
			const covered = m.texts.filter((t) => meet(t, m.rail!)).map(show);
			expect(covered, `under ${show(m.rail!)}`).toEqual([]);
		}
	}
}

/** Mongolian script outside what is marked as bichig. */
const strayScript = (page: Page) =>
	page.evaluate(() => {
		const found: string[] = [];
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) {
			const node = walker.currentNode;
			if (!/[᠀-᢯]/.test(node.textContent ?? '')) continue;
			if (node.parentElement?.closest('[lang="mn-Mong"]')) continue;
			if (node.parentElement?.closest('#svelte-announcer, title, script, style')) continue;
			found.push(node.textContent!.trim());
		}
		return found;
	});

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const { id, prefix, vertical, sizes } of LANGUAGES) {
	for (const size of sizes) {
		const phone = size.width < 500;
		test.describe(`${id}, at ${size.width}x${size.height}`, () => {
			test.use({ viewport: size });

			for (const p of PAGES) {
				test(`${p.id} sits in the shell`, async ({ page }) => {
					const response = await page.goto(prefix + (p.path === '/' ? '' : p.path) || '/');
					expect(response?.status()).toBeLessThan(400);
					await expect(page.locator('html')).toHaveAttribute(
						'data-mode',
						vertical ? 'vertical' : 'horizontal'
					);
					const m = await measure(page);
					sound(m, vertical);

					if (!vertical) {
						expect(await strayScript(page)).toEqual([]);
						// At the foot of the page its last lines stand clear of the tool bar.
						await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
						await page.waitForTimeout(100);
						const foot = await page.locator('footer.foot > :last-child').boundingBox();
						const tray = await page.locator('nav.tray').boundingBox();
						expect(
							foot!.y + foot!.height,
							'the closing lines end above the tool bar'
						).toBeLessThanOrEqual(tray!.y + SLACK);
					}

					// The field at the top of a bichig page, level with its heading.
					if (vertical && p.field && !phone && size.height > 500 && m.heading && m.field) {
						expect(
							Math.abs(m.field.top - m.heading.top),
							'the field is level with the heading'
						).toBeLessThanOrEqual(16);
					}

					if (vertical) {
						// The closing block can be reached, and ends in the window.
						await page.locator('.canvas').evaluate((c) => (c.scrollLeft = c.scrollWidth));
						await settled(page);
						const end = await page.locator('footer.end').boundingBox();
						expect(end!.x + end!.width, 'the closing block can be reached').toBeLessThanOrEqual(
							size.width + SLACK
						);
						const tray = await page.locator('nav.tray').boundingBox();
						const clear =
							end!.y + end!.height <= tray!.y + SLACK || end!.x >= tray!.x + tray!.width - SLACK;
						expect(clear, 'the closing block is clear of the tool bar').toBe(true);
					}
				});
			}

			if (vertical && size.height < 544) {
				test('the tool bar stands in the rail, under the mark', async ({ page }) => {
					await page.goto(prefix || '/');
					const m = await measure(page);
					expect(m.tray.right, 'the tool bar is inside the rail').toBeLessThanOrEqual(
						m.rail!.right + SLACK
					);
					const brand = (await page.locator('.rail .brand').boundingBox())!;
					expect(m.tray.top, 'the tool bar is under the mark').toBeGreaterThan(
						brand.y + brand.height
					);
				});
			}

			test('the language menu opens in the window, short codes only', async ({ page }) => {
				await page.goto(prefix || '/');
				const open = page.locator('header.top button.open');
				await expect(async () => {
					await open.click({ timeout: 1000 });
					await expect(page.locator('[popover]:popover-open')).toBeVisible({ timeout: 1000 });
				}).toPass();
				const menu = page.locator('[popover]:popover-open');
				const box = (await menu.boundingBox())!;
				expect(box.x).toBeGreaterThanOrEqual(0);
				expect(box.y).toBeGreaterThanOrEqual(0);
				expect(box.x + box.width).toBeLessThanOrEqual(size.width + SLACK);
				expect(box.y + box.height).toBeLessThanOrEqual(size.height + SLACK);
				await expect(menu.locator('a')).toHaveCount(3);
				const texts = (await menu.locator('a').allInnerTexts()).map((t) => t.trim());
				expect(texts.slice(1)).toEqual(['MN', 'EN']);
			});
		});
	}
}

test.describe('a bichig page wider than its window', () => {
	const cue = '.shell .cue';

	for (const size of [PHONES[2], LANDSCAPES[1]]) {
		test(`shows which way it goes until it moves, at ${size.width}x${size.height}`, async ({
			page
		}) => {
			await page.setViewportSize(size);
			await page.goto('/about');
			const m = await measure(page);
			await expect(page.locator(cue)).toHaveCSS('opacity', '1');
			const box = (await page.locator(cue).boundingBox())!;
			expect(box.x + box.width).toBeGreaterThan(size.width - 2);
			for (const c of [...m.controls, m.tray])
				expect(
					meet(c, {
						what: 'cue',
						left: box.x,
						top: box.y,
						right: box.x + box.width,
						bottom: box.y + box.height
					}),
					`the cue lies over ${show(c)}`
				).toBe(false);
			// What it fades can still be pressed.
			const under = await page.evaluate(
				([x, y]) => document.elementFromPoint(x, y)?.closest('.cue') === null,
				[box.x + box.width - 4, box.y + box.height / 2]
			);
			expect(under).toBe(true);

			await page.locator('.canvas').evaluate((canvas) => canvas.scrollTo({ left: 80 }));
			await expect(page.locator(cue)).toHaveCSS('opacity', '0');
			await page.locator('.canvas').evaluate((canvas) => canvas.scrollTo({ left: 0 }));
			await expect(page.locator(cue)).toHaveCSS('opacity', '1');
		});
	}

	test('shows nothing on a desktop, nor where the page fits', async ({ page }) => {
		await page.setViewportSize(DESKTOPS[1]);
		await page.goto('/about');
		await settled(page);
		await expect(page.locator(cue)).toBeHidden();
	});
});

test.describe('the content security policy', () => {
	for (const path of ['/', '/w/3230', '/en/w/3230'])
		test(`stops nothing of the site's own on ${path}`, async ({ page }) => {
			const refused: string[] = [];
			await page.addInitScript(() => {
				const kept: string[] = [];
				Object.assign(window, { refused: kept });
				document.addEventListener('securitypolicyviolation', (e) =>
					kept.push(`${e.effectiveDirective} ${e.blockedURI}`)
				);
			});
			await page.goto(path);
			await settled(page);
			refused.push(
				...(await page.evaluate(() => (window as unknown as { refused: string[] }).refused))
			);
			expect(refused).toEqual([]);
			if (!path.startsWith('/en')) {
				// And the spine is measured all the same, not only seeded.
				const spine = await page.evaluate(() =>
					document.documentElement.style.getPropertyValue('--vui-spine')
				);
				expect(Math.abs(parseFloat(spine) + 0.181)).toBeLessThan(0.01);
			}
		});
});

test.describe('the share card of a word', () => {
	test('is the picture its page names, for GET and HEAD alike', async ({ page, request }) => {
		await page.goto('/w/3230');
		const image = await page.locator('meta[property="og:image"]').getAttribute('content');
		expect(image).toMatch(/\/og\/w\/3230\.png\?v=/);
		const path = new URL(image!).pathname + new URL(image!).search;
		const got = await request.get(path);
		expect(got.status()).toBe(200);
		expect(got.headers()['content-type']).toBe('image/png');
		const png = await got.body();
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
		const head = await request.head(path);
		expect(head.status()).toBe(200);
		expect(head.headers()['content-type']).toBe('image/png');

		const site = await (await request.get('/og/toli-1.png')).body();
		expect(png.equals(site)).toBe(false);
		// A rejected spelling, and no entry at all, have the site's.
		for (const other of ['/og/w/4786.png', '/og/w/99999999.png'])
			expect((await (await request.get(other)).body()).equals(site), other).toBe(true);
	});
});

test.describe('the offer of another language', () => {
	test.use({ locale: 'mn-MN' });

	for (const size of [PHONES[0], PHONES[2], ...LANDSCAPES, DESKTOPS[0]]) {
		test(`stands in the top bar and covers nothing, at ${size.width}x${size.height}`, async ({
			page
		}) => {
			await page.setViewportSize(size);
			await page.goto('/');
			const offer = page.locator('header.top .offer');
			await expect(offer).toBeVisible();
			const m = await measure(page);
			const box = (await offer.boundingBox())!;
			const b: Box = {
				what: 'offer',
				left: box.x,
				top: box.y,
				right: box.x + box.width,
				bottom: box.y + box.height
			};
			expect(inWindow(b, m), `${show(b)} is out of the window`).toBe(true);
			const covered = m.texts.filter((t) => meet(t, b)).map(show);
			expect(covered, 'the offer covers the page').toEqual([]);
			for (const c of m.controls) expect(meet(b, c), `the offer lies over ${show(c)}`).toBe(false);
		});
	}

	test('is not made to a browser that prefers bichig', async ({ browser }) => {
		const context = await browser.newContext({ locale: 'mn-Mong' });
		const page = await context.newPage();
		await page.goto('/');
		await expect(page.locator('header.top .offer')).toHaveCount(0);
		await context.close();
	});
});
