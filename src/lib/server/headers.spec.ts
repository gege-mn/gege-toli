import { describe, expect, it } from 'vitest';
import { securityHeaders, withHeaders } from './headers.ts';

describe('withHeaders', () => {
	it('keeps a header the route set itself', () => {
		const response = new Response('x', { headers: { 'referrer-policy': 'no-referrer' } });
		const out = withHeaders(response, securityHeaders('https://toli.gege.mn'));
		expect(out.headers.get('referrer-policy')).toBe('no-referrer');
		expect(out.headers.get('x-frame-options')).toBe('DENY');
	});

	it('copies a response whose headers cannot be changed', async () => {
		const locked = Response.redirect('https://toli.gege.mn/en', 302);
		const out = withHeaders(locked, { 'x-frame-options': 'DENY' });
		expect(out.status).toBe(302);
		expect(out.headers.get('location')).toBe('https://toli.gege.mn/en');
		expect(out.headers.get('x-frame-options')).toBe('DENY');
		expect(await out.text()).toBe('');
	});
});
