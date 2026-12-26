import type { FetchLike } from '@gege-mn/ray';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RayError } from '@gege-mn/ray';
import {
	mailFailure,
	mailLocale,
	MailNotSetUp,
	noticeMail,
	sendNotice,
	sendSignInLink,
	signInMail
} from './mail.ts';

const LINK = 'https://toli.gege.mn/auth/verify?token=abc_DEF-123';
const HASH = 'a'.repeat(64);
const PROD = {
	ORIGIN: 'https://toli.gege.mn',
	RAY_API_KEY: 'ck_live_test',
	RAY_EMAIL_CHANNEL_ID: 'channel-1',
	MAIL_FROM: 'toli@gege.example'
};

const ray = () =>
	vi.fn<FetchLike>(() => Promise.resolve(Response.json({ sendId: 'send-1' }, { status: 202 })));

afterEach(() => vi.restoreAllMocks());

describe('signInMail', () => {
	it('is in Cyrillic for bichig and Cyrillic visitors, in English for English ones', () => {
		expect(mailLocale('mn-Mong')).toBe('mn-MN');
		expect(mailLocale('mn-MN')).toBe('mn-MN');
		expect(mailLocale('en')).toBe('en');
		expect(signInMail(LINK, 'mn-MN', PROD.ORIGIN).subject).toBe('Гэгэ толь: нэвтрэх холбоос');
		expect(signInMail(LINK, 'en', PROD.ORIGIN).subject).toBe('Your sign-in link for Gege Toli');
	});

	it('gives the link in both parts and says it works once within 15 minutes', () => {
		const mn = signInMail(LINK, 'mn-MN', PROD.ORIGIN);
		expect(mn.bodyText).toContain(LINK);
		expect(mn.bodyText).toContain('15 минутын дотор ганц л удаа');
		expect(mn.bodyHtml).toContain(`href="${LINK}"`);
		expect(mn.bodyHtml).toContain('<html lang="mn-MN">');
		expect(mn.bodyText).toContain('Гэгэ толь · toli.gege.mn');
		expect(mn.bodyHtml).not.toContain('Gege Toli');
		const en = signInMail(LINK, 'en', PROD.ORIGIN);
		expect(en.bodyText).toContain('The link works once, within 15 minutes.');
		expect(en.bodyText).toContain('toli.gege.mn');
	});

	it('escapes the link in HTML and refuses one that Ray would read as a template', () => {
		const html = signInMail(`${LINK}&a="b"`, 'en', PROD.ORIGIN).bodyHtml;
		expect(html).toContain('&amp;a=&quot;b&quot;');
		expect(html).not.toContain('a="b"');
		expect(() => signInMail(`${LINK}{{x}}`, 'en', PROD.ORIGIN)).toThrow();
	});
});

