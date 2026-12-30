import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Word } from '../../words.ts';
import { seed } from '../seed.ts';

const data = join(import.meta.dirname, '../../../../data');

/** Every word file and contributors.jsonl, as the repository has them. */
export function repositoryData() {
	const dir = join(data, 'words');
	return {
		words: new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')] as const)),
		contributors: readFileSync(join(data, 'contributors.jsonl'), 'utf8')
	};
}

/**
 * A small slice of data/: from a few files, their first lines and some of each status, with every
 * entry one of them points to, each file keeping its lines in the repository's order.
 * Contributor 1 alone: more people join on the site, and the nightly sync brings them.
 */
export function fixture(perFile = 25) {
	const all = repositoryData();
	const lines = [...all.words].flatMap(([file, text]) =>
		text
			.trimEnd()
			.split('\n')
			.map((line) => {
				const { id, status, replacedBy, variantOf, within = {} } = JSON.parse(line) as Word;
				const to = [replacedBy, variantOf, ...Object.values(within).flat()];
				return { file, line, id, status, to: to.filter((one) => one !== undefined) };
			})
	);
	const byId = new Map(lines.map((l) => [l.id, l]));
	const chosen = new Set<number>();
	for (const file of ['a.jsonl', 'cha.jsonl', 'na.jsonl', 'qa.jsonl', 'e.jsonl']) {
		const here = lines.filter((l) => l.file === file);
		here.slice(0, perFile).forEach((l) => chosen.add(l.id));
		for (const status of ['checked', 'rejected']) {
			here
				.filter((l) => l.status === status)
				.slice(0, 5)
				.forEach((l) => chosen.add(l.id));
		}
	}
	// A set goes on to what is added to it on the way.
	for (const id of chosen) for (const to of byId.get(id)?.to ?? []) chosen.add(to);
	const words = new Map<string, string>();
	for (const l of lines) {
		if (chosen.has(l.id)) words.set(l.file, (words.get(l.file) ?? '') + l.line + '\n');
	}
	return { words, contributors: all.contributors.split('\n')[0] + '\n' };
}

/** Seeds an empty migrated database with word files and contributors, as `db:seed` does. */
export async function load(db: D1Database, words: Map<string, string>, contributors: string) {
	const result = await seed(words, contributors);
	for (let i = 0; i < result.statements.length; i += 50) {
		await db.batch(result.statements.slice(i, i + 50).map((s) => db.prepare(s)));
	}
	return result;
}

export { checkExport, readExport } from './check.ts';

/** The bucket, and a log of what was made visible in it, in order: puts, completed uploads, deletes. */
export function recorded(bucket: R2Bucket) {
	const log: string[] = [];
	const wrap = <T extends object>(
		target: T,
		hooks: Record<string, (...args: never[]) => unknown>
	) =>
		new Proxy(target, {
			get(t, prop) {
				if (typeof prop === 'string' && prop in hooks) return hooks[prop];
				const value: unknown = Reflect.get(t, prop);
				return typeof value === 'function'
					? (value as (...a: unknown[]) => unknown).bind(t)
					: value;
			}
		});
	const wrapped = wrap(bucket, {
		put: async (key: string, ...rest: never[]) => {
			const out = await (bucket.put as (...a: unknown[]) => Promise<unknown>)(key, ...rest);
			log.push(`put ${key}`);
			return out;
		},
		delete: async (keys: string | string[]) => {
			await bucket.delete(keys);
			log.push(`delete ${[keys].flat().join(' ')}`);
		},
		createMultipartUpload: async (key: string, options?: R2MultipartOptions) => {
			const upload = await bucket.createMultipartUpload(key, options);
			return wrap(upload, {
				complete: async (parts: R2UploadedPart[]) => {
					const out = await upload.complete(parts);
					log.push(`complete ${key}`);
					return out;
				}
			});
		}
	});
	return { bucket: wrapped, log };
}
