import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { LONG, LONGEST, seed, type Seeded, type Who } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// No word leaves its place, on any page: the ink of every visible text stays
// inside each card, row, button or badge it is in, is not cut by a box that
// hides its overflow, and lies over no other text or icon. Every public page,
// and the account, editorial and admin pages signed in, in all three languages
// at five sizes, with the dictionary's longest words as well as short ones.
//
// Ink, not line boxes: a line box is taller than its letters, and a column of
// script is as wide as its leading, its letters far narrower. Where a run
// stands comes from its Range; how far its letters reach from its baseline,
// from the face itself (a canvas measures them).

const SIZES = [
	{ width: 320, height: 568 },
	{ width: 390, height: 844 },
	{ width: 844, height: 390 },
	{ width: 1280, height: 800 },
	{ width: 1440, height: 900 }
];

const LANGUAGES = [
	{ id: 'bichig', prefix: '' },
	{ id: 'mn', prefix: '/mn' },
	{ id: 'en', prefix: '/en' }
] as const;

// A letter's edge on a hairline is nothing to see.
const SLACK = 2.5;

let seeded: Seeded;

const PAGES: { id: string; path: string | (() => string); who?: Who; status?: number }[] = [
	{ id: 'home', path: '' },
	{ id: 'search, empty', path: '/search' },
	{ id: 'search, short words', path: '/search?q=ийм' },
	{ id: 'search, long words', path: '/search?q=халдваргүйжүүл' },
	{ id: 'search, nothing found', path: '/search?q=щщщщ' },
	{ id: 'spelling', path: '/s/аа' },
	{ id: 'spelling, long', path: '/s/шударгадуулах' },
	{ id: 'entry, short', path: '/w/3230' },
	{ id: 'entry, several spellings', path: '/w/850' },
	{ id: 'entry, rejected', path: '/w/4786' },
	{ id: 'entry, misspelt', path: '/w/10583' },
	{ id: 'entry, long', path: `/w/${LONG}` },
	{ id: 'entry, longest', path: `/w/${LONGEST}` },
	{ id: 'history', path: '/w/3230/history' },
	{ id: 'history, long', path: `/w/${LONG}/history` },
	{ id: 'changes', path: '/changes' },
	{ id: 'contributors', path: '/contributors' },
	{ id: 'log', path: '/log' },
	{ id: 'log, longest words', path: () => `/log?before=${seeded.imported + 10}` },
	{ id: 'event', path: '/log/1' },
	{ id: 'event, longest word', path: () => `/log/${seeded.imported}` },
	{ id: 'event, suggestion', path: () => `/log/${seeded.event}` },
	{ id: 'profile', path: '/u/1' },
	{ id: 'profile, long words', path: () => `/u/1?reviewed=${seeded.reviewed}` },
	{ id: 'profile, changes', path: () => `/u/${seeded.ids.contributor}` },
	{ id: 'download', path: '/download' },
	{ id: 'about', path: '/about' },
	{ id: 'policy', path: '/policy' },
	{ id: 'terms', path: '/terms' },
	{ id: 'privacy', path: '/privacy' },
	{ id: 'sign in', path: '/signin' },
	{ id: 'sent', path: '/signin/sent' },
	{ id: 'verify', path: '/auth/verify' },
	{ id: 'missing', path: '/no-such-page', status: 404 },
	{ id: 'account', path: '/account', who: 'contributor' },
	{ id: 'account, editor without a key', path: '/account', who: 'keyless' },
	{ id: 'setup', path: '/account/setup', who: 'newcomer' },
	{ id: 'new word', path: '/new', who: 'contributor' },
	{ id: 'suggest', path: '/w/3230/suggest', who: 'contributor' },
	{ id: 'suggest, long', path: `/w/${LONG}/suggest`, who: 'contributor' },
	{ id: 'suggestions', path: '/suggestions', who: 'contributor' },
	{ id: 'suggestions, decided', path: '/suggestions?tab=decided' },
	...['open', 'edit', 'proposed', 'pending', 'split', 'rejected'].map((s) => ({
		id: `suggestion, ${s}`,
		path: () => `/suggestions/${seeded.suggestions[s]}`,
		who: 'editor' as const
	})),
	{ id: 'review', path: '/review', who: 'editor' },
	{ id: 'review, proposed', path: '/review?tab=proposed', who: 'editor' },
	{ id: 'review, pending', path: '/review?tab=pending', who: 'editor' },
	{ id: 'review, split', path: '/review?tab=split', who: 'editor' },
	{ id: 'review, without a key', path: '/review', who: 'keyless' },
	{ id: 'admin', path: '/admin', who: 'editor' },
	{ id: 'admin people', path: '/admin/people', who: 'editor' },
	{ id: 'admin person', path: () => `/admin/people/${seeded.ids.contributor}`, who: 'editor' },
	{ id: 'admin rollback', path: '/admin/rollback', who: 'editor' },
	{
		id: 'admin rollback, planned',
		path: '/admin/rollback?of=1&from=2026-01-01T00:00&to=2030-01-01T00:00',
		who: 'editor'
	},
	{ id: 'admin entry', path: '/admin/entry/3230', who: 'editor' },
	{ id: 'admin entry, longest', path: `/admin/entry/${LONGEST}`, who: 'editor' },
	{ id: 'split', path: '/w/850/split', who: 'editor' },
	{ id: 'no place here', path: '/admin', who: 'contributor', status: 403 }
];

