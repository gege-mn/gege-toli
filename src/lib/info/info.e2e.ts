import { expect, test, type Page } from '@playwright/test';
import { settled } from '../testing/settle.ts';

// The site's own pages, measured: the texts, the downloads, signing in and
// the error page, in all three languages at titem's sizes. On the bichig
// canvas every column ends above the tool bar and clear of the rail, nothing
// Cyrillic longer than a typed example lies on its side, and a field lies
// flat in the window, but for the search's, which stands in a column; across, no page is wider than the window. Numbers are
// Latin digits everywhere. `shell.e2e.ts` measures the shell around them.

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

const PAGES = [
	{ id: 'about', path: '/about', status: 200 },
	{ id: 'policy', path: '/policy', status: 200 },
	{ id: 'terms', path: '/terms', status: 200 },
	{ id: 'privacy', path: '/privacy', status: 200 },
	{ id: 'download', path: '/download', status: 200 },
	{ id: 'signin', path: '/signin', status: 200 },
	{ id: 'sent', path: '/signin/sent', status: 200 },
	{ id: 'verify', path: '/auth/verify', status: 200 },
	{ id: 'missing', path: '/no-such-page', status: 404 }
];

type Box = { what: string; left: number; top: number; right: number; bottom: number };

type Measured = {
	window: { width: number; height: number };
	wider: number;
	tray: Box;
	rail?: Box;
	/** Each column of script, or line of text, in sight. */
	texts: Box[];
	/** Text in Cyrillic set on its side, longer than a typed example. */
	sideways: string[];
	fields: Box[];
	digits: string[];
};

function measure(page: Page): Promise<Measured> {
	return page.evaluate(() => {
		const box = (what: string, r: DOMRect): Box => ({
			what,
			left: r.left,
			top: r.top,
			right: r.right,
			bottom: r.bottom
		});
		const label = (element: Element) =>
			element.tagName.toLowerCase() +
			(typeof element.className === 'string' && element.className
				? '.' + element.className.trim().split(/\s+/).join('.')
				: '');
		const hidden = (element: Element) =>
			!!element.closest('.vh, [popover]:not(:popover-open), dialog:not([open]), [hidden]') ||
			getComputedStyle(element).visibility === 'hidden';

		const texts: Box[] = [];
		const sideways: string[] = [];
		const main = document.querySelector('main')!;
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const parent = node.parentElement;
			const text = node.textContent?.trim() ?? '';
			if (!parent || hidden(parent) || !text) continue;
			const vertical = getComputedStyle(parent).writingMode.startsWith('vertical');
			if (vertical && (text.match(/[Ѐ-ӿ]/g) ?? []).length > 12) sideways.push(text);
			range.selectNodeContents(node);
			const own = parent.getBoundingClientRect();
			for (const r of range.getClientRects()) {
				if (!r.width || !r.height) continue;
				// Across a column a browser reports the face's height, not the column's.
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
		const rail = document.querySelector('.rail');
		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			tray: box('tray', document.querySelector('nav.tray')!.getBoundingClientRect()),
			rail: rail ? box('rail', rail.getBoundingClientRect()) : undefined,
			texts,
			sideways,
			fields: [...main.querySelectorAll('input:not([type="hidden"]):not(.search.v input)')]
				.filter((e) => e.getBoundingClientRect().width > 0)
				.map((e) => box(label(e), e.getBoundingClientRect())),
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
const show = (b: Box) =>
	`${b.what} [${[b.left, b.top, b.right, b.bottom].map(Math.round).join(', ')}]`;

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	// The check's widget loads from Cloudflare; the page must stand without it.
	await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
});

for (const { id, prefix, vertical } of LANGUAGES) {
	for (const size of SIZES) {
		test.describe(`${id}, at ${size.width}x${size.height}`, () => {
			test.use({ viewport: size });

			for (const p of PAGES) {
				test(`${p.id} fits`, async ({ page }) => {
					const response = await page.goto(prefix + p.path);
					expect(response?.status()).toBe(p.status);
					await settled(page);
					const m = await measure(page);

					expect(m.digits, 'Mongolian digits on the page').toEqual([]);
					expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					for (const f of m.fields) {
						expect(f.right - f.left, `${show(f)} lies flat`).toBeGreaterThan(f.bottom - f.top);
					}

					if (!vertical) return;
					expect(m.sideways, 'Cyrillic lying on its side').toEqual([]);
					const covered = m.texts.filter((t) => meet(t, m.rail!)).map(show);
					expect(covered, 'text under the rail').toEqual([]);
					// Under 34rem the canvas scrolls down too; there the shell's test checks the rest.
					if (size.height >= 544) {
						const under = m.texts.filter((t) => meet(t, m.tray)).map(show);
						expect(under, `under ${show(m.tray)}`).toEqual([]);
						const tall = m.texts.filter((t) => t.bottom > m.tray.top + SLACK).map(show);
						expect(tall, 'columns that run past the tool bar').toEqual([]);
					}
				});
			}

			test('the error page gives its number in Latin digits, and a way on', async ({ page }) => {
				await page.goto(prefix + '/no-such-page');
				await expect(page.locator('main .status')).toHaveText('404');
				await expect(page.locator('main form:has(input[name="q"])')).toBeVisible();
				await expect(page.locator(`main a[href="${prefix || '/'}"]`)).toBeVisible();
			});
		});
	}
}