describe('sendSignInLink', () => {
	it('prints the link on this machine and sends nothing, even with a key', async () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		const fetchFn = ray();
		const local = { ...PROD, ORIGIN: 'http://localhost:5173' };
		const result = await sendSignInLink(
			local,
			{ email: 'a@example.com', link: LINK, tokenHash: HASH, locale: 'en' },
			fetchFn
		);
		expect(result).toEqual({ via: 'console' });
		expect(fetchFn).not.toHaveBeenCalled();
		expect(log.mock.calls.flat().join(' ')).toContain(LINK);
	});

	it('refuses to send from a deployed site without a key or a channel', async () => {
		const fetchFn = ray();
		const input = { email: 'a@example.com', link: LINK, tokenHash: HASH, locale: 'en' };
		await expect(
			sendSignInLink({ ...PROD, RAY_API_KEY: undefined }, input, fetchFn)
		).rejects.toThrow();
		await expect(
			sendSignInLink({ ...PROD, RAY_EMAIL_CHANNEL_ID: '' }, input, fetchFn)
		).rejects.toThrow();
		expect(fetchFn).not.toHaveBeenCalled();
	});

	it('sends through Ray once per token, keyed by its hash', async () => {
		const fetchFn = ray();
		const result = await sendSignInLink(
			PROD,
			{ email: 'a@example.com', link: LINK, tokenHash: HASH, locale: 'mn-Mong' },
			fetchFn
		);
		expect(result).toEqual({ via: 'ray', sendId: 'send-1' });
		expect(fetchFn).toHaveBeenCalledTimes(1);
		const [url, init] = fetchFn.mock.calls[0];
		expect(url).toBe('https://ray-api.gege.mn/send');
		const headers = new Headers(init.headers);
		expect(headers.get('authorization')).toBe('Bearer ck_live_test');
		expect(headers.get('idempotency-key')).toBe(`toli-signin-${HASH}`);
		const body = JSON.parse(init.body as string) as Record<string, unknown>;
		expect(body).toEqual({
			channelConfigId: 'channel-1',
			content: signInMail(LINK, 'mn-MN', PROD.ORIGIN),
			recipient: { email: 'a@example.com', from: { name: 'Gege Toli', email: 'toli@gege.example' } }
		});
	});

	it('passes Ray’s refusal on to the caller', async () => {
		const fetchFn = vi.fn<FetchLike>(() =>
			Promise.resolve(Response.json({ error: 'validation_error', message: 'bad' }, { status: 400 }))
		);
		await expect(
			sendSignInLink(
				PROD,
				{ email: 'a@example.com', link: LINK, tokenHash: HASH, locale: 'en' },
				fetchFn
			)
		).rejects.toMatchObject({ status: 400, code: 'validation_error' });
	});
});

describe('the passkey notice', () => {
	it('says what was done, in the mail language, and what to do if it was not them', () => {
		const added = noticeMail('passkey-added', 'mn-MN', PROD.ORIGIN);
		expect(added.subject).toBe('Гэгэ толь: нэвтрэх түлхүүр нэмлээ');
		expect(added.bodyText).toContain('Бүх төхөөрөмжөөс гарах');
		expect(added.bodyHtml).toContain('<html lang="mn-MN">');
		expect(added.bodyHtml).not.toContain('<a ');
		const removed = noticeMail('passkey-removed', 'en', PROD.ORIGIN);
		expect(removed.subject).toBe('A passkey was removed from your Gege Toli account');
		expect(removed.bodyText).toContain('Sign out everywhere');
		expect(removed.bodyText).toContain('toli.gege.mn');
		for (const mail of [added, removed]) expect(JSON.stringify(mail)).not.toMatch(/[{}]{2}/);
	});

	it('is printed in development and sent through Ray deployed, once per key', async () => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const fetchFn = ray();
		const input = {
			email: 'a@example.com',
			notice: 'passkey-added' as const,
			locale: 'en',
			key: 'k1'
		};
		expect(await sendNotice({ ...PROD, ORIGIN: 'http://localhost:5173' }, input, fetchFn)).toEqual({
			via: 'console'
		});
		expect(fetchFn).not.toHaveBeenCalled();
		expect(await sendNotice(PROD, input, fetchFn)).toEqual({ via: 'ray', sendId: 'send-1' });
		const [, init] = fetchFn.mock.calls[0];
		expect(new Headers(init.headers).get('idempotency-key')).toBe('toli-notice-k1');
		expect(JSON.parse(init.body as string)).toMatchObject({
			content: noticeMail('passkey-added', 'en', PROD.ORIGIN),
			recipient: { email: 'a@example.com' }
		});
		await expect(sendNotice({ ...PROD, RAY_API_KEY: undefined }, input, fetchFn)).rejects.toThrow(
			MailNotSetUp
		);
	});
});

describe('mailFailure', () => {
	it('gives Ray’s status and code, and nothing of a message', () => {
		const e = new RayError({
			status: 400,
			code: 'validation_error',
			message: 'a@example.com is not deliverable',
			requestId: 'req-1'
		});
		expect(mailFailure(e)).toBe('ray 400 validation_error (request req-1)');
		expect(mailFailure(new MailNotSetUp())).toContain('RAY_API_KEY');
		expect(mailFailure(new TypeError('fetch to a@example.com failed'))).toBe('TypeError');
		expect(mailFailure('a@example.com')).toBe('unknown');
	});
});
