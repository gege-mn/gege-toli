import { expect, test, type BrowserContext } from '@playwright/test';
import { problems } from '../testing/ink.ts';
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
