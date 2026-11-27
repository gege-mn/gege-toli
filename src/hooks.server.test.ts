import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import { handle } from './hooks.server.ts';

const PAGE = '<html lang="%toli.lang%" dir="%toli.dir%" data-mode="%toli.mode%"></html>';

function event(
	path: string,
	{ cookie, dest = 'document', method = 'GET' } = {} as {
		cookie?: string;
		dest?: string;
		method?: string;
	}
) {
	const url = new URL('https://toli.gege.mn' + path);
	const headers = new Headers({ 'sec-fetch-dest': dest });
	if (cookie) headers.set('cookie', cookie);
	return {
		url,
		request: new Request(url, { method, headers }),
		cookies: {
			get: (name: string) => (name === 'toli-locale' ? cookie?.split('=')[1] : undefined)
		},
		locals: {},
		route: { id: '/' }
	} as unknown as RequestEvent;
}

async function answer(path: string, options?: Parameters<typeof event>[1]) {
	const e = event(path, options);
	let html = '';
	const response = await handle({
		event: e,
		resolve: async (_event, opts) => {
			html = (await opts?.transformPageChunk?.({ html: PAGE, done: true })) ?? PAGE;
			return new Response(html, { headers: { 'content-type': 'text/html' } });
		}
	});
	return { response, html, locals: e.locals };
}

describe('the head of every page', () => {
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

	it('says its language in a header too', async () => {
		expect((await answer('/en/about')).response.headers.get('content-language')).toBe('en');
		expect((await answer('/data/head.json')).response.headers.get('content-language')).toBeNull();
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
