import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import type { Locale } from '#lib/paraglide/runtime.js';
import { renderIn } from '#lib/testing/render.ts';
import { toScript } from '../bichig/roman.ts';
import ScriptInput from './ScriptInput.svelte';

// Without the scoping classes, so the tests read like the markup.
const html = (props: ComponentProps<typeof ScriptInput> = {}, locale: Locale = 'en') =>
	renderIn(locale, ScriptInput, props)
		.body.replace(/ class="svelte-[a-z0-9]+"/g, '')
		.replace(/ svelte-[a-z0-9]+(?=")/g, '');

const wordOf = (out: string) => /<textarea[^>]*>([^<]*)<\/textarea>/.exec(out)?.[1];
const statusOf = (out: string) => /class="status (\w+)"/.exec(out)?.[1];
const ger = toScript('ger');

describe('ScriptInput', () => {
	it('starts empty, in romanization, with the letters a Latin keyboard lacks', () => {
		const out = html();
		expect(out).toContain('<legend>Spelling in bichig</legend>');
		expect(out).toMatch(/<input [^>]*aria-label="Romanization"/);
		expect(out).toContain('aria-label="Insert γ"');
		expect(wordOf(out)).toBe('');
		expect(statusOf(out)).toBe('none');
		expect(out).not.toContain('type="hidden"');
	});

	it('does not post which way it is written in', () => {
		const radios = html().match(/<input type="radio"[^>]*>/g) ?? [];
		expect(radios).toHaveLength(2);
		for (const radio of radios) expect(radio).toMatch(/form="[^"]+-none"/);
	});

	it('shows the word in its column and its romanization in the field', () => {
		const out = html({ value: toScript('aγula') });
		expect(wordOf(out)).toBe(toScript('aγula'));
		expect(out).toContain('value="aγula"');
		expect(statusOf(out)).toBe('ok');
		for (const hex of ['U+1820', 'U+182D', 'U+1824', 'U+182F']) expect(out).toContain(hex);
	});

	it('keeps the romanization it is given for a word that has several', () => {
		expect(html({ value: toScript('bolqu'), roman: 'bolqu' })).toContain('value="bolqu"');
		expect(html({ value: toScript('bolqu'), roman: 'bolγu' })).toContain('value="bolγu"');
	});

	it('says where a romanization stops being one', () => {
		const out = html({ roman: 'q!!' });
		expect(out).toMatch(/<input [^>]*value="q!!"[^>]*aria-invalid="true"/);
		expect(statusOf(out)).toBe('bad');
	});

	it('offers the linter’s fix and names invisible characters instead of showing them', () => {
		const out = html({ value: toScript('nom') + '\u202F' + toScript('un') });
		expect(statusOf(out)).toBe('bad');
		expect(out).toContain('U+202F NNBSP → U+180E MVS');
		const under = out.slice(out.indexOf('<details'));
		expect(under).toContain('NNBSP');
		expect(under.replace(/<span class="[^"]*mongol[^"]*"[^>]*>[^<]*<\/span>/g, '')).not.toMatch(
			/[\u180A-\u180F\u200B-\u200D\u202F]/u
		);
	});

	it('takes the space of a phrase, and finds one after its end', () => {
		const phrase = toScript('mongγul bičig');
		expect(statusOf(html({ value: phrase }))).toBe('ok');
		const out = html({ value: phrase + ' ' });
		expect(statusOf(out)).toBe('bad');
		expect(out).toContain('remove U+0020 space');
	});

	it('says why it was refused, unless it sees for itself what is wrong', () => {
		expect(html({ value: ger, error: 'It is there already.' })).toContain('It is there already.');
		expect(html({ value: '', error: 'Fill this in.' })).toContain('Fill this in.');
		const wrong = html({ value: ger + ' ', error: 'Confirm it first.' });
		expect(statusOf(wrong)).toBe('bad');
		expect(wrong).not.toContain('Confirm it first.');
	});

	it('takes every visible string from labels', () => {
		const out = html({ labels: { label: 'Монгол бичгээр', draft: 'Кириллээс' } });
		expect(out).toContain('<legend>Монгол бичгээр</legend>');
		expect(out).toContain('Кириллээс');
		expect(out).toContain('Insert γ');
	});

	it('stands its words in columns on the bichig site, and is read out in Cyrillic', () => {
		const out = html(
			{ labels: { romanInput: toScript('γaliγ'), twin: { romanInput: 'Галиг' } } },
			'mn-Mong'
		);
		expect(out).toContain('class="script-input field v"');
		expect(out).toMatch(/<input [^>]*aria-label="Галиг"/);
	});

	it('draws the keyboard, with its layouts under Details', () => {
		const out = html({ mode: 'keyboard', value: ger, layoutId: 'latin' });
		expect(out).toContain('<option value="standard"');
		expect(out).toContain('<option value="system"');
		expect(out).not.toContain('value="todo"');
		expect(out).not.toContain('aria-label="Insert γ"');
		expect(out).toContain('aria-label="Erase the letter before"');
	});

	it('posts the word under a name, and drafts from the page’s Cyrillic', () => {
		const out = html({ value: ger, name: 'bichig', cyrillic: 'гэр' });
		expect(out).toContain(`<input type="hidden" name="bichig" value="${ger}"`);
		// The Cyrillic it starts from is on the button; there is no second field for it.
		expect(out).toMatch(/<span class="from" lang="mn-Cyrl">гэр<\/span>/);
		expect(out).not.toMatch(/<input[^>]+lang="mn-Cyrl"/);
		expect(html({ value: ger })).toMatch(/<input[^>]+lang="mn-Cyrl"/);
	});

	it('posts the romanization alone until scripts run, where it has a name for it', () => {
		const out = html({ value: ger, name: 'bichig', romanName: 'roman' });
		expect(out).toMatch(/<input [^>]*name="roman"[^>]*value="ger"/);
		expect(out).not.toContain('type="hidden"');
	});

	it('says to write the Cyrillic first while there is none to draft from', () => {
		const empty = html({ cyrillic: '' });
		expect(empty).toMatch(/class="act draw" disabled="" aria-describedby="[^"]+-waiting"/);
		expect(empty).toContain('Write the Cyrillic first.');
		expect(html({ cyrillic: 'гэр' })).not.toContain('Write the Cyrillic first.');
	});

	it('leaves the draft out on request', () => {
		expect(html({ draft: false })).not.toContain('Write from Cyrillic');
		expect(html()).toContain('Write from Cyrillic');
	});
});
