import wasm from 'sql.js/dist/sql-wasm-browser.wasm';
import { nightly } from './scheduled.ts';
import sveltekit from './sveltekit.js';

export default {
	fetch: sveltekit.fetch,
	async scheduled(controller, env) {
		await nightly(env, controller.scheduledTime, wasm);
	}
} satisfies ExportedHandler<Env>;
