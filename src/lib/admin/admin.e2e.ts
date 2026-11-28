import { createHash, randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, test, type Page } from '@playwright/test';

// The admin pages, measured, signed in as an editor whose passkey is fresh, in
// all three languages at titem's sizes: the places strip whole and in the
// window, nothing wider than the window, numbers in Latin digits, on the
// bichig site no column of words running under the tool bar or past the
// window's foot, and across no part drawn as a box inside another box.

const PHONE = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };
const DESKTOPS = [
	{ width: 1280, height: 800 },
	{ width: 1440, height: 900 }
];

const LANGUAGES = [
	{ id: 'bichig', prefix: '', vertical: true, sizes: [PHONE, LANDSCAPE, ...DESKTOPS] },
	{ id: 'mn', prefix: '/mn', vertical: false, sizes: [PHONE, ...DESKTOPS] },
	{ id: 'en', prefix: '/en', vertical: false, sizes: [PHONE, ...DESKTOPS] }
] as const;

const PAGES = [
	{ id: 'overview', path: '/admin' },
	{ id: 'people', path: '/admin/people' },
	{ id: 'person', path: '/admin/people/1' },
	{ id: 'rollback', path: '/admin/rollback' },
	{ id: 'plan', path: '/admin/rollback?of=1&from=2026-01-01T00:00&to=2030-01-01T00:00' },
	{ id: 'entry', path: '/admin/entry/3230' }
];

// An editor of its own in the local database the test server reads (`pnpm
// run db:reset`), signed in with a session whose passkey check is fresh, as
// the admin pages ask before they show their actions.
const EMAIL = 'admin-e2e@example.test';
let token = '';

function database() {
	const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
	const file = readdirSync(dir).find((f) => f.endsWith('.sqlite'));
	if (!file) throw new Error('no local database: run pnpm run db:reset');
	const db = new DatabaseSync(join(dir, file));
	// The test files seed side by side while the server holds the file open.
	db.exec('PRAGMA busy_timeout = 10000');
	return db;
}

test.beforeAll(() => {
	const db = database();
	const now = new Date();
	const name = JSON.stringify({
		bichig: { given: 'ᠲᠡᠰᠲ' },
		cyrillic: { given: 'Тест' },
		latin: { given: 'Test' }
	});
	db.prepare(
		`INSERT INTO users (email, role, name, display, terms_at, created_at)
		 VALUES (?, 'editor', ?, 'named', ?, ?)
		 ON CONFLICT (email) DO UPDATE SET role = 'editor', blocked_at = NULL`
	).run(EMAIL, name, now.toISOString(), now.toISOString());
	const { id } = db.prepare('SELECT id FROM users WHERE email = ?').get(EMAIL) as { id: number };
	token = randomBytes(32).toString('base64url');
	const later = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
	db.prepare(
		`INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at, passkey_at)
		 VALUES (?, ?, ?, ?, ?, ?)`
	).run(
		createHash('sha256').update(token).digest('hex'),
		id,
		now.toISOString(),
		later,
		now.toISOString(),
		now.toISOString()
	);
	db.close();
});

test.beforeEach(async ({ context, baseURL }) => {
	await context.addCookies([
		{ name: 'toli-session', value: token, url: baseURL!, httpOnly: true, sameSite: 'Lax' }
	]);
});

type Box = { what: string; left: number; top: number; right: number; bottom: number };

type Measured = {
	window: { width: number; height: number };
	wider: number;
	tray: Box;
	places: Box;
	place: Box[];
	current: number;
	texts: Box[];
	nested: string[];
	digits: string[];
};

async function measure(page: Page): Promise<Measured> {
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(200);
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
			if (parent.closest('input, textarea, select, footer')) continue;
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

		// A part with a ground of its own (a fill and rounded corners) inside
		// another such part: the box in a box titem's admin never draws. The
		// controls' own fills (fields, buttons, badges, tabs) are not parts.
		const control =
			'input, textarea, select, button, a, label, .badge, .pill, .places, .field, [role="radiogroup"], [role="listbox"]';
		const grounded = (e: Element) => {
			const s = getComputedStyle(e);
			return (
				s.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
				parseFloat(s.borderTopLeftRadius) >= 12 &&
				e.getBoundingClientRect().width > 160 &&
				!e.closest(control)
			);
		};
		const parts = [...main.querySelectorAll('section, aside, div, form')].filter(grounded);
		const nested = parts
			.filter((e) => parts.some((p) => p !== e && p.contains(e)))
			.map((e) => label(e));

		const digits: string[] = [];
		const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (all.nextNode()) {
			const text = all.currentNode.textContent ?? '';
			if (/[᠐-᠙]/.test(text)) digits.push(text.trim());
		}

		const places = document.querySelector('nav.places');
		if (!places) throw new Error('missing: nav.places');
		const place = [...places.querySelectorAll('a')];
		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			tray: box('nav.tray', document.querySelector('nav.tray')!.getBoundingClientRect()),
			places: box('nav.places', places.getBoundingClientRect()),
			place: place.map((a) => box(a.getAttribute('href') ?? 'a', a.getBoundingClientRect())),
			current: place.filter((a) => a.getAttribute('aria-current') === 'page').length,
			texts,
			nested,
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

for (const language of LANGUAGES) {
	for (const size of language.sizes) {
		test.describe(`${language.id} ${size.width}×${size.height}`, () => {
			test.use({ viewport: size });

			for (const p of PAGES) {
				test(p.id, async ({ page }) => {
					const response = await page.goto(language.prefix + p.path);
					expect(response?.status(), 'the page answers').toBe(200);
					const m = await measure(page);

					expect(m.digits, 'Mongolian digits on the page').toEqual([]);
					expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);

					// Four places, the one open marked, the strip in the window;
					// across, a phone scrolls the strip, so only its track must fit.
					expect(m.place.length, 'the admin places').toBe(4);
					expect(m.current, 'one place is the page open').toBeLessThanOrEqual(1);
					expect(m.places.left, 'the places start in the window').toBeGreaterThanOrEqual(-SLACK);
					expect(m.places.right, 'the places end in the window').toBeLessThanOrEqual(
						m.window.width + SLACK
					);
					if (language.vertical) {
						for (const b of m.place) {
							expect(b.bottom - b.top, `${show(b)} stands no taller than a tab`).toBeLessThan(
								m.window.height / 2 + 120
							);
						}
					}

					expect(m.nested, 'a part drawn as a box inside another').toEqual([]);

					// On the bichig site, where the window is tall enough to stand a
					// page in, no column runs under the tool bar or off the foot.
					if (language.vertical && size.height >= 544) {
						const under = m.texts.filter((t) => meet(t, m.tray)).map(show);
						expect(under, `under ${show(m.tray)}`).toEqual([]);
						const below = m.texts.filter((t) => t.bottom > m.window.height + SLACK).map(show);
						expect(below, 'past the foot of the window').toEqual([]);
					}
				});
			}
		});
	}
}
