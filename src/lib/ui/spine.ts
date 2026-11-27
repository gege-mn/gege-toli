import { isBichig } from '#lib/shell/locale.ts';

/**
 * For a label alone in the middle of a box (a button, a tab, a badge): moves
 * its column so the face's spine, not the middle of its line, is in the
 * middle of the box (`@gege-mn/vertical-ui`, measured in +layout.svelte).
 * Bichig only. The element must be a box of its own (a flex item, an
 * inline-block): `translate` moves no plain inline.
 */
export const centred = (): string | undefined => (isBichig() ? 'vui-spine-centered' : undefined);
