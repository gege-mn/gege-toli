import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { PARAGLIDE } from './scripts/paraglide.js';

// The adapter's platform emulation warns that the secrets are missing, which in tests they are.
if (process.env.VITEST) process.env.WRANGLER_LOG ??= 'error';

export default defineConfig({
	plugins: [
		paraglideVitePlugin(PARAGLIDE),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// Relative, `resolve()` gives `../w/5` on the server, and `localize()`
			// would make that `/en../w/5`.
			paths: { relative: false }
		})
	],
	// The Cloudflare adapter runs the server in an environment whose dependencies
	// Vite pre-bundles; a pre-bundled copy of the kit throws `redirect()` and
	// `error()` as objects the kit's own copy does not recognise, so each is a 500.
	environments: { ssr: { optimizeDeps: { exclude: ['@sveltejs/kit'] } } },
	test: {
		expect: { requireAssertions: true },
		// Several tests walk the whole dictionary; under a busy machine 5 s is not enough.
		testTimeout: 30_000,
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
