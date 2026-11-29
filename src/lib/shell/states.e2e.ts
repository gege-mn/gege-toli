import { expect, test, type Locator, type Page } from '@playwright/test';
import { LANGUAGES, PAGES, problems, signIn, SIZES } from '../testing/ink.ts';
import { seed, type Seeded, type Who } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// The pages as they are while used, which `ink.e2e.ts` never sees: suggestions
// under a typed search, a section opened, a form refused, a dialog open, an
// admin page without a key. Then, on the bichig site, that every button and
// field can be brought wholly inside the window, clear of what lies over the
// page, and that no digit stands upright.

const STATE_SIZES = [
	{ width: 390, height: 844 },
	{ width: 844, height: 390 },
	{ width: 667, height: 375 },
	{ width: 1280, height: 800 },
	{ width: 1440, height: 900 }
];

let seeded: Seeded;

test.beforeAll(async () => {
	seeded = await seed();
});

test.beforeEach(async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
});

/**
 * Each control under `root` that cannot be brought wholly inside the window,
 * or once there is under something else.
 */
const outOfReach = (root: Locator): Promise<string[]> =>
	root.evaluate(async (root) => {
		const found: string[] = [];
		const name = (e: Element) =>
			`${e.tagName.toLowerCase()} ${e.getAttribute('name') ?? ''} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 24)}"`;
		const frame = () => new Promise((done) => requestAnimationFrame(done));
		const controls = root.querySelectorAll<HTMLElement>(
			'button, input:not([type=hidden]), textarea, select, summary, a.button'
		);
		for (const e of controls) {
			if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
			if (e.closest('.skip') || getComputedStyle(e).clipPath === 'inset(50%)') continue;
			e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
			// That also scrolls what hides its overflow, which no hand can.
			for (let box = e.parentElement; box; box = box.parentElement) {
				const s = getComputedStyle(box);
				if (box.scrollTop !== 0 && /hidden|clip/.test(s.overflowY)) box.scrollTop = 0;
				if (box.scrollLeft !== 0 && /hidden|clip/.test(s.overflowX)) box.scrollLeft = 0;
			}
			await frame();
			const r = e.getBoundingClientRect();
			if (r.width < 2 || r.height < 2) continue;
			if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) {
				const box = [r.left, r.top, r.right, r.bottom].map(Math.round).join(', ');
				found.push(`${name(e)} stays outside the window at [${box}]`);
				continue;
			}
			const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
			const own = hit && (e.contains(hit) || hit.contains(e) || hit.closest('label')?.contains(e));
			if (!own && (e as HTMLButtonElement).disabled !== true)
				found.push(`${name(e)} is under ${hit ? `${hit.tagName}.${hit.className}` : 'nothing'}`);
		}
		return found;
	});

/** Text with a digit in it that does not lie on its side with the column. */
const uprightDigits = (page: Page): Promise<string[]> =>
	page.evaluate(() => {
		const found = new Set<string>();
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) {
			const e = walker.currentNode.parentElement;
			const text = walker.currentNode.textContent ?? '';
			if (!e || !/[0-9᠐-᠙]/.test(text)) continue;
			if (e.closest('script, style, noscript, template, option, textarea')) continue;
			if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
			const s = getComputedStyle(e);
			if (s.clipPath === 'inset(50%)' || e.closest('.vh')) continue;
			if (
				!s.writingMode.startsWith('vertical') ||
				s.textOrientation === 'upright' ||
				s.textCombineUpright !== 'none'
			)
				found.add(`"${text.trim().slice(0, 32)}" in ${e.tagName.toLowerCase()}.${e.className}`);
		}
		return [...found];
	});

/** What of the page reaches past its end, under the lines that close it. */
const pastTheEnd = (page: Page): Promise<string[]> =>
	page.evaluate(() => {
		const end = document.querySelector('footer.end')!.getBoundingClientRect().left;
		const found: string[] = [];
		const hidden = [...document.querySelectorAll('main *')].filter(
			(e) => getComputedStyle(e).clipPath === 'inset(50%)'
		);
		for (const e of document.querySelectorAll('main *')) {
			if (e.closest('dialog, [popover], [role="listbox"], .vh')) continue;
			if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
			if (hidden.some((h) => h.contains(e))) continue;
			const past = e.getBoundingClientRect().right - end;
			if (past > 1) found.push(`${e.tagName}.${e.className} reaches ${Math.round(past)}px past it`);
		}
		return found.slice(0, 3);
	});

