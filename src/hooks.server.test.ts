import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import { handle } from './hooks.server.ts';

const PAGE = '<html lang="%toli.lang%" dir="%toli.dir%" data-mode="%toli.mode%"></html>';
const FACE = '<html data-face="%toli.face%"><link href="/fonts/%toli.font%"></html>';

function event(
	path: string,
	{
		cookie,
		dest = 'document',
		method = 'GET',
		host = 'https://toli.gege.mn',
		origin = 'https://toli.gege.mn'
	} = {} as {
		cookie?: string;
		dest?: string;
		method?: string;
		host?: string;
		origin?: string;
	}
) {
	const url = new URL(host + path);
	const headers = new Headers({ 'sec-fetch-dest': dest });
	if (cookie) headers.set('cookie', cookie);
	return {
		url,
		request: new Request(url, { method, headers }),
		cookies: {
			get: (name: string) =>
				cookie
					?.split('; ')
					.find((one) => one.startsWith(`${name}=`))
					?.slice(name.length + 1)
		},
		locals: {},
		platform: { env: { ORIGIN: origin } },
		route: { id: '/' }
	} as unknown as RequestEvent;
}

async function answer(path: string, options?: Parameters<typeof event>[1], page = PAGE) {
	const e = event(path, options);
	let html = '';
	const response = await handle({
		event: e,
		resolve: async (_event, opts) => {
			html = (await opts?.transformPageChunk?.({ html: page, done: true })) ?? page;
			return new Response(html, { headers: { 'content-type': 'text/html' } });
		}
	});
	return { response, html, locals: e.locals };
}

describe('the head of every page', () => {
	it('names the reader’s face and asks for its file, before the first paint', async () => {
		expect((await answer('/', {}, FACE)).html).toMatch(/"bulga".*"\/fonts\/bulga-variable-/);
		expect((await answer('/mn', { cookie: 'toli-face=zuram' }, FACE)).html).toMatch(
			/"zuram".*"\/fonts\/zuram-/
		);
		expect((await answer('/', { cookie: 'toli-face="><script>' }, FACE)).html).toMatch(/"bulga"/);
	});

	it('says its language, direction and mode before the first paint', async () => {
		expect((await answer('/')).html).toBe(
			'<html lang="mn-Mong" dir="ltr" data-mode="vertical"></html>'
		);
		expect((await answer('/mn/w/5')).html).toBe(
			'<html lang="mn-MN" dir="ltr" data-mode="horizontal"></html>'
		);
		expect((await answer('/en')).html).toBe(
			'<html lang="en" dir="ltr" data-mode="horizontal"></html>'
		);
	});

	it('holds no invisible character as itself, in a comment or a query a person typed', async () => {
		const zwj = String.fromCodePoint(0x200d);
		const { html } = await answer('/en/search', undefined, `<p>a${zwj}</p><input value="${zwj}">`);
		expect(html).toBe('<p>a&#x200D;</p><input value="&#x200D;">');
	});

	it('says its language in a header too', async () => {
		expect((await answer('/en/about')).response.headers.get('content-language')).toBe('en');
		expect((await answer('/data/head.json')).response.headers.get('content-language')).toBeNull();
	});

	it('keeps the pages behind a sign-in, and the sign-in, out of search engines', async () => {
		for (const path of ['/account', '/mn/signin', '/en/admin/people', '/review']) {
			expect((await answer(path)).response.headers.get('x-robots-tag'), path).toBe(
				'noindex, nofollow'
			);
		}
		for (const path of ['/', '/en/about', '/w/1', '/accounts-of-old'])
			expect((await answer(path)).response.headers.get('x-robots-tag'), path).toBeNull();
	});

	it('knows who is signed in, from the session (nobody, until auth is in)', async () => {
		expect((await answer('/')).locals).toEqual({ user: null });
	});
});

describe('a remembered language', () => {
	it('takes a bichig address to the same page in that language', async () => {
		const { response } = await answer('/w/5?x=1', { cookie: 'toli-locale=en' });
		expect(response.status).toBe(307);
		expect(response.headers.get('location')).toBe('/en/w/5?x=1');
		expect(response.headers.get('vary')).toBe('cookie');
		expect(response.headers.get('cache-control')).toBe('no-store');
	});

	it('never moves an address that names its language, or bichig itself', async () => {
		expect((await answer('/mn/w/5', { cookie: 'toli-locale=en' })).response.status).toBe(200);
		expect((await answer('/w/5', { cookie: 'toli-locale=mn-Mong' })).response.status).toBe(200);
		expect((await answer('/w/5', { cookie: 'toli-locale=xx' })).response.status).toBe(200);
		expect((await answer('/w/5')).response.status).toBe(200);
	});

	it('moves only a page being opened, never data, a file or a form', async () => {
		const cookie = 'toli-locale=en';
		expect((await answer('/w/5/__data.json', { cookie, dest: 'empty' })).response.status).toBe(200);
		expect((await answer('/data/head.json', { cookie })).response.status).toBe(200);
		expect((await answer('/w/5', { cookie, method: 'POST' })).response.status).toBe(200);
	});
});

describe('the host', () => {
	it('sends a page asked of another host to the same address on the site', async () => {
		const { response } = await answer('/en/w/5?tab=history', {
			host: 'https://gege-toli.example.workers.dev'
		});
		expect(response.status).toBe(308);
		expect(response.headers.get('location')).toBe('https://toli.gege.mn/en/w/5?tab=history');
		const head = await answer('/', { host: 'http://toli.gege.mn:8080', method: 'HEAD' });
		expect(head.response.status).toBe(308);
	});

	it('refuses anything else asked of another host', async () => {
		const { response } = await answer('/signin', { host: 'https://evil.example', method: 'POST' });
		expect(response.status).toBe(421);
	});

	it('never runs a deployed site as development, and says what is missing on this machine', async () => {
		const { response } = await answer('/', { host: 'http://localhost:5173' });
		expect(response.status).toBe(500);
		expect(await response.text()).toContain('.dev.vars');
	});

	it('serves the site’s own host, in development too', async () => {
		expect((await answer('/en')).response.status).toBe(200);
		const dev = { host: 'http://localhost:5173', origin: 'http://localhost:5173' };
		expect((await answer('/en', dev)).response.status).toBe(200);
		const other = await answer('/en', { ...dev, host: 'http://127.0.0.1:5173' });
		expect(other.response.headers.get('location')).toBe('http://localhost:5173/en');
	});
});

describe('the security headers', () => {
	it('go on every answer: no sniffing, no framing, a referrer by origin, few powers', async () => {
		for (const path of ['/', '/en/w/5', '/data/head.json']) {
			const { headers } = (await answer(path)).response;
			expect(headers.get('x-content-type-options')).toBe('nosniff');
			expect(headers.get('x-frame-options')).toBe('DENY');
			expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
			expect(headers.get('permissions-policy')).toContain('camera=()');
			expect(headers.get('strict-transport-security')).toBe('max-age=31536000');
		}
		const moved = await answer('/en', { host: 'https://other.example' });
		expect(moved.response.headers.get('x-frame-options')).toBe('DENY');
	});

	it('leave out HSTS in development, which must not stick to localhost', async () => {
		const dev = { host: 'http://localhost:5173', origin: 'http://localhost:5173' };
		const { headers } = (await answer('/en', dev)).response;
		expect(headers.get('strict-transport-security')).toBeNull();
		expect(headers.get('x-frame-options')).toBe('DENY');
	});
});
