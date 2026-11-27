import type { FetchLike } from '@gege-mn/ray';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mailLocale, sendSignInLink, signInMail } from './mail.ts';

const LINK = 'https://toli.gege.mn/auth/verify?token=abc_DEF-123';
const HASH = 'a'.repeat(64);
const PROD = {
	ORIGIN: 'https://toli.gege.mn',
	RAY_API_KEY: 'ck_live_test',
	RAY_EMAIL_CHANNEL: 'channel-1',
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
			sendSignInLink({ ...PROD, RAY_EMAIL_CHANNEL: '' }, input, fetchFn)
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
