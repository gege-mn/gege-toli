import { cleanup } from '../src/lib/server/auth/cleanup.ts';
import { runSnapshot } from '../src/lib/server/export/monthly.ts';
import { runExport } from '../src/lib/server/export/run.ts';

/** Cleanup, then the nightly export, which the sync workflow fetches at 03:30. */
export const EXPORT_CRON = '0 3 * * *';
/**
 * The month's snapshot, in an invocation of its own: it is the one job that comes near a Worker's
 * memory, and so starts with none of the export's left in use. It is taken on the 1st and, should
 * that night fail, on the next night that succeeds; every other night it finds the month done.
 */
export const SNAPSHOT_CRON = '15 3 * * *';

export type Job = 'cleanup' | 'export' | 'snapshot';

/**
 * Runs a cron's jobs. Each job runs even when one before it failed; any failure, and a snapshot
 * that went out without a file, fails the invocation afterwards, so it shows in the cron's log.
 */
export async function scheduled(
	env: Env,
	cron: string,
	scheduledTime: number,
	wasm: WebAssembly.Module,
	log: (line: string) => void = console.log
): Promise<Job[]> {
	const failures: unknown[] = [];
	const ran: Job[] = [];
	const job = async (name: Job, fn: () => Promise<object>) => {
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
	if (cron === EXPORT_CRON) {
		await job('cleanup', () => cleanup(env, new Date(scheduledTime)));
		await job('export', () => runExport(env));
	} else if (cron === SNAPSHOT_CRON) {
		await job('snapshot', async () => {
			const r = await runSnapshot(env, { wasm, now: () => new Date(scheduledTime) });
			if (r.missing.length > 0) {
				failures.push(new Error(`the snapshot went out without ${r.missing.join('; ')}`));
			}
			const { skipped, event, missing } = r;
			return { skipped, month: r.snapshot.month, event, missing };
		});
	} else {
		throw new Error(`no job runs on the cron ${JSON.stringify(cron)}`);
	}
	if (failures.length > 0) throw new AggregateError(failures, 'the cron failed');
	return ran;
}
