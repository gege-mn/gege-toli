import { expect, it } from 'vitest';
import { cut } from './cut.ts';

it('leaves a short text alone, and breaks a word only when it must', () => {
	expect(cut('уул ус', 6)).toBe('уул ус');
	expect(cut('уул ус', 5)).toBe('уул…');
	expect(cut('халдваргүйжүүлэгч', 8)).toBe('халдварг…');
});
