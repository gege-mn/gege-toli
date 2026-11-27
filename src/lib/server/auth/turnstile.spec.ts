import { describe, expect, it, vi } from 'vitest';
import {
	TEST_SECRET,
	TEST_SITE_KEY,
	TURNSTILE_TIMEOUT_MS,
	turnstileSiteKey,
	verifyTurnstile
} from './turnstile.ts';

const PROD = {
	ORIGIN: 'https://toli.gege.mn',
	TURNSTILE_SECRET: 'secret',
	TURNSTILE_SITE_KEY: 'site'
};
const DEV = {
	ORIGIN: 'http://localhost:5173',
	TURNSTILE_SECRET: 'secret',
	TURNSTILE_SITE_KEY: 'site'
};

const answering = (body: unknown, status = 200) =>
	vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

describe('turnstileSiteKey', () => {
	it('is the real key in production and Cloudflare’s test key on this machine', () => {
		expect(turnstileSiteKey(PROD)).toBe('site');
		expect(turnstileSiteKey(DEV)).toBe(TEST_SITE_KEY);
	});
});

describe('verifyTurnstile', () => {
	it('asks siteverify with the secret, the token and the address', async () => {
		const fetchFn = answering({ success: true, hostname: 'toli.gege.mn' });
		expect(await verifyTurnstile(PROD, 'tok', '1.2.3.4', fetchFn)).toBe(true);
		const [url, init] = fetchFn.mock.calls[0];
		expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
		const body = init!.body as FormData;
		expect([body.get('secret'), body.get('response'), body.get('remoteip')]).toEqual([
			'secret',
			'tok',
			'1.2.3.4'
		]);
		expect(init!.signal).toBeInstanceOf(AbortSignal);
	});

	it('uses the test secret on this machine and does not check the host name', async () => {
		const fetchFn = answering({ success: true, hostname: 'example.com' });
		expect(await verifyTurnstile(DEV, 'tok', null, fetchFn)).toBe(true);
		const body = fetchFn.mock.calls[0][1]!.body as FormData;
		expect(body.get('secret')).toBe(TEST_SECRET);
		expect(body.has('remoteip')).toBe(false);
	});

	it('says no to a token for another site', async () => {
		expect(
			await verifyTurnstile(
				PROD,
				'tok',
				null,
				answering({ success: true, hostname: 'evil.example' })
			)
		).toBe(false);
	});

	it('fails closed in production', async () => {
		const ok = answering({ success: true, hostname: 'toli.gege.mn' });
		expect(await verifyTurnstile({ ORIGIN: PROD.ORIGIN }, 'tok', null, ok)).toBe(false);
		expect(ok).not.toHaveBeenCalled();
		for (const token of ['', undefined, null, 5, 'x'.repeat(2049)]) {
			expect(await verifyTurnstile(PROD, token, null, ok)).toBe(false);
		}
		expect(await verifyTurnstile(PROD, 'tok', null, answering({ success: false }))).toBe(false);
		expect(
			await verifyTurnstile(
				PROD,
				'tok',
				null,
				answering({ success: 'true', hostname: 'toli.gege.mn' })
			)
		).toBe(false);
		expect(await verifyTurnstile(PROD, 'tok', null, answering({ success: true }, 500))).toBe(false);
		const broken = vi.fn<typeof fetch>(() => Promise.resolve(new Response('not json')));
		expect(await verifyTurnstile(PROD, 'tok', null, broken)).toBe(false);
		const down = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('network')));
		expect(await verifyTurnstile(PROD, 'tok', null, down)).toBe(false);
	});

	it('gives up when siteverify does not answer in time', async () => {
		const timeout = vi
			.spyOn(AbortSignal, 'timeout')
			.mockImplementation(() => AbortSignal.abort(new DOMException('late', 'TimeoutError')));
		const hang = vi.fn<typeof fetch>(
			(_url, init) =>
				new Promise((_resolve, reject) => {
					const signal = init!.signal!;
					if (signal.aborted) reject(signal.reason as Error);
					signal.addEventListener('abort', () => reject(signal.reason as Error));
				})
		);
		try {
			expect(await verifyTurnstile(PROD, 'tok', null, hang)).toBe(false);
			expect(timeout).toHaveBeenCalledWith(TURNSTILE_TIMEOUT_MS);
		} finally {
			timeout.mockRestore();
		}
	});
});
