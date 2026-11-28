import { createHash, randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, test, type Page } from '@playwright/test';

// The account page and the first-time setup, measured in all three languages
// at titem's sizes: nothing wider than the window, numbers in Latin digits, no
// part drawn as a box inside another box, the bichig name field's columns
// each standing whole (never squeezed to nothing beside the others), and on
// the bichig site no column of words under the tool bar or past the window's
// foot.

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

// Two people of their own in the local database the test server reads (`pnpm
// run db:reset`): one who has set up, with a name and a fresh passkey check,
// and one who has signed in and not yet set up.
const PEOPLE = {
	member: 'account-e2e@example.test',
	newcomer: 'setup-e2e@example.test'
} as const;
const tokens: Record<keyof typeof PEOPLE, string> = { member: '', newcomer: '' };

const PAGES = [
	{ id: 'account', path: '/account', who: 'member' },
	{ id: 'setup', path: '/account/setup', who: 'newcomer' }
] as const;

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
	const now = new Date().toISOString();
	const later = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
	const name = JSON.stringify({
		bichig: { given: 'ᠲᠡᠰᠲ', family: 'ᠪᠣᠷᠵᠢᠭᠢᠨ' },
		cyrillic: { given: 'Тест', family: 'Боржигин' },
		latin: { given: 'Test', family: 'Borjigin' }
	});
	db.prepare(
		`INSERT INTO users (email, role, name, display, terms_at, created_at)
		 VALUES (?, 'contributor', ?, 'named', ?, ?)
		 ON CONFLICT (email) DO UPDATE SET name = excluded.name, terms_at = excluded.terms_at, blocked_at = NULL`
	).run(PEOPLE.member, name, now, now);
	db.prepare(
		`INSERT INTO users (email, role, name, display, terms_at, created_at)
		 VALUES (?, 'contributor', NULL, 'named', NULL, ?)
		 ON CONFLICT (email) DO UPDATE SET name = NULL, terms_at = NULL, blocked_at = NULL`
	).run(PEOPLE.newcomer, now);
	for (const who of Object.keys(PEOPLE) as (keyof typeof PEOPLE)[]) {
		const { id } = db.prepare('SELECT id FROM users WHERE email = ?').get(PEOPLE[who]) as {
			id: number;
		};
		tokens[who] = randomBytes(32).toString('base64url');
		db.prepare(
			`INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at, passkey_at)
			 VALUES (?, ?, ?, ?, ?, ?)`
		).run(createHash('sha256').update(tokens[who]).digest('hex'), id, now, later, now, now);
	}
	db.close();
});

type Box = { what: string; left: number; top: number; right: number; bottom: number };

type Measured = {
	window: { width: number; height: number };
	wider: number;
	tray: Box | null;
	texts: Box[];
	nested: string[];
	digits: string[];
	/** The bichig field's own parts, narrower than a finger. */
	squeezed: string[];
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
			!!element.closest(
				'.vh, [popover]:not(:popover-open), dialog:not([open]), [hidden], details:not([open]) > :not(summary)'
			) || getComputedStyle(element).visibility === 'hidden';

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

		const control =
			'input, textarea, select, button, a, label, .badge, .pill, .field, [role="radiogroup"], [role="listbox"]';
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

		const squeezed = [
			...main.querySelectorAll(
				'.script-input .card, .script-input input.roman, .script-input .mode'
			)
		]
			.filter((e) => !hidden(e))
			.filter((e) => {
				const r = e.getBoundingClientRect();
				return r.width < 24 || r.height < 24;
			})
			.map((e) => label(e));

		const tray = document.querySelector('nav.tray');
		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			tray: tray ? box('nav.tray', tray.getBoundingClientRect()) : null,
			texts,
			nested,
			digits,
			squeezed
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
				test(p.id, async ({ page, context, baseURL }) => {
					await context.addCookies([
						{
							name: 'toli-session',
							value: tokens[p.who],
							url: baseURL!,
							httpOnly: true,
							sameSite: 'Lax'
						}
					]);
					const response = await page.goto(language.prefix + p.path);
					expect(response?.status(), 'the page answers').toBe(200);
					expect(new URL(page.url()).pathname, 'the page stays').toBe(language.prefix + p.path);
					const m = await measure(page);

					expect(m.digits, 'Mongolian digits on the page').toEqual([]);
					expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					expect(m.nested, 'a part drawn as a box inside another').toEqual([]);
					expect(m.squeezed, 'the bichig field squeezed').toEqual([]);

					if (language.vertical && m.tray && size.height >= 544) {
						const under = m.texts.filter((t) => meet(t, m.tray!)).map(show);
						expect(under, `under ${show(m.tray)}`).toEqual([]);
						const below = m.texts.filter((t) => t.bottom > m.window.height + SLACK).map(show);
						expect(below, 'past the foot of the window').toEqual([]);
					}
				});
			}
		});
	}
}