async function signIn(context: BrowserContext, baseURL: string, who: Who) {
	await context.addCookies([
		{
			name: 'toli-session',
			value: seeded.tokens[who],
			url: baseURL,
			httpOnly: true,
			sameSite: 'Lax'
		}
	]);
}

/** What is wrong with the page's ink, said in words; nothing when every word is in its place. */
function problems(page: Page): Promise<string[]> {
	return page.evaluate((SLACK) => {
		type Box = { left: number; top: number; right: number; bottom: number };
		type Ink = {
			what: string;
			node: Node;
			element: Element;
			icon: boolean;
			layer: Element;
			scroller: Element | null;
			full: Box;
			seen: Box;
		};
		const label = (e: Element) =>
			e.tagName.toLowerCase() +
			(typeof e.className === 'string' && e.className
				? '.' +
					e.className
						.trim()
						.split(/\s+/)
						.filter((c) => !c.startsWith('svelte-') && !c.startsWith('s-'))
						.join('.')
				: '');
		const at = (b: Box) => `[${[b.left, b.top, b.right, b.bottom].map(Math.round).join(', ')}]`;
		const over = (a: Box, b: Box) =>
			Math.min(
				Math.min(a.right, b.right) - Math.max(a.left, b.left),
				Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
			);
		const styles = new Map<Element, CSSStyleDeclaration>();
		const style = (e: Element) => {
			let s = styles.get(e);
			if (!s) styles.set(e, (s = getComputedStyle(e)));
			return s;
		};

		// How far a run's letters reach over and under its baseline, and the
		// face's own ascent and descent, which place that baseline in its line.
		const canvas = document.createElement('canvas').getContext('2d')!;
		const metrics = new Map<string, TextMetrics>();
		const measure = (text: string, e: Element) => {
			const s = style(e);
			const script = /[\u{1800}-\u{18AF}]/u.test(text);
			const family = script
				? "'Noto Sans Mongolian'"
				: s.fontFamily.includes('monospace')
					? s.fontFamily
					: 'Commissioner';
			const font = `${s.fontStyle} ${script ? 400 : s.fontWeight} ${s.fontSize} ${family}`;
			const key = font + text;
			let m = metrics.get(key);
			if (!m) {
				canvas.font = font;
				metrics.set(key, (m = canvas.measureText(text)));
			}
			return m;
		};

		const transparent = (colour: string) =>
			colour === 'transparent' || /^(rgba|color|oklab|lab)\(.*[,/] ?0\)$/.test(colour);
		const drawn = (s: CSSStyleDeclaration) =>
			!transparent(s.backgroundColor) ||
			s.backgroundImage !== 'none' ||
			s.boxShadow !== 'none' ||
			(['Top', 'Right', 'Bottom', 'Left'] as const).some(
				(side) =>
					parseFloat(s[`border${side}Width`]) > 0 &&
					s[`border${side}Style`] !== 'none' &&
					!transparent(s[`border${side}Color`])
			);
		const isCanvas = (e: Element) => e.matches('.canvas');

		const found: string[] = [];
		const inks: Ink[] = [];

		/** Walks out from a piece of ink: in each box it is in, cut by none, seen where it shows. */
		function place(what: string, node: Node, start: Element, ink: Box, icon: boolean) {
			const layer =
				start.closest('main, footer.end, footer')?.closest('main, footer.end, .canvas, footer') ??
				start.closest('header, nav, .rail, dialog, [popover]') ??
				document.body;
			const seen = { ...ink };
			const full = { ...ink };
			let scroller: Element | null = null;
			let floating = false;
			let contained = true;
			let gone = false;
			for (let e: Element | null = start; e && e !== document.body; e = e.parentElement) {
				const s = style(e);
				if (s.display === 'contents') continue;
				if (floating) {
					if (s.position === 'static' && s.transform === 'none') continue;
					floating = false;
				}
				const r = e.getBoundingClientRect();
				const inline = s.display === 'inline';
				const page = e.matches('main, .shell, .body, .canvas, footer');
				if (!inline && !page && !gone) {
					const box = {
						left: r.left + parseFloat(s.borderLeftWidth),
						top: r.top + parseFloat(s.borderTopWidth),
						right: r.right - parseFloat(s.borderRightWidth),
						bottom: r.bottom - parseFloat(s.borderBottomWidth)
					};
					const out = Math.max(
						box.left - seen.left,
						box.top - seen.top,
						seen.right - box.right,
						seen.bottom - box.bottom
					);
					const clips = (v: string) => v !== 'visible';
					const scrolls = (v: string) => v === 'auto' || v === 'scroll';
					const ellipsis = s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none';
					if (
						contained &&
						!icon &&
						out > SLACK &&
						!ellipsis &&
						!scrolls(s.overflowX) &&
						!scrolls(s.overflowY) &&
						(drawn(s) || e.matches('li, tr, button, summary'))
					) {
						found.push(`${what} ${at(seen)} leaves ${label(e)} ${at(box)} by ${Math.round(out)}px`);
						contained = false;
					}
					if (clips(s.overflowX) || clips(s.overflowY)) {
						const cutX = Math.max(box.left - seen.left, seen.right - box.right);
						const cutY = Math.max(box.top - seen.top, seen.bottom - box.bottom);
						const hides = (v: string) => v === 'hidden' || v === 'clip';
						if (
							contained &&
							!icon &&
							!ellipsis &&
							((hides(s.overflowX) && cutX > SLACK) || (hides(s.overflowY) && cutY > SLACK))
						) {
							found.push(`${what} ${at(seen)} is cut by ${label(e)} ${at(box)}`);
							contained = false;
						}
						const cut = (b: Box) => {
							if (clips(s.overflowX)) {
								b.left = Math.max(b.left, box.left);
								b.right = Math.min(b.right, box.right);
							}
							if (clips(s.overflowY)) {
								b.top = Math.max(b.top, box.top);
								b.bottom = Math.min(b.bottom, box.bottom);
							}
						};
						cut(seen);
						// What a box scrolls away is still there beside its neighbours in it.
						if (!scroller && !scrolls(s.overflowX) && !scrolls(s.overflowY)) cut(full);
						if (seen.right <= seen.left || seen.bottom <= seen.top) gone = true;
						if (scrolls(s.overflowX) || scrolls(s.overflowY)) scroller ??= e;
					}
				}
				if (s.position === 'absolute' || s.position === 'fixed') {
					floating = true;
					contained = false;
				}
				if (isCanvas(e)) {
					// The page scrolls sideways here; down it only in a short window.
					if (s.overflowY === 'hidden' && contained && seen.bottom > r.bottom + SLACK)
						found.push(`${what} ${at(seen)} runs past the canvas, cut at ${Math.round(r.bottom)}`);
					break;
				}
			}
			inks.push({
				what,
				node,
				element: start,
				icon,
				layer,
				scroller,
				full,
				seen: gone ? { left: 0, top: 0, right: 0, bottom: 0 } : seen
			});
		}

		/** Kept for screen readers alone, clipped to a point. */
		const spoken = (e: Element) => {
			for (let a: Element | null = e; a && a !== document.body; a = a.parentElement)
				if (style(a).clipPath === 'inset(50%)') return true;
			return false;
		};
		const visible = (e: Element) =>
			e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
			!e.closest('script, style, noscript, template, select, textarea, .skip') &&
			!spoken(e);

		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const parent = node.parentElement;
			const text = node.textContent ?? '';
			if (!parent || !text.trim() || !visible(parent)) continue;
			const s = style(parent);
			if (parseFloat(s.fontSize) === 0) continue;
			const vertical = s.writingMode.startsWith('vertical');
			for (const run of text.matchAll(/[\u{1800}-\u{18AF}]+|[^\u{1800}-\u{18AF}]+/gu)) {
				if (!run[0].trim()) continue;
				range.setStart(node, run.index);
				range.setEnd(node, run.index + run[0].length);
				const m = measure(run[0].trim(), parent);
				const up = m.actualBoundingBoxAscent;
				const down = m.actualBoundingBoxDescent;
				const shift = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
				for (const r of range.getClientRects()) {
					if (r.width < 1 || r.height < 1) continue;
					const baseline = vertical
						? (r.left + r.right) / 2 - shift
						: (r.top + r.bottom) / 2 + shift;
					place(
						`"${run[0].trim().slice(0, 24)}" in ${label(parent)}`,
						node,
						parent,
						vertical
							? { left: baseline - down, top: r.top, right: baseline + up, bottom: r.bottom }
							: { left: r.left, top: baseline - up, right: r.right, bottom: baseline + down },
						false
					);
				}
			}
		}
		for (const svg of document.querySelectorAll('svg')) {
			const r = svg.getBoundingClientRect();
			if (!visible(svg) || r.width < 8 || r.height < 8 || r.width > 64) continue;
			// Air round the drawing inside its own square.
			const air = r.width / 8;
			place(
				`icon in ${label(svg.parentElement!)}`,
				svg,
				svg.parentElement!,
				{ left: r.left + air, top: r.top + air, right: r.right - air, bottom: r.bottom - air },
				true
			);
			// Alone in a round ground of its own, an icon stands in its middle.
			const ground = svg.parentElement!;
			const g = ground.getBoundingClientRect();
			if (
				ground.childElementCount === 1 &&
				!ground.textContent?.trim() &&
				Math.abs(g.width - g.height) < 1 &&
				parseFloat(style(ground).borderTopLeftRadius) > 0 &&
				drawn(style(ground))
			) {
				const dx = (r.left + r.right) / 2 - (g.left + g.right) / 2;
				const dy = (r.top + r.bottom) / 2 - (g.top + g.bottom) / 2;
				if (Math.max(Math.abs(dx), Math.abs(dy)) > SLACK)
					found.push(
						`the icon of ${label(ground)} ${at(g)} is off its middle by ${Math.round(dx)}, ${Math.round(dy)}px`
					);
			}
		}

		for (const [i, a] of inks.entries()) {
			for (let j = i + 1; j < inks.length; j++) {
				const b = inks[j];
				if (a.node === b.node || a.layer !== b.layer || (a.icon && b.icon)) continue;
				const same = a.scroller === b.scroller;
				const by = same ? over(a.full, b.full) : over(a.seen, b.seen);
				if (by > SLACK)
					found.push(
						`${a.what} ${at(a.full)} lies over ${b.what} ${at(b.full)} by ${Math.round(by)}px`
					);
			}
		}

		const across = document.documentElement.dataset.mode !== 'vertical';
		if (across) {
			for (const ink of inks) {
				if (ink.icon || ink.layer.matches('header, nav, .rail')) continue;
				if (ink.seen.right > innerWidth + SLACK || ink.seen.left < -SLACK)
					found.push(`${ink.what} ${at(ink.seen)} runs off the window`);
			}
		}
		return [...new Set(found)];
	}, SLACK);
}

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
				if (p.who) await signIn(context, baseURL!, p.who);
				const path = typeof p.path === 'string' ? p.path : p.path();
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
