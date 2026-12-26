import { defineConfig } from '@playwright/test';

// PLAYWRIGHT_CHROMIUM, when set, is the path of a Chromium to use instead of
// the one `playwright install` downloads.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM || undefined;

/**
 * A port of its own, clear of `pnpm run dev` (5173) and `pnpm run preview` (4173);
 * `E2E_PORT` moves it when two checkouts test at once.
 */
const PORT = Number(process.env.E2E_PORT) || 4183;

export default defineConfig({
	// The built site on the local Worker, reading the local database
	// (`pnpm run db:reset` fills it).
	webServer: {
		command: `pnpm run build && pnpm wrangler dev --port ${PORT} --infer-origin-from-routes=false --var ORIGIN:http://localhost:${PORT}`,
		port: PORT,
		timeout: 300_000,
		// Never another checkout's server: it would serve another build.
		reuseExistingServer: false
	},
	testDir: 'src',
	testMatch: '**/*.e2e.{ts,js}',
	workers: 2,
	use: {
		baseURL: `http://localhost:${PORT}`,
		launchOptions: { executablePath },
		// A browser that prefers bichig is offered no other language, so the
		// offer (`LanguageOffer.svelte`) stays out of the measured pages.
		locale: 'mn-Mong'
	}
});
