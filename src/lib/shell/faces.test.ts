import { readFileSync } from 'node:fs';
import * as fontkit from 'fontkit';
import { describe, expect, it } from 'vitest';
import { EM, setter } from '#lib/server/card/script.ts';
import { lengthOf } from '#lib/ui/length.ts';
import { harfbuzz, scriptFace } from '../../../scripts/card-faces.ts';
import { DEFAULT_FACE, faceCookie, faceOf, FACES, lacking } from './faces.ts';

const css = readFileSync('src/routes/layout.css', 'utf8');
/** Which faces set a word with a loan letter in Zuram whole. */
const loanRule = /:root:is\((.*)\) \.loan \{/.exec(css)?.[1] ?? '';

/** Some of the words of the dictionary, from all over it. */
const words = ['a', 'qa', 'sa']
	.flatMap((letter) => readFileSync(`data/words/${letter}.jsonl`, 'utf8').split('\n'))
	.filter((line, i) => line && i % 11 === 0)
	.map((line) => (JSON.parse(line) as { bichig: string }).bichig.replaceAll('-', '\u1806'));

const open = (file: string) => fontkit.openSync(`static/fonts/${file}`) as fontkit.Font;

describe('the faces the script is set in', () => {
	it('are the site’s own until the reader chooses', () => {
		expect(faceOf(undefined).id).toBe(DEFAULT_FACE);
		expect(faceOf('comic-sans').id).toBe(DEFAULT_FACE);
		expect(faceOf('zuram').id).toBe('zuram');
	});

	it('are remembered for a year, the site’s own by forgetting', () => {
		expect(faceCookie('zuram', true)).toBe(
			'toli-face=zuram; path=/; max-age=31536000; samesite=lax; secure'
		);
		expect(faceCookie(DEFAULT_FACE, false)).toBe('toli-face=; path=/; max-age=0; samesite=lax');
	});

	it('each have their file and their name in the styles', () => {
		for (const { family, file, id } of FACES) {
			expect(css).toContain(`font-family: '${family}';\n\tsrc: url('/fonts/${file}')`);
			if (id !== DEFAULT_FACE) expect(css).toContain(`&[data-face='${id}'] {`);
		}
	});

	it('have every letter there is, but those a text is known to lack in them', () => {
		const letters = Array.from({ length: 0x18ab - 0x1820 }, (_, i) => 0x1820 + i).filter(
			(code) => code < 0x1879 || code > 0x187f
		);
		const without = (...classes: (string | undefined)[]) =>
			letters.filter((code) => classes.includes(lacking(String.fromCodePoint(code))));
		const lacks = {
			bulga: without('rare'),
			urga: without('rare', 'loan'),
			ulaanbaatar: without('rare', 'loan'),
			zuram: []
		};
		for (const { id, file } of FACES) {
			const face = open(file);
			expect(
				letters.filter((code) => !face.hasGlyphForCodePoint(code)),
				id
			).toEqual(lacks[id]);
			expect(css.includes(`[data-face='${id}']`) && loanRule.includes(`'${id}'`), id).toBe(
				lacks[id].length > without('rare').length
			);
		}
	});

	it('run as long as the page makes room for', async () => {
		const compiled = await harfbuzz();
		const rare = scriptFace('zuram');
		for (const { id } of FACES) {
			const rule = css.split(`&[data-face='${id}'] {`)[1]?.split('}')[0] ?? '';
			const stretch = Number(/--stretch: ([\d.]+);/.exec(rule)?.[1] ?? 1);
			const set = await setter(compiled, { own: scriptFace(id), rare });
			const over = words
				.map((word) => set(word).length / EM / lengthOf(word) / stretch)
				.sort((a, b) => a - b);
			const at = (share: number) => over[Math.floor((over.length - 1) * share)];
			expect.soft(at(0.5), `${id}, most words`).toBeGreaterThan(0.9);
			expect.soft(at(0.5), `${id}, most words`).toBeLessThan(1.02);
			expect.soft(at(0.95), `${id}, the longest`).toBeLessThan(1.1);
		}
	});
});
