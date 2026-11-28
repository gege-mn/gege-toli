import { toScript } from '@gege-mn/mongol-bichig';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ScriptInput from './ScriptInput.svelte';

type Props = NonNullable<Parameters<typeof render<typeof ScriptInput>>[1]>['props'];

// Without the scoping classes and hydration markers, so the tests read like the markup.
const html = (props: Props = {}) =>
	render(ScriptInput, { props })
		.body.replace(/<!--.*?-->/g, '')
		.replace(/ class="svelte-[a-z0-9]+"/g, '')
		.replace(/ svelte-[a-z0-9]+(?=")/g, '');

describe('ScriptInput', () => {
	it('renders an empty romanization field with its helper keys', () => {
		const out = html();
		expect(out).toContain('<legend class="legend">Spelling in bichig</legend>');
		expect(out).toMatch(/<label class="label" for="[^"]+-roman">Romanization<\/label>/);
		expect(out).toContain('aria-label="Insert γ"');
		expect(out).toContain('aria-label="Insert 1: variant selector FVS1"');
		expect(out).toContain('aria-label="Insert a hyphen: suffix connector (MVS)"');
		expect(out).toContain('aria-label="Nothing typed yet."');
		expect(out).not.toContain('type="hidden"');
		// The connector and the selectors wait behind one key, so the row fits a phone.
		expect(out).toMatch(/aria-expanded="false" aria-controls="[^"]+-marks"/);
	});

	it('draws the value vertically with its romanization as the text alternative', () => {
		const value = toScript('aγula');
		const out = html({ value });
		expect(out).toContain('role="img" aria-label="Bichig: aγula"');
		expect(out).toMatch(
			new RegExp(`<span class="bichig[^"]*" lang="mn-Mong" aria-hidden="true">${value}</span>`)
		);
		expect(out).toContain('value="aγula"');
		for (const hex of ['U+1820', 'U+182D', 'U+1824', 'U+182F']) expect(out).toContain(hex);
		expect(out).toContain('No problems found.');
	});

	it('offers the linter’s fix and names invisible characters instead of showing them', () => {
		const value = toScript('nom') + '\u202F' + toScript('un');
		const out = html({ value });
		expect(out).toContain('Fix: U+202F NNBSP → U+180E MVS');
		expect(out).toContain('<strong>Error</strong>');
		const cells = out.slice(out.indexOf('class="cells"'), out.indexOf('</ol>'));
		expect(cells).not.toMatch(/[\u180A-\u180F\u200B-\u200D\u202F]/u);
		expect(cells).toContain('NNBSP');
		expect(out).toContain('has no romanization yet');
	});

	it('takes every visible string from labels', () => {
		const out = html({
			labels: { label: 'Монгол бичгээр', previewEmpty: 'Хоосон', draft: 'Кириллээс' }
		});
		expect(out).toContain('<legend class="legend">Монгол бичгээр</legend>');
		expect(out).toContain('Хоосон');
		expect(out).toContain('Кириллээс');
		expect(out).toContain('Insert γ');
	});

	it('stands its words in columns when they are bichig, and keeps its accessible names', () => {
		const out = html({
			labels: {
				label: `${toScript('mongγul')} ${toScript('bičig')}`,
				romanInput: toScript('γaliγ'),
				twin: { romanInput: 'Галиг' }
			}
		});
		expect(out).toContain('class="script-input up"');
		expect(out).toMatch(/<legend class="legend vh">[^<]+<\/legend>/);
		expect(out).toMatch(/<p class="legend mongol" aria-hidden="true">/);
		expect(out).toMatch(
			/<label class="label mongol" for="[^"]+"><span lang="mn-Mong" aria-hidden="true">\s*[^<\s]+\s*<\/span>\s*<span class="vh" lang="mn-Cyrl">Галиг<\/span>/
		);
		expect(out).toContain('aria-label="Insert γ"');
	});

	it('renders the keyboard mode with its layouts', () => {
		const out = html({ mode: 'keyboard', value: toScript('ger'), layoutId: 'latin' });
		expect(out).toMatch(/<input[^>]+class="script"[^>]+lang="mn-Mong"/);
		expect(out).toContain(`value="${toScript('ger')}"`);
		expect(out).toContain('<option value="standard"');
		expect(out).toContain('<option value="system"');
		expect(out).not.toContain('value="todo"');
		expect(out).not.toContain('aria-label="Insert γ"');
	});

	it('posts the value under a name and prefills the draft', () => {
		const value = toScript('ger');
		const out = html({ value, name: 'bichig', cyrillic: 'гэр' });
		expect(out).toContain(`<input type="hidden" name="bichig" value="${value}"`);
		// The Cyrillic it starts from is on the button; there is no second field for it.
		expect(out).toMatch(/<span class="from" lang="mn-Cyrl">гэр<\/span>/);
		expect(html({ value })).toMatch(/<input[^>]+lang="mn-Cyrl"/);
	});

	it('says to write the Cyrillic first while there is none to draft from', () => {
		const empty = html({ cyrillic: '' });
		expect(empty).toMatch(
			/<button type="button" class="act draw" disabled="" aria-describedby="([^"]+)-draft-waiting"/
		);
		expect(empty).toContain('Write the Cyrillic first.');
		const ready = html({ cyrillic: 'гэр' });
		expect(ready).not.toContain('Write the Cyrillic first.');
		expect(ready).not.toContain('draft-waiting');
	});

	it('leaves the draft out on request', () => {
		expect(html({ draft: false })).not.toContain('Write from Cyrillic');
		expect(html()).toContain('Write from Cyrillic');
	});

	it('names a stray character it cannot romanize', () => {
		const out = html({ value: toScript('ger') + ' ' });
		expect(out).toContain('U+0020 space is not Mongolian script');
		expect(out).toContain('Fix: remove U+0020 space');
	});
});
