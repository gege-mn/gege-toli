import { describe, expect, it } from 'vitest';

// SvelteKit refuses every post to a page whose actions mix `default` with named ones
// (action_default_with_named), as a 500, before any action runs. Tests that call an action
// directly never meet that check, so it is checked here for every page.
const pages = import.meta.glob<{ actions?: Record<string, unknown> }>('./**/+page.server.ts', {
	eager: true
});

describe('form actions', () => {
	it('finds the pages', () => {
		expect(Object.keys(pages).length).toBeGreaterThan(10);
	});

	for (const [path, mod] of Object.entries(pages)) {
		if (!mod.actions) continue;
		it(`${path}: a default action stands alone`, () => {
			const names = Object.keys(mod.actions!);
			expect(!names.includes('default') || names.length === 1, names.join(', ')).toBe(true);
		});
	}
});
