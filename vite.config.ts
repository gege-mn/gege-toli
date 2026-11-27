import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';

// The adapter's platform emulation warns that the secrets are missing, which in tests they are.
if (process.env.VITEST) process.env.WRANGLER_LOG ??= 'error';

// The adapter deletes and rewrites the file wrangler.jsonc names as `main`, and ours is the entry
// in worker/ that wraps the adapter's output. So the adapter reads a copy of wrangler.jsonc whose
// `main` is its own output, kept beside the original so every relative path means the same.
const MAIN = /"main"\s*:\s*"[^"]*"/;
const wrangler = readFileSync(join(import.meta.dirname, 'wrangler.jsonc'), 'utf8');
if (!MAIN.test(wrangler)) throw new Error('wrangler.jsonc names no main');
const adapterConfig = join(import.meta.dirname, '.wrangler.sveltekit.jsonc');
const copy = wrangler.replace(MAIN, '"main": ".svelte-kit/cloudflare/_worker.js"');
let current = '';
try {
	current = readFileSync(adapterConfig, 'utf8');
} catch {
	// not written yet
}
if (current !== copy) writeFileSync(adapterConfig, copy);

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ config: adapterConfig })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'worker/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