/** Suggestions whose Cyrillic is cut, so that they cannot be told apart. */
const cutWords = (options: Locator): Promise<string[]> =>
	options
		.locator('.cyrillic')
		.evaluateAll((all) =>
			all
				.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)
				.map((e) => `"${e.textContent}" is cut`)
		);

/** A dialog whose close button is not in its top right corner, where it is looked for. */
const closeInCorner = (page: Page): Promise<string[]> =>
	page.evaluate(() => {
		const dialog = document.querySelector('dialog[open]')!.getBoundingClientRect();
		const close = document.querySelector('dialog[open] .close')!.getBoundingClientRect();
		const down = Math.round(close.bottom - dialog.top);
		const across = Math.round(dialog.right - close.left);
		return down > 88 || across > 88
			? [`the close button is ${down}px down and ${across}px from the right`]
			: [];
	});

/** Letters and their names too small to read where there is the whole column for them. */
const smallLetters = async (page: Page, language: string): Promise<string[]> =>
	language !== 'bichig'
		? []
		: page
				.locator('.letters :is(.name, .code)')
				.evaluateAll((all) =>
					all
						.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 14)
						.map((e) => `"${e.textContent?.trim()}" is ${getComputedStyle(e).fontSize}`)
				);

interface State {
	id: string;
	path: string;
	who?: Who;
	act: (page: Page) => Promise<void>;
	/** What has been opened, where controls must be reachable; the page by default. */
	root?: string;
	more?: (page: Page, language: string) => Promise<string[]>;
}

const type = (word: string) => async (page: Page) => {
	const field = page.getByRole('main').getByRole('combobox');
	await field.click();
	await field.fill(word);
	await page.getByRole('option').first().waitFor();
};

const send = async (page: Page) => {
	const form = page.locator('main form[method="POST" i]').first();
	await form.locator('button[type="submit"]').last().click();
};

/** The errors a form shows are in its page's language, beside an icon, and each marks its field. */
const ownErrors = async (page: Page, language: string): Promise<string[]> => {
	const found: string[] = [];
	const errors = page.locator('main [id$="-error"]');
	if ((await errors.count()) === 0) found.push('no error is shown');
	for (const error of await errors.all()) {
		const seen = await error.evaluate((e) =>
			[...e.querySelectorAll('[aria-hidden="true"], :not([aria-hidden])')]
				.filter((x) => getComputedStyle(x).clipPath !== 'inset(50%)' && !x.closest('.vh'))
				.flatMap((x) => [...x.childNodes])
				.concat([...e.childNodes])
				.filter((n) => n.nodeType === Node.TEXT_NODE)
				.map((n) => n.textContent)
				.join('')
		);
		const wrong =
			language === 'bichig' ? /[a-zA-ZЀ-ӿ]{2}/ : language === 'mn' ? /[a-zA-Z]{2}/ : /[Ѐ-ӿ]{2}/;
		if (wrong.test(seen)) found.push(`"${seen}" is in another language`);
	}
	if ((await page.locator('main [aria-invalid="true"]').count()) === 0)
		found.push('no field is marked');
	return found;
};

/** A refusal's own words, in the page's language and no other. */
const ownRefusal = async (page: Page, language: string): Promise<string[]> => {
	const alert = page.locator('main [role="alert"]').first();
	const text = (await alert.innerText()).trim();
	const raw = /the window ends before|not your own|required/.test(text);
	return [
		...(raw ? [`"${text}" is the server's English`] : []),
		...(language !== 'en' && /[a-z]{3}/.test(text) ? [`"${text}" has English in it`] : [])
	];
};

