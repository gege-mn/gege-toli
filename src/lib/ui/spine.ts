import { SPINE_PROBE, spineOffsetEm } from '@gege-mn/vertical-ui';
import { faceCookie, faceInUse, faceOf, type FaceId } from '#lib/shell/faces.ts';
import { isBichig } from '#lib/shell/locale.ts';

/**
 * For a label alone in the middle of a box (a button, a tab, a badge): moves
 * its column so the face's spine, not the middle of its line, is in the
 * middle of the box (`@gege-mn/vertical-ui`, measured in +layout.svelte).
 * Bichig only. The element must be a box of its own (a flex item, an
 * inline-block): `translate` moves no plain inline.
 */
export const centred = (): string | undefined => (isBichig() ? 'vui-spine-centered' : undefined);

/**
 * Measures where the face's spine sits in a column and writes it to
 * `--vui-spine`. vertical-ui's own `applySpine` first loads a font from a
 * `data:` address, to find out whether the face has a nirugu at all; the
 * site's policy refuses that font, and the face is the site's own.
 */
export async function measureSpine(): Promise<void> {
	const size = 100;
	const font = `${size}px "${faceInUse().family}"`;
	await document.fonts.load(font, SPINE_PROBE);
	if (!document.fonts.check(font, SPINE_PROBE)) return;
	const canvas = document.createElement('canvas').getContext('2d');
	if (!canvas) return;
	canvas.font = font;
	const t = canvas.measureText(SPINE_PROBE);
	if (t.width === 0) return;
	const offset = spineOffsetEm(
		{
			fontAscent: t.fontBoundingBoxAscent,
			fontDescent: t.fontBoundingBoxDescent,
			spineAscent: t.actualBoundingBoxAscent,
			spineDescent: t.actualBoundingBoxDescent
		},
		size
	);
	document.documentElement.style.setProperty('--vui-spine', `${offset.toFixed(4)}em`);
}

let wanted: FaceId | undefined;

/** Sets the page in a face, once its file is there so that no word goes missing, and remembers it. */
export async function chooseFace(id: FaceId): Promise<void> {
	wanted = id;
	document.cookie = faceCookie(id, location.protocol === 'https:');
	await document.fonts.load(`16px "${faceOf(id).family}"`, SPINE_PROBE).catch(() => undefined);
	if (wanted !== id) return;
	document.documentElement.dataset.face = id;
	await measureSpine();
}
