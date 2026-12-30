import { createHash } from 'node:crypto';
import { hasRawInvisible } from '../words.ts';
import {
	definitionDataProblems,
	isDefinitionEvent,
	isOfDefinition,
	type DefinitionEvent
} from './changes.ts';
import {
	EVENT_FIELDS,
	EVENT_TYPES,
	EVENTS_PER_FILE,
	eventFile,
	formatEvent,
	hashFields,
	type LogEvent
} from './event.ts';
import { GENESIS, hashInput } from './hash.ts';

export interface EventRefs {
	contributors: ReadonlySet<number>;
	/** Entry numbers in data/words; when given, every event's `word` must be one of them. */
	words?: ReadonlySet<number>;
}

export interface EventCheck {
	problems: string[];
	count: number;
	/** The last event, or null when there are none. */
	last: { id: number; hash: string; at: string } | null;
	/** The versions of definitions the log says were made, to hold `definitions/changes.jsonl` to. */
	definitions: DefinitionEvent[];
}

const AT = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{3}Z$/;
const HEX = /^[0-9a-f]{64}$/;
const REQUIRED = ['id', 'at', 'actor', 'type', 'data', 'prev', 'hash'];

const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1;
const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

function lineProblems(e: Record<string, unknown>, refs: EventRefs): string[] {
	const out: string[] = [];
	for (const key of Object.keys(e)) {
		if (!(EVENT_FIELDS as readonly string[]).includes(key)) out.push(`unknown field ${key}`);
	}
	for (const key of REQUIRED) if (!(key in e)) out.push(`missing ${key}`);
	if (out.length > 0) return out;

	if (!isCount(e.id)) out.push('id is not a positive whole number');
	if (typeof e.at !== 'string' || !AT.test(e.at)) out.push('at is not YYYY-MM-DDTHH:MM:SS.mmmZ');
	if (!(EVENT_TYPES as readonly unknown[]).includes(e.type))
		out.push(`unknown type ${String(e.type)}`);
	if (!isCount(e.actor)) out.push('actor is not a contributor number');
	else if (!refs.contributors.has(e.actor))
		out.push(`actor ${e.actor} is not in contributors.jsonl`);
	for (const key of ['word', 'suggestion', 'subject'] as const) {
		if (e[key] !== undefined && !isCount(e[key])) out.push(`${key} is not a positive whole number`);
	}
	if (isCount(e.subject) && !refs.contributors.has(e.subject)) {
		out.push(`subject ${e.subject} is not in contributors.jsonl`);
	}
	if (isCount(e.word) && refs.words && !refs.words.has(e.word)) {
		out.push(`word ${e.word} is not in data/words`);
	}
	if (!isObject(e.data)) out.push('data is not an object');
	if (e.reason !== undefined && typeof e.reason !== 'string') out.push('reason is not a string');
	if (typeof e.prev !== 'string' || !HEX.test(e.prev)) out.push('prev is not 64 hex digits');
	if (typeof e.hash !== 'string' || !HEX.test(e.hash)) out.push('hash is not 64 hex digits');

	if (typeof e.type === 'string' && e.type.startsWith('word.') && out.length === 0) {
		if (e.word === undefined) out.push(`${e.type} without word`);
		const doc = isObject(e.data) ? e.data.doc : undefined;
		if (!isObject(doc) || doc.id !== e.word)
			out.push(`${e.type} whose data.doc is not word ${String(e.word)}`);
	}
	if (isObject(e.data) && isOfDefinition(e.type, e.data)) {
		if (e.word === undefined) out.push(`${String(e.type)} without word`);
		out.push(...definitionDataProblems(String(e.type), e.data));
	}
	if (e.type === 'role.change' && e.subject === undefined) out.push('role.change without subject');
	return out;
}

/** Problems in data/events: file name → contents. The files together are one hash chain. */
export function checkEventFiles(files: ReadonlyMap<string, string>, refs: EventRefs): EventCheck {
	const problems: string[] = [];
	const definitions: DefinitionEvent[] = [];
	let last: EventCheck['last'] = null;
	let count = 0;
	let prev = { id: 0, hash: GENESIS };

	for (const [file, text] of [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
		const at = (n: number, msg: string) => problems.push(`events/${file}:${n}: ${msg}`);
		if (eventFile(parseInt(file, 10)) !== file)
			problems.push(`events/${file}: not named for the first of ${EVENTS_PER_FILE} events`);
		if (text.includes('\r')) problems.push(`events/${file}: CR line endings`);
		if (!text.endsWith('\n') || text.endsWith('\n\n')) {
			problems.push(`events/${file}: must end in one newline`);
		}
		if (hasRawInvisible(text))
			problems.push(`events/${file}: raw invisible character; write \\uXXXX`);

		text
			.replace(/\n$/, '')
			.split('\n')
			.forEach((line, i) => {
				const n = i + 1;
				let value: unknown;
				try {
					value = JSON.parse(line);
				} catch {
					return at(n, 'not JSON');
				}
				if (!isObject(value)) return at(n, 'not an object');
				const found = lineProblems(value, refs);
				found.forEach((p) => at(n, p));
				const e = value as unknown as LogEvent;
				// A line with other faults still links the chain, so one bad line is one report.
				if (!isCount(e.id) || typeof e.hash !== 'string' || !HEX.test(e.hash)) return;
				count++;
				if (found.length === 0) {
					const order = EVENT_FIELDS.filter((k) => k in e);
					if (Object.keys(e).join() !== order.join()) {
						at(n, `fields out of order: ${order.join(', ')}`);
					} else if (line !== formatEvent(e)) at(n, 'not in canonical form');
					if (eventFile(e.id) !== file) at(n, `belongs in events/${eventFile(e.id)}`);
					const hash = createHash('sha256')
						.update(hashInput(hashFields(e)))
						.digest('hex');
					if (hash !== e.hash) at(n, `hash of event ${e.id} is wrong`);
					if (isDefinitionEvent(e.type)) {
						const made = e.data as Pick<DefinitionEvent, 'n' | 'version' | 'sha256'>;
						definitions.push({ ...made, id: e.id, type: e.type });
					}
				}
				if (e.id <= prev.id) at(n, `id ${e.id} does not follow ${prev.id}`);
				if (e.prev !== prev.hash) {
					at(
						n,
						prev.id === 0
							? 'the first event must have prev 0…0'
							: `prev is not the hash of event ${prev.id}`
					);
				}
				prev = { id: e.id, hash: e.hash };
				last = { id: e.id, hash: e.hash, at: e.at };
			});
	}
	return { problems, count, last, definitions };
}