const STATES: State[] = [
	...['а', 'ийм', 'халдваргүй', 'найз'].map((word) => ({
		id: `suggestions for "${word}"`,
		path: '',
		act: type(word),
		more: (page: Page) => cutWords(page.getByRole('option'))
	})),
	{
		id: 'suggestions on the search page',
		path: '/search',
		act: type('ш'),
		more: (page) => cutWords(page.getByRole('option'))
	},
	{
		id: 'deleting the account',
		path: '/account',
		who: 'contributor',
		act: (page) => page.locator('details.leave > summary').click(),
		root: 'details.leave'
	},
	{
		id: 'changing the name',
		path: '/account',
		who: 'contributor',
		act: (page) => page.locator('details.edit > summary').first().click(),
		root: 'details.edit'
	},
	{
		id: 'admin without a key',
		path: '/admin',
		who: 'keyless',
		act: async () => {},
		root: 'main'
	},
	{ id: 'sign in, sent empty', path: '/signin', act: send, root: 'main', more: ownErrors },
	{
		id: 'sign in, not an address',
		path: '/signin',
		act: async (page) => {
			await page.locator('input[name="email"]').fill('бат');
			await send(page);
		},
		root: 'main',
		more: ownErrors
	},
	{
		id: 'new word, sent empty',
		path: '/new',
		who: 'contributor',
		act: send,
		root: 'main',
		more: ownErrors
	},
	{
		id: 'setup, sent empty',
		path: '/account/setup',
		who: 'newcomer',
		act: send,
		root: 'main',
		more: ownErrors
	},
	{
		id: 'rollback, a window that ends before it starts',
		path: '/admin/rollback?of=1&from=2026-11-28T08:00&to=2026-11-27T08:00',
		who: 'editor',
		act: async () => {},
		root: 'main',
		more: ownRefusal
	},
	{
		id: 'rollback of one’s own changes',
		path: '/admin/rollback?of={editor}&from=2026-11-26T08:00&to=2026-11-27T08:00',
		who: 'editor',
		act: async () => {},
		root: 'main',
		more: ownRefusal
	},
	{
		id: 'the keyboard, empty',
		path: '',
		act: async (page) => {
			await page.locator('main .keys').first().click();
			await page.getByRole('dialog').waitFor();
		},
		root: 'dialog[open]',
		more: closeInCorner
	},
	{
		id: 'the keyboard, typed in',
		path: '',
		act: async (page) => {
			await page.locator('main .keys').first().click();
			await page
				.getByRole('dialog')
				.locator('input[type="text"], input:not([type])')
				.first()
				.fill('mongγol');
		},
		root: 'dialog[open]',
		more: closeInCorner
	},
	{
		id: 'letter by letter',
		path: '/w/3230',
		act: async (page) => {
			const closed = page.locator('main details:not([open]):has(.letters) > summary');
			while ((await closed.count()) > 0) await closed.first().click();
		},
		root: 'details:has(.letters)',
		more: smallLetters
	}
];

for (const language of LANGUAGES) {
	test.describe(`as they are used, in ${language.id}`, () => {
		for (const state of STATES) {
			test(state.id, async ({ page, context, baseURL }) => {
				test.setTimeout(90_000);
				if (state.who) await signIn(context, baseURL!, seeded, state.who);
				const path = state.path.replace(/\{(\w+)\}/g, (_, w: Who) => String(seeded.ids[w]));
				for (const size of STATE_SIZES) {
					await test.step(`at ${size.width}×${size.height}`, async () => {
						await page.setViewportSize(size);
						await page.goto(`${language.prefix}${path}` || '/');
						await settled(page);
						await state.act(page);
						await settled(page);
						const place = `${state.id} in ${language.id} at ${size.width}×${size.height}`;
						expect.soft(await problems(page), place).toEqual([]);
						if (state.more) expect.soft(await state.more(page, language.id), place).toEqual([]);
						if (language.id === 'bichig') {
							expect.soft(await uprightDigits(page), place).toEqual([]);
							expect.soft(await pastTheEnd(page), place).toEqual([]);
						}
						if (state.root)
							expect.soft(await outOfReach(page.locator(state.root).first()), place).toEqual([]);
					});
				}
			});
		}
	});
}

test.describe('the bichig site', () => {
	for (const p of PAGES) {
		test(`${p.id}: every control can be reached, no digit stands upright`, async ({
			page,
			context,
			baseURL
		}) => {
			test.setTimeout(120_000);
			if (p.who) await signIn(context, baseURL!, seeded, p.who);
			const path = typeof p.path === 'string' ? p.path : p.path(seeded);
			for (const size of [...SIZES, { width: 667, height: 375 }]) {
				await test.step(`at ${size.width}×${size.height}`, async () => {
					await page.setViewportSize(size);
					await page.goto(path || '/');
					await settled(page);
					const place = `${p.id} at ${size.width}×${size.height}`;
					expect.soft(await uprightDigits(page), place).toEqual([]);
					expect.soft(await pastTheEnd(page), place).toEqual([]);
					expect.soft(await outOfReach(page.locator('main')), place).toEqual([]);
				});
			}
		});
	}
});
