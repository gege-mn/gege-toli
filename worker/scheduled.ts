import { cleanup } from '../src/lib/server/auth/cleanup.ts';
import { runSnapshot } from '../src/lib/server/export/monthly.ts';
import { runExport } from '../src/lib/server/export/run.ts';

export type Job = 'cleanup' | 'export' | 'snapshot';

/**
 * The 03:00 UTC cron: clean up, then the nightly export, then the month's snapshot, which is
 * taken on the 1st and, should that night fail, on the next night that succeeds; on every other
 * night it finds the month done and stops. Each job runs even when one before it failed; any
 * failure fails the invocation afterwards.
 */
export async function nightly(
	env: Env,
	scheduledTime: number,
	wasm: WebAssembly.Module,
	log: (line: string) => void = console.log
): Promise<Job[]> {
	const at = new Date(scheduledTime);
	const failures: unknown[] = [];
	const ran: Job[] = [];
	const job = async (name: Job, fn: () => Promise<object | void>) => {
		const started = Date.now();
		try {
			const result = await fn();
			ran.push(name);
			log(JSON.stringify({ job: name, ms: Date.now() - started, ...result }));
		} catch (e) {
			failures.push(e);
			log(JSON.stringify({ job: name, ms: Date.now() - started, error: String(e) }));
		}
	};
	await job('cleanup', () => cleanup(env));
	await job('export', () => runExport(env));
	await job('snapshot', async () => {
		const r = await runSnapshot(env, { wasm, now: () => at });
		return { skipped: r.skipped, month: r.snapshot.month, event: r.event };
	});
	if (failures.length > 0) throw new AggregateError(failures, 'the nightly cron failed');
	return ran;
}
