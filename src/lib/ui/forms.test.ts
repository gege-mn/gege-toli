import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { renderIn } from '#lib/testing/render.ts';
import { formatDate, formatNumber } from './format.ts';
import RadioGroup from './RadioGroup.svelte';
import ScriptInput from './ScriptInput.svelte';
import Turnstile from './Turnstile.svelte';

const options = [
	{ value: 'named', label: m.account_displayNamed, hint: m.account_displayNamedHint },
	{ value: 'numbered', label: m.account_displayNumbered }
] as const;

describe('RadioGroup', () => {
	it('is a fieldset of plain radios that post with the form, the chosen one checked', () => {
		const { body } = renderIn('en', RadioGroup, {
			label: m.account_display,
			name: 'display',
			options,
			value: 'numbered',
			id: 'd'
		});
		expect(body).toContain('<fieldset');
		expect(body).toContain('<legend');
		expect(body.match(/type="radio" name="display"/g)).toHaveLength(2);
		expect(body).toMatch(/value="numbered"[^>]*checked/);
		expect(body).not.toMatch(/value="named"[^>]*checked/);
		expect(body).toContain('aria-describedby="d-named-hint"');
		expect(body).toContain('id="d-named-hint"');
	});

	it('stands its choices side by side on the bichig site, with Cyrillic twins', () => {
		const { body } = renderIn('mn-Mong', RadioGroup, {
			label: m.account_display,
			name: 'display',
			options
		});
		expect(body).toContain('class="choices upright');
		expect(body).toContain('lang="mn-Cyrl"');
	});
});

describe('Turnstile', () => {
	it('leaves a box for the widget, named for screen readers, and says what is needed without JavaScript', () => {
		for (const locale of ['en', 'mn-MN', 'mn-Mong'] as const) {
			const { body } = renderIn(locale, Turnstile, {
				siteKey: 'k',
				label: m.account_check,
				noScript: m.account_needsScript
			});
			expect(body).toMatch(/role="group" aria-label="[^"]+"/);
			expect(body).toMatch(/<div class="box[^"]*"><\/div>/);
			expect(body).toContain('<noscript>');
			expect(body.includes('upright')).toBe(locale === 'mn-Mong');
		}
	});
});

describe('ScriptInput without JavaScript', () => {
	it('posts its romanization under `romanName`, for the server to read', () => {
		const { body } = renderIn('en', ScriptInput, {
			name: 'bichig.given',
			romanName: 'bichig.given.roman',
			value: ''
		});
		expect(body).toContain('name="bichig.given.roman"');
		expect(body).toMatch(/type="hidden" name="bichig.given"/);
	});
});

describe('numbers and dates', () => {
	it('are written for the page’s language', () => {
		expect(formatNumber(1234, 'en')).toBe('1,234');
		expect(formatNumber(12, 'mn-MN')).toBe('12');
		expect(formatNumber(1290, 'mn-Mong')).toBe('᠑\u00A0᠒᠙᠐');
		const at = '2026-11-28T23:30:00.000Z';
		expect(formatDate(at, 'en')).toBe('28 November 2026');
		expect(formatDate(at, 'mn-MN')).toBe('2026.11.28');
		expect(formatDate(at, 'mn-Mong')).toBe('᠒᠐᠒᠖\u00B7᠑᠑\u00B7᠒᠘');
		expect(formatDate('not a date', 'en')).toBe('not a date');
	});
});
