import { createHash, randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, test, type Page } from '@playwright/test';

// The editorial pages, measured, signed in as an editor whose passkey is fresh,
// in all three languages at titem's sizes: nothing wider than the window,
// numbers in Latin digits, no raw event or entry numbers (#123) in the reading,
// on the bichig site no Cyrillic outside a word's own caption or a field, and
// no column of words running under the tool bar or past the window's foot.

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
	{ id: 'new', path: '/new' },
	{ id: 'suggest', path: '/w/3230/suggest' },
	{ id: 'split', path: '/w/3230/split' },
	{ id: 'suggestions', path: '/suggestions' },
	{ id: 'decided', path: '/suggestions?tab=decided' },
	{ id: 'review', path: '/review' },
	// The local database may hold no suggestion; the test then has nothing to measure.
	{ id: 'suggestion', path: '/suggestions/1', optional: true }
];

const EMAIL = 'editorial-e2e@example.test';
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
	texts: Box[];
	/** Visible Cyrillic outside a word's caption, a field or what a person wrote. */
	cyrillic: string[];
	/** Raw numbers such as #53647 in the page's reading. */
	hashes: string[];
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

		const texts: Box[] = [];
		const cyrillic: string[] = [];
		const hashes: string[] = [];
		const main = document.querySelector('main')!;
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const parent = node.parentElement;
			const text = node.textContent?.trim() ?? '';
			if (!parent || hidden(parent) || !text) continue;
			if (parent.closest('input, textarea, select, footer')) continue;
			if (/#\d/.test(text)) hashes.push(text);
			// A word's Cyrillic is data and carries its language; so does what a person
			// wrote (evidence, comments), and the fields one types into lie across.
			if (
				/[А-яЁёӨөҮү]/.test(text) &&
				!parent.closest('[lang="mn-Cyrl"], .said, .reason, .spelling, form .field, .person')
			) {
				cyrillic.push(`${label(parent)}: ${text.slice(0, 40)}`);
			}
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

		return {
			window: { width: innerWidth, height: innerHeight },
			wider: document.documentElement.scrollWidth - innerWidth,
			tray: box('nav.tray', document.querySelector('nav.tray')!.getBoundingClientRect()),
			texts,
			cyrillic,
			hashes,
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
					if (p.optional && response?.status() === 404) test.skip();
					expect(response?.status(), 'the page answers').toBe(200);
					const m = await measure(page);

					expect(m.digits, 'Mongolian digits on the page').toEqual([]);
					expect(m.wider, 'the page is no wider than the window').toBeLessThanOrEqual(SLACK);
					expect(m.hashes, 'raw numbers in the reading').toEqual([]);

					if (language.vertical) {
						expect(m.cyrillic, 'Cyrillic words on the bichig site').toEqual([]);
					}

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

for (const language of LANGUAGES.filter((l) => !l.vertical)) {
	test.describe(`${language.id} new word on a phone`, () => {
		test.use({ viewport: PHONE });

		test('its Cyrillic field takes the width, and the add buttons start under the fields', async ({
			page
		}) => {
			await page.goto(`${language.prefix}/new`);
			// The add buttons come with the page's script.
			await page.waitForFunction(() =>
				document
					.getElementById('misspellings-hint')
					?.closest('fieldset')
					?.querySelector('.control button')
			);
			const m = await page.evaluate(() => {
				const rect = (el: Element | null) => el!.getBoundingClientRect();
				const cyrillic = document.getElementById('cyrillic-hint')!.closest('fieldset')!;
				const misspellings = document.getElementById('misspellings-hint')!.closest('fieldset')!;
				return {
					form: rect(document.querySelector('form.word-form')),
					input: rect(cyrillic.querySelector('input.text')),
					field: rect(misspellings),
					add: rect(misspellings.querySelector('.control button'))
				};
			});
			expect(m.input.width, 'the Cyrillic field is as wide as the form').toBeGreaterThan(
				m.form.width * 0.85
			);
			expect(Math.abs(m.add.left - m.field.left), 'the add button sits at the start').toBeLessThan(
				SLACK + 1
			);
		});
	});
}
