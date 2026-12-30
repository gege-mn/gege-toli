import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { romanize } from '#lib/bichig/roman.ts';
import { m } from '#lib/paraglide/messages.js';
import { nameValues } from '#lib/server/auth/names.ts';
import { locales, SPOKEN, type Locale } from '#lib/shell/locale.ts';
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
		expect(columns.length).toBeGreaterThan(1);
		for (const [span, attrs] of columns) {
			// A number or a day is read as it stands.
			if (!attrs.includes('lang="und-Latn"')) expect(attrs, span).toContain('aria-hidden="true"');
		}
		expect(body).toContain('lang="mn-Cyrl"');
	}
	const outside = body.replace(/<span class="[^"]*\bmongol\b[^"]*"[^>]*>[^<]*</g, '');
	expect(outside.replace(/value="[^"]*"/g, '')).not.toMatch(STRAY);
}

const page = (data: object, form: object | null = null) => ({ data, form, params: {} }) as never;

const KEY = { id: 'k1', name: null, createdAt: '2026-11-27T10:00:00.000Z', usedAt: null };

describe.each(locales)('the account pages in %s', (locale) => {
	const vertical = locale === 'mn-Mong';
	const account = (data: object, form: object | null = null) =>
		renderIn(
			locale,
			AccountPage,
			page(
				{
					number: 40,
					role: 'contributor',
					display: 'named',
					values: nameValues(NAME),
					passkeys: [],
					passkeyFresh: false,
					passkeyRecent: false,
					editor: false,
					check: false,
					redirectTo: null,
					nameLocked: false,
					nameAsked: null,
					proofMax: 1024,
					...data
				},
				form
			),
			{ path: '/account', routeId: '/account' }
		).body;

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
		for (const field of ['bichig.given.roman', 'cyrillic.given', 'latin.father'])
			expect(body).toContain(`name="${field}"`);
		// These are for the account page, once there is time for them.
		expect(body).not.toMatch(/name="[^"]*(?:family|middle)/);
		// Without JavaScript only the romanization posts: the script's own field could not follow it.
		expect(body).not.toContain('name="bichig.given"');
		expect(body).toContain('type="radio"');
		expect(body).toContain('name="terms"');
		expect(body).toMatch(/href="[^"]*\/terms"/);
	});

	it('have the stored name in the fields that work without JavaScript', () => {
		const { body } = renderIn(
			locale,
			SetupPage,
			page({ number: 12, values: nameValues(NAME), display: 'named', redirectTo: null }),
			{ path: '/account/setup', routeId: '/account/setup' }
		);
		const field = body.match(/<input[^>]*name="bichig\.given\.roman"[^>]*>/)?.[0];
		expect(field).toContain(`value="${romanize(NAME.bichig.given)}"`);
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

	it('show the account: name, number, passkeys, what was done, signing out', () => {
		const body = account({
			number: 1,
			role: 'owner',
			editor: true,
			passkeys: [{ id: 'k1', name: 'Laptop', createdAt: '2026-11-27T10:00:00.000Z', usedAt: null }]
		});
		looksRight(locale, body);
		expect(skippedHeading(body)).toBeNull();
		expect(body).toContain('Баяр Дорж');
		expect(body).toContain('№ 1<');
		expect(body).toMatch(/href="[^"]*\/u\/1"/);
		expect(body).toMatch(/href="[^"]*\/suggestions\?person=1"/);
		expect(body).toContain('Laptop');
		expect(body).toContain(locale === 'en' ? 'Nov 27, 2026' : '2026.11.27');
		expect(body).toMatch(/action="[^"]*\/signout"/);
		expect(body).toContain('action="?/everywhere"');
		expect(body).toContain('id="editor-title"');
		// The owner's account is never deleted, so there is no form for it.
		expect(body).not.toContain('action="?/delete"');
	});

	it('ask an editor for a passkey at the head: to add one, then to confirm it', () => {
		const none = account({ role: 'editor', editor: true });
		expect(none).toContain('id="editor-title"');
		expect(none.match(/name="passkey-name"/g)).toHaveLength(1);
		const added = account({ role: 'editor', editor: true, passkeys: [KEY] });
		expect(added).toContain('id="editor-title"');
		expect(added).not.toContain('name="passkey-name"');
		const confirmed = account({
			role: 'editor',
			editor: true,
			passkeys: [KEY],
			passkeyFresh: true,
			passkeyRecent: true
		});
		expect(confirmed).not.toContain('id="editor-title"');
		expect(confirmed.match(/name="passkey-name"/g)).toHaveLength(1);
	});

	it('keep a refused name open, with what was typed and what is wrong', () => {
		const closed = account({});
		expect(closed).not.toMatch(/<details[^>]* open/);
		const body = account(
			{},
			{
				form: 'name',
				values: { ...nameValues(NAME), 'latin.family': 'borjigin' },
				errors: [{ code: 'script', field: 'latin.family' }]
			}
		);
		// The form, and in it the name in Latin and the family name, folded while nothing is in them.
		expect(body.match(/<details[^>]* open/g)).toHaveLength(3);
		expect(body).toContain('value="borjigin"');
		expect(body).toContain('role="alert"');
		expect(skippedHeading(body)).toBeNull();
	});

	it('help to take a part out of a name: its fields stay in sight, and what is left of it is marked', () => {
		const stored = nameValues({
			bichig: { given: toScript('bayar'), family: toScript('borjigin') },
			cyrillic: { given: 'Баяр', family: 'Боржигин' },
			latin: { given: 'Bayar', family: 'Borjigin' }
		});
		const refused = (sent: Partial<typeof stored>, ...errors: object[]) =>
			account({ values: stored }, { form: 'name', values: { ...stored, ...sent }, errors });
		const marked = (body: string) =>
			[...body.matchAll(/<input[^>]*aria-invalid="true"[^>]*>/g)].map(
				([tag]) => /name="([^"]+)"/.exec(tag)?.[1]
			);
		const father = { 'bichig.father': toScript('dorji'), 'cyrillic.father': 'Дорж' };
		const emptied = { 'cyrillic.family': '', 'bichig.family': '' };

		const left = refused(
			{ ...father, 'latin.father': 'Dorj', ...emptied },
			{ code: 'parts-differ' }
		);
		expect(marked(left)).toEqual(['latin.family']);
		expect(left).toContain(
			m.account_errorOnlyHere({}, { locale: locale === 'en' ? 'en' : SPOKEN })
		);

		const none = refused(
			{ ...emptied, 'latin.family': '' },
			...(['bichig', 'cyrillic', 'latin'] as const).map((script) => ({
				code: 'father-or-family',
				script
			}))
		);
		expect(marked(none)).not.toContain('cyrillic.family');
		expect(none.match(/<details[^>]* open/g)).toHaveLength(3);

		// Without scripts the bichig is emptied by hand, and what was sent comes back.
		const byHand = refused({ ...father, 'cyrillic.family': '' }, { code: 'parts-differ' });
		expect(/<input[^>]*name="bichig\.family\.roman"[^>]*>/.exec(byHand)?.[0]).toContain(
			`value="${romanize(stored['bichig.family'])}"`
		);
	});

	it('have every part of a name on the account page', () => {
		const body = account({});
		for (const part of ['given', 'father', 'middle', 'family'])
			expect(body).toContain(`name="bichig.${part}.roman"`);
		expect(body).not.toContain('type="file"');
		expect(body).not.toContain('multipart/form-data');
	});

	describe('of an editor whose name was checked', () => {
		const other = nameValues({
			bichig: { given: toScript('bolud'), father: toScript('dorji') },
			cyrillic: { given: 'Болд', father: 'Дорж' }
		});
		const locked = (data: object = {}, form: object | null = null) =>
			account({ role: 'editor', nameLocked: true, ...data }, form);
		const tag = (body: string, pattern: RegExp) => pattern.exec(body)?.[0] ?? '';

		it('ask for a document with the new name', () => {
			const body = locked();
			looksRight(locale, body);
			expect(tag(body, /<form[^>]*action="\?\/name"[^>]*>/)).toContain(
				'enctype="multipart/form-data"'
			);
			const file = tag(body, /<input[^>]*type="file"[^>]*>/);
			expect(file).toContain('name="proof"');
			expect(file).toContain('accept="image/jpeg,image/png,image/webp,application/pdf"');
			expect(file).toContain('required');
			expect(file).toMatch(/aria-describedby="[^"]+"/);
			expect(body).not.toMatch(/<details[^>]* open/);
		});

		it('say what is wrong with it, open', () => {
			const body = locked({}, { form: 'name', values: other, errors: [], proof: 'proof' });
			expect(body.match(/<details[^>]* open/g)).toHaveLength(1);
			expect(body).toContain('value="Болд"');
			expect(body).toContain('role="alert"');
			expect(tag(body, /<input[^>]*type="file"[^>]*>/)).toContain('aria-invalid="true"');
			// Nothing is wrong with the file here, so nothing is said at it.
			const same = locked({}, { form: 'name', values: other, errors: [], proof: 'same' });
			expect(same).toContain('role="alert"');
			expect(tag(same, /<input[^>]*type="file"[^>]*>/)).not.toContain('aria-invalid');
		});

		it('show the name that waits, which can only be taken back', () => {
			const body = locked({ nameAsked: { values: other, waits: true, reason: null } });
			looksRight(locale, body);
			expect(body).toContain('Болд Дорж');
			expect(body).toContain('Баяр Дорж');
			expect(body).toContain('action="?/withdrawName"');
			expect(body).not.toContain('action="?/name"');
			expect(skippedHeading(body)).toBeNull();
		});

		it('say so when something else happened first, whatever stands there now', () => {
			const waiting = { nameAsked: { values: other, waits: true, reason: null } };
			const gone = { form: 'name', gone: true };
			const open = { form: 'name', values: other, errors: [], proof: 'open' };
			expect(locked(waiting)).not.toContain('role="alert"');
			expect(locked({}, gone).match(/role="alert"/g)).toHaveLength(1);
			expect(locked({}, gone)).not.toMatch(/<details[^>]* open/);
			expect(locked(waiting, open).match(/role="alert"/g)).toHaveLength(1);
		});

		it('say that what waits goes with the account', () => {
			const goes = m.account_deleteNameAsked({}, { locale: locale === 'en' ? 'en' : SPOKEN });
			const asked = { values: other, reason: null };
			expect(locked({ nameAsked: { ...asked, waits: true } })).toContain(goes);
			expect(locked({ nameAsked: { ...asked, waits: false } })).not.toContain(goes);
			expect(locked()).not.toContain(goes);
		});

		it('say why it was turned down, or that nobody came to it, and let them send it again', () => {
			const why = 'Зураг бүдэг байна';
			const declined = locked({ nameAsked: { values: other, waits: false, reason: why } });
			looksRight(locale, declined);
			expect(declined).toContain(why);
			expect(declined).toContain('action="?/name"');
			expect(declined).toContain('value="Болд"');
			const lapsed = locked({ nameAsked: { values: other, waits: false, reason: null } });
			looksRight(locale, lapsed);
			expect(lapsed).toContain('class="notice');
			expect(lapsed).toContain('action="?/name"');
			// No editor any more: the name is theirs to change, and the old answer says nothing.
			const free = account({ nameAsked: { values: other, waits: false, reason: why } });
			expect(free).not.toContain(why);
			expect(free).toContain('value="Баяр"');
		});
	});

	it('let a contributor delete their account, saying what stays', () => {
		const body = account({ display: 'numbered' });
		expect(body).toContain('action="?/delete"');
		expect(body).toContain('name="sure"');
		expect(body).not.toContain('id="editor-title"');
		expect(body).toContain(m.account_deleteStays({}, { locale: locale === 'en' ? 'en' : SPOKEN }));
	});

	it('go down their headings one level at a time', () => {
		const setup = renderIn(
			locale,
			SetupPage,
			page({ number: 12, values: nameValues(null), display: 'numbered', redirectTo: null }),
			{ path: '/account/setup', routeId: '/account/setup' }
		).body;
		expect(skippedHeading(setup)).toBeNull();
		// Its three steps, each a part with a heading of its own.
		expect(setup.match(/<h2[\s>]/g)?.length).toBeGreaterThanOrEqual(3);
	});

	it('show each way to be shown as it would look, with the number that is theirs', () => {
		const setup = (values: ReturnType<typeof nameValues>) =>
			renderIn(
				locale,
				SetupPage,
				page({ number: 12, values, display: 'numbered', redirectTo: null }),
				{ path: '/account/setup', routeId: '/account/setup' }
			).body;
		expect(setup(nameValues(null))).toContain('№ 12');
		// A name is not a live region: it would be read out at every key typed.
		expect(setup(nameValues(NAME))).not.toContain('aria-live');
		if (!vertical) expect(setup(nameValues(NAME))).toContain('Баяр Дорж');
	});
});
