import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { nameValues } from '#lib/server/auth/names.ts';
import { locales, type Locale } from '#lib/shell/locale.ts';
import { renderIn, skippedHeading } from '#lib/testing/render.ts';
import VerifyPage from '../auth/verify/+page.svelte';
import SentPage from '../signin/sent/+page.svelte';
import SignInPage from '../signin/+page.svelte';
import SetupPage from './setup/+page.svelte';
import AccountPage from './+page.svelte';

// Format controls and the invisibles of bichig, which only ever appear inside bichig words.
const STRAY = /[\u180B-\u180F\u200B-\u200D\u202F]/u;
const NAME = {
	bichig: { given: toScript('bayar'), father: toScript('dorji') },
	cyrillic: { given: 'Баяр', father: 'Дорж' }
};

/** The page's own markup: one h1, Cyrillic twins of bichig, no raw invisibles outside bichig words. */
function looksRight(locale: Locale, body: string) {
	expect(body.match(/<h1[\s>]/g)).toHaveLength(1);
	if (locale === 'mn-Mong') {
		// The spans that hold the words; a column made of spans (the bichig field's) holds none itself.
		const columns = [...body.matchAll(/<span class="[^"]*\bmongol\b[^"]*"([^>]*)>([^<]+)</g)];
		expect(columns.length).toBeGreaterThan(2);
		for (const [span, attrs] of columns) expect(attrs, span).toContain('aria-hidden="true"');
		expect(body).toContain('lang="mn-Cyrl"');
	}
	const outside = body.replace(/<span class="[^"]*\bmongol\b[^"]*"[^>]*>[^<]*</g, '');
	expect(outside.replace(/value="[^"]*"/g, '')).not.toMatch(STRAY);
}

const page = (data: object, form: object | null = null) => ({ data, form, params: {} }) as never;

describe.each(locales)('the account pages in %s', (locale) => {
	const vertical = locale === 'mn-Mong';

	it('ask for an address and the Turnstile check, in columns on the bichig site', () => {
		const { body, head } = renderIn(
			locale,
			SignInPage,
			page({
				siteKey: '1x00000000000000000000AA',
				redirectTo: '/en/w/5',
				signedIn: false,
				deleted: false
			}),
			{ path: '/signin', routeId: '/signin' }
		);
		looksRight(locale, body);
		expect(body).toContain(vertical ? 'class="signin v' : 'class="signin h');
		expect(body).toContain('type="email"');
		expect(body).toContain('name="redirectTo" value="/en/w/5"');
		expect(body).toContain('class="turnstile');
		expect(body).toContain('<noscript>');
		expect(head).toContain('<title>');
		// robots.txt keeps crawlers off it, so it names no address for them either.
		expect(head).toContain('<meta name="robots" content="noindex"/>');
		expect(head).not.toContain('rel="canonical"');
		expect(head).not.toContain('hreflang');
	});

	it('say what went wrong with the address beside it', () => {
		const { body } = renderIn(
			locale,
			SignInPage,
			page(
				{ siteKey: 'k', redirectTo: null, signedIn: false, deleted: false },
				{ code: 'email', email: 'nope' }
			),
			{ path: '/signin', routeId: '/signin' }
		);
		expect(body).toContain('aria-invalid="true"');
		expect(body).toContain('value="nope"');
	});

	it('say where the link went, and that it is printed in the terminal here', () => {
		const { body } = renderIn(
			locale,
			SentPage,
			page({ email: 'a@example.com', redirectTo: null, dev: true }),
			{ path: '/signin/sent', routeId: '/signin/sent' }
		);
		looksRight(locale, body);
		expect(body).toContain('a@example.com');
		expect(body).toContain('class="notice');
	});

	it('offer one button for a good link and a new link for a spent one', () => {
		const good = renderIn(locale, VerifyPage, page({ token: 'T'.repeat(43), redirectTo: null }), {
			path: '/auth/verify',
			routeId: '/auth/verify'
		}).body;
		looksRight(locale, good);
		expect(good).toContain(`name="token" value="${'T'.repeat(43)}"`);
		expect(good).toContain('method="POST"');
		const spent = renderIn(locale, VerifyPage, page({ token: null, redirectTo: null }), {
			path: '/auth/verify',
			routeId: '/auth/verify'
		}).body;
		looksRight(locale, spent);
		expect(spent).not.toContain('name="token"');
		expect(spent).toMatch(/href="[^"]*\/signin"/);
	});

	it('set up a name in three scripts, the display and the terms', () => {
		const { body } = renderIn(
			locale,
			SetupPage,
			page({ number: 12, values: nameValues(null), display: 'named', redirectTo: null }),
			{ path: '/account/setup', routeId: '/account/setup' }
		);
		looksRight(locale, body);
		for (const field of ['bichig.given', 'cyrillic.given', 'latin.father', 'bichig.family'])
			expect(body).toContain(`name="${field}"`);
		expect(body).toContain('name="bichig.given.roman"');
		expect(body).toContain('type="radio"');
		expect(body).toContain('name="terms"');
		expect(body).toMatch(/href="[^"]*\/terms"/);
	});

	it('let someone who will not accept the terms delete the sign-in', () => {
		const { body } = renderIn(
			locale,
			SetupPage,
			page({ number: 12, values: nameValues(null), display: 'named', redirectTo: null }),
			{ path: '/account/setup', routeId: '/account/setup' }
		);
		expect(body).toMatch(/action="[^"]*\/account\?\/delete"/);
		expect(body).toContain('name="sure"');
	});

	it('put each problem at its field', () => {
		const values = { ...nameValues(null), 'cyrillic.given': 'Bayar' };
		const { body } = renderIn(
			locale,
			SetupPage,
			page(
				{ number: 12, values: nameValues(null), display: 'named', redirectTo: null },
				{
					values,
					errors: [
						{ code: 'missing', field: 'bichig.given' },
						{ code: 'script', field: 'cyrillic.given' }
					],
					display: 'named',
					terms: false,
					termsMissing: true
				}
			),
			{ path: '/account/setup', routeId: '/account/setup' }
		);
		expect(body).toContain('value="Bayar"');
		expect(body.match(/aria-invalid="true"/g)?.length).toBeGreaterThanOrEqual(2);
		expect(body).toContain('role="alert"');
	});

	it('show the account: number, role, passkeys, sign out and delete', () => {
		const { body } = renderIn(
			locale,
			AccountPage,
			page({
				number: 1,
				role: 'owner',
				display: 'named',
				values: nameValues(NAME),
				passkeys: [
					{ id: 'k1', name: 'Laptop', createdAt: '2026-11-27T10:00:00.000Z', usedAt: null }
				],
				passkeyFresh: false,
				passkeyRecent: false,
				editor: true,
				check: false,
				redirectTo: null
			}),
			{ path: '/account', routeId: '/account' }
		);
		looksRight(locale, body);
		expect(body).toMatch(/>\s*1\s*</);
		expect(body).toContain('Laptop');
		expect(body).toContain(locale === 'en' ? '27 November 2026' : '2026.11.27');
		expect(body).toMatch(/action="[^"]*\/signout"/);
		expect(body).toContain('action="?/everywhere"');
		expect(body).toContain('id="editor-title"');
		// The owner's account is never deleted, so there is no form for it.
		expect(body).not.toContain('action="?/delete"');
	});

	it('let a contributor delete their account, saying what stays', () => {
		const { body } = renderIn(
			locale,
			AccountPage,
			page({
				number: 40,
				role: 'contributor',
				display: 'numbered',
				values: nameValues(NAME),
				passkeys: [],
				passkeyFresh: false,
				passkeyRecent: false,
				editor: false,
				check: false,
				redirectTo: null
			}),
			{ path: '/account', routeId: '/account' }
		);
		expect(body).toContain('action="?/delete"');
		expect(body).toContain('name="sure"');
		expect(body).not.toContain('id="editor-title"');
		expect(body).toContain('CC BY 4.0');
	});

	it('go down their headings one level at a time', () => {
		const setup = renderIn(
			locale,
			SetupPage,
			page({ number: 12, values: nameValues(null), display: 'numbered', redirectTo: null }),
			{ path: '/account/setup', routeId: '/account/setup' }
		).body;
		expect(skippedHeading(setup)).toBeNull();
		// The preview is not a live region: it would be read out at every key typed.
		expect(setup).not.toContain('aria-live="polite"><h');
		expect(setup).toMatch(/<section class="preview[^"]*" aria-labelledby="[^"]*">/);
		expect(setup).toContain('№ 12');
	});
});
