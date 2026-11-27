import wasm from 'sql.js/dist/sql-wasm-browser.wasm';
import { scheduled } from './scheduled.ts';
import sveltekit from './sveltekit.js';

// The bindings reach SvelteKit's fetch through `cloudflare:workers`; the cron gets them here.
export default {
	fetch: sveltekit.fetch,
	async scheduled(controller, env) {
		await scheduled(env, controller.cron, controller.scheduledTime, wasm);
	}
} satisfies ExportedHandler<Env>;
