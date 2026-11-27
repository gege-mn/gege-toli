import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The colour tokens as layout.css defines them, day and night, so that a change
// to a token that breaks a pair the site relies on fails here.
const css = readFileSync(join(import.meta.dirname, '../../routes/layout.css'), 'utf8');

const tokens = (block: string) =>
	Object.fromEntries(
		[...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6}(?:[0-9a-f]{2})?);/gi)].map((m) => [
			m[1],
			m[2]
		])
	);

const block = (from: string) => {
	const start = css.indexOf(from);
	if (start < 0) throw new Error(`layout.css has no ${from}`);
	return css.slice(start, css.indexOf('}', start));
};

const DAY = tokens(block('@theme static {'));
const NIGHT = { ...DAY, ...tokens(block('@media (prefers-color-scheme: dark) {')) };

type RGB = [number, number, number];

const parse = (hex: string): [RGB, number] => {
	const h = hex.slice(1);
	const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
	return [rgb, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1];
};

/** `top` at `share` over `under`, as `color-mix(in srgb, …)` or an alpha colour paints it. */
const mix = (top: RGB, share: number, under: RGB): RGB =>
	top.map((c, i) => c * share + under[i] * (1 - share)) as RGB;

/** A token as painted on a solid colour beneath it. */
const paint = (hex: string, under: RGB): RGB => {
	const [rgb, alpha] = parse(hex);
	return mix(rgb, alpha, under);
};

const luminance = (rgb: RGB) => {
	const [r, g, b] = rgb.map((c) => {
		const v = c / 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a: RGB, b: RGB) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
};

const TEXT = ['ink', 'dim', 'acc', 'info', 'ok', 'warn', 'danger'];

for (const [name, t] of [
	['day', DAY],
	['night', NIGHT]
] as const) {
	describe(`contrast by ${name}`, () => {
		const solid = (token: string) => parse(t[token])[0];
		const paper = solid('paper');
		const sheet = solid('sheet');
		const surfaces: Record<string, RGB> = {
			paper,
			sheet,
			'wash on paper': paint(t.wash, paper),
			'wash on sheet': paint(t.wash, sheet)
		};

		it('has every token it is checked against', () => {
			for (const token of [...TEXT, 'paper', 'sheet', 'wash', 'edge', 'hairline']) {
				expect(t[token], token).toMatch(/^#/);
			}
		});

		for (const text of TEXT) {
			it(`sets ${text} text at 4.5:1 or better on every surface and on its own soft badge`, () => {
				const ink = solid(text);
				for (const [surface, under] of Object.entries(surfaces)) {
					expect(ratio(ink, under), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
				}
				// Badge.svelte: the tone at 11% over the surface, the tone as the text.
				for (const [surface, under] of Object.entries({ paper, sheet })) {
					const badge = mix(ink, 0.11, under);
					expect(ratio(ink, badge), `${text} badge on ${surface}`).toBeGreaterThanOrEqual(4.5);
				}
			});
		}

		it('sets text on a fill at 4.5:1 or better', () => {
			expect(ratio(solid('on-acc'), solid('acc-fill'))).toBeGreaterThanOrEqual(4.5);
			expect(ratio(solid('on-bar'), solid('bar'))).toBeGreaterThanOrEqual(4.5);
			// A danger button, pressed: paper on danger.
			expect(ratio(paper, solid('danger'))).toBeGreaterThanOrEqual(4.5);
		});

		it("draws a field's edge and the focus ring at 3:1 or better", () => {
			for (const under of [paper, sheet]) {
				expect(ratio(paint(t.edge, under), under)).toBeGreaterThanOrEqual(3);
				expect(ratio(solid('acc'), under)).toBeGreaterThanOrEqual(3);
			}
		});
	});
}
