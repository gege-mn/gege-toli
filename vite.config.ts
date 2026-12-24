import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { PARAGLIDE } from './scripts/paraglide.js';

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
		paraglideVitePlugin(PARAGLIDE),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ config: adapterConfig }),
			// SvelteKit adds a nonce for the scripts it writes into each page. Turnstile's script and
			// frame are allowed on every page, not only /signin: a page reached by client-side
			// navigation keeps the policy of the page the visit started on. Styles may be inline,
			// since Svelte writes `style` attributes. The other headers are in src/lib/server/headers.ts.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self', 'https://challenges.cloudflare.com'],
					'frame-src': ['https://challenges.cloudflare.com'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			},
			// Relative, `resolve()` gives `../w/5` on the server, and `localize()`
			// would make that `/en../w/5`.
			paths: { relative: false }
		})
	],
	// The share cards' WebAssembly is left for wrangler to bundle, which makes it a
	// module the Worker can load (src/lib/server/card/worker.ts).
	build: { rolldownOptions: { external: [/^@resvg\/resvg-wasm(\/|$)/, /^harfbuzzjs\//] } },
	// The Cloudflare adapter runs the server in an environment whose dependencies
	// Vite pre-bundles; a pre-bundled copy of the kit throws `redirect()` and
	// `error()` as objects the kit's own copy does not recognise, so each is a 500.
	// The rest are found only when a page first imports them, and the reload
	// that follows answers that first request with a 500; bundle them up front.
	environments: {
		ssr: {
			optimizeDeps: {
				exclude: ['@sveltejs/kit'],
				include: [
					'@gege-mn/gege-linter',
					'@gege-mn/mongol-bichig',
					'@gege-mn/ray',
					'@gege-mn/typepad',
					'@gege-mn/typepad/dom',
					'@gege-mn/vertical-ui',
					'@gege-mn/vertical-ui/debug',
					'@simplewebauthn/browser',
					'@simplewebauthn/server'
				]
			}
		}
	},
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
					include: ['src/**/*.{test,spec}.{js,ts}', 'worker/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
