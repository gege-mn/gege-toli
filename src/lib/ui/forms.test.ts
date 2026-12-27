import { describe, expect, it } from 'vitest';
import { REASONS } from '#lib/content/reasons.ts';
import { m } from '#lib/paraglide/messages.js';
import { renderIn } from '#lib/testing/render.ts';
import { formatDate, formatNumber, termLabel } from './format.ts';
import RadioGroup from './RadioGroup.svelte';
import Segments from './Segments.svelte';
import Select from './Select.svelte';
import Turnstile from './Turnstile.svelte';
import { spoken } from './words.ts';

const options = [
	{ value: 'named', label: m.account_displayNamed, hint: m.account_displaySwitch },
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

describe('Segments', () => {
	const ways = [
		{ value: 'word', label: m.ed_aWord },
		{ value: 'name', label: m.ed_aName }
	] as const;

	it('is radios with the chosen one marked, which post only under a name', () => {
		const { body } = renderIn('en', Segments, { options: ways, value: 'name', name: 'what' });
		expect(body.match(/type="radio" name="what"/g)).toHaveLength(2);
		expect(body).toMatch(/value="name"[^>]*checked/);
		expect(body).not.toContain('form=');
		const own = renderIn('en', Segments, { options: ways, value: 'word' }).body;
		expect(own.match(/form="[^"]+-none"/g)).toHaveLength(2);
	});

	it('is named where nothing else says what is chosen', () => {
		const { body } = renderIn('mn-Mong', Segments, { options: ways, label: m.ed_wordOrName });
		expect(body).toContain('role="radiogroup" aria-label="Үг үү, нэр үү?"');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Үг</span>');
	});
});

describe('Select', () => {
	const options = [
		{ value: 'word', label: m.ed_aWord },
		{ value: 'name', label: m.ed_aName }
	] as const;

	it('is the browser’s own across and radios on the bichig site, posting the same', () => {
		const props = { label: m.ed_fieldKind, name: 'kind', options, value: 'word' as const };
		const across = renderIn('mn-MN', Select, props).body;
		expect(across).toMatch(/<select [^>]*name="kind"/);
		expect(across).toMatch(/<option value="word" selected/);
		const bichig = renderIn('mn-Mong', Select, props).body;
		expect(bichig).not.toContain('<select');
		expect(bichig).toMatch(/name="kind"[^>]*value="word"[^>]*checked/);
	});

	it('keeps many out of the way on the bichig site, the chosen one in the field', () => {
		const many = REASONS.map((r) => ({ value: r.code, label: termLabel(r) }));
		const props = { label: m.ed_reason, name: 'reason', options: many, id: 'r' };
		const { body } = renderIn('mn-Mong', Select, { ...props, value: many[1].value });
		const [button, rest] = body.split('</button>');
		expect(button).toMatch(/<button type="button" id="r"[^>]*popovertarget="r-list"/);
		expect(button).toMatch(/aria-labelledby="r-label r"/);
		expect(button).toContain(`>${spoken(many[1].label)}<`);
		// All of them are there to choose without a script too, and post with the form.
		expect(rest).toMatch(/<div id="r-list"[^>]*popover/);
		expect(rest.match(/type="radio" name="reason"/g)).toHaveLength(many.length);
		// Nothing chosen: the field is empty, and says so by what it is called.
		const none = renderIn('mn-Mong', Select, props).body.split('</button>')[0];
		for (const { label } of many) expect(none).not.toContain(`>${spoken(label)}<`);
	});

	it('chooses nothing by itself', () => {
		const { body } = renderIn('en', Select, { label: m.ed_fieldNames, name: 'names', options });
		expect(body).toMatch(/<option value="" selected[^>]*disabled/);
	});
});

describe('numbers and dates', () => {
	it('are written for the page’s language', () => {
		expect(formatNumber(1234)).toBe('1,234');
		expect(formatNumber(12)).toBe('12');
		expect(formatNumber(1290)).toBe('1,290');
		const at = '2026-11-28T23:30:00.000Z';
		expect(formatDate(at, 'en')).toBe('Nov 29, 2026');
		expect(formatDate(at, 'mn-MN')).toBe('2026.11.29');
		expect(formatDate(at, 'mn-Mong')).toBe('2026.11.29');
		expect(formatDate('not a date', 'en')).toBe('not a date');
	});
});
