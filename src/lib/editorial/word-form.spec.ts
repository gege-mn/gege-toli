import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import type { Locale } from '#lib/paraglide/runtime.js';
import { renderIn } from '#lib/testing/render.ts';
import { toScript } from '../bichig/roman.ts';
import type { Proposal } from './diff.ts';
import type { FieldErrors } from './errors.ts';
import { emptyForm, formOf } from './form.ts';
import WordForm from './WordForm.svelte';

const entry = (roman: string, cyrillic: string[], more: Partial<Proposal> = {}): Proposal => ({
	lang: 'mn',
	bichig: toScript(roman),
	roman,
	cyrillic,
	kind: more.names ? 'name' : 'word',
	...more
});

const html = (base: Proposal | null, errors: FieldErrors = {}, locale: Locale = 'en') =>
	renderIn(locale, WordForm, {
		base,
		start: base ? formOf(base) : emptyForm(),
		errors,
		draft: !base,
		submit: m.ed_send
	}).body;

const unchanged = m.ed_previewEmpty({}, { locale: 'en' });
const scripted = (out: string) => out.replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/g, '');
const hidden = (out: string) =>
	[...scripted(out).matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)].map(
		([, name, value]) => [name, value]
	);

describe('WordForm', () => {
	it('asks of a word what a word has, and of what it is the name only without scripts', () => {
		const out = html(null);
		for (const name of ['cyrillic', 'kind', 'pos', 'unstableN', 'short', 'en', 'evidence']) {
			expect(scripted(out)).toContain(`name="${name}"`);
		}
		expect(scripted(out)).not.toContain('name="names"');
		expect(out).toMatch(/<noscript>.*<select [^>]*name="names"/s);
	});

	it('asks of a place what it is, its abbreviations and its English name', () => {
		const more = { short: ['МУ'], en: 'Mongolia', names: ['country' as const], code: 'MN' };
		const out = html(entry('mongγul ulus', ['Монгол Улс'], more));
		expect(out).toMatch(/<option value="country" selected/);
		expect(out).toMatch(/<input [^>]*name="short"[^>]*value="МУ"/);
		expect(out).toMatch(/<input [^>]*name="en"[^>]*value="Mongolia"/);
		expect(out).not.toMatch(/<select [^>]*name="(kind|pos)"/);
		expect(hidden(out)).toEqual([['kind', 'name']]);
		expect(out).toContain(unchanged);
	});

	it('asks neither of a person, and posts what the entry has', () => {
		const out = html(entry('čečeg', ['Цэцэг'], { names: ['person'], en: 'Tsetseg' }));
		expect(hidden(out)).toContainEqual(['en', 'Tsetseg']);
		expect(scripted(out)).not.toMatch(/<input [^>]*type="text"[^>]*name="(short|en)"/);
		expect(scripted(out).match(/name="(short|en)"/g)).toHaveLength(1);
		expect(out).toContain(unchanged);
	});

	it('puts each refusal at its field, and opens what holds it', () => {
		const base = entry('aγula', ['уул']);
		const out = html(base, { cyrillic: 'proper', short: 'short', evidence: 'required' });
		expect(scripted(out).match(/aria-invalid="true"/g)).toHaveLength(3);
		expect(out).toContain('Write each name once');
		expect(out).toMatch(/<details class="fold[^>]*open[\s\S]*Write each abbreviation once/);
		expect(html(base)).not.toMatch(/<details class="fold[^>]*open/);
	});

	it('asks an editor who changes an entry at once why, in place of where it was seen', () => {
		const base = entry('aγula', ['уул']);
		const direct = { version: 4, reason: 'As the old books have it', confirm: true, locked: false };
		const form = (locked: boolean, locale: Locale = 'en') =>
			renderIn(locale, WordForm, {
				base,
				start: formOf(base),
				direct: { ...direct, locked },
				submit: m.admin_save
			}).body;
		const out = form(false);
		expect(hidden(out)).toContainEqual(['version', '4']);
		expect(out).toMatch(/<textarea [^>]*name="reason"[^>]*>As the old books have it</);
		const box = /<input [^>]*name="confirm"[^>]*>/.exec(out)?.[0];
		expect(box).toContain('type="checkbox"');
		expect(box).toContain('checked');
		expect(out).not.toMatch(/name="(evidence|comment)"/);
		expect(out).toContain(unchanged);
		// Without a passkey checked lately the change can be read, and not sent.
		const send = /<button[^>]*type="submit"[^>]*>/;
		expect(send.exec(out)?.[0]).not.toContain('disabled');
		expect(send.exec(form(true))?.[0]).toContain('disabled');
		expect(form(false, 'mn-Mong')).toMatch(/name="reason"/);
	});

	it('says of a word that was a name why it cannot stop being one', () => {
		expect(html(entry('aγula', ['уул']), { names: 'held' })).toMatch(
			/role="alert"[\s\S]*Another entry points to this one/
		);
	});
});
