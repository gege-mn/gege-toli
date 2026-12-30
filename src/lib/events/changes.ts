// `definitions/changes.jsonl` against the log. The log is under CC BY 4.0 and most of the texts
// are not, so an event has only the hash of what it wrote, and the file has the text.

import { createHash } from 'node:crypto';
import {
	changeProblems,
	formatChange,
	isDefinitionNumber,
	SET_SIZE,
	versionText,
	type DefinitionChange,
	type DefinitionVersion
} from '../definitions.ts';

/** A `definition.*` event, and the version it says it made. */
export interface DefinitionEvent {
	id: number;
	type: string;
	n: number;
	version: number;
	sha256: string;
}

export const isDefinitionEvent = (type: unknown) =>
	typeof type === 'string' && type.startsWith('definition.');

/** Whether an event is about a definition: it changed one, or suggested to. */
export const isOfDefinition = (type: unknown, data: Record<string, unknown>) =>
	isDefinitionEvent(type) || (type === 'suggestion.open' && data.kind === 'definition');

const HEX = /^[0-9a-f]{64}$/;
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1;

/**
 * Problems in the data of an event, where it is about a definition: a `definition.*`, or the
 * `suggestion.open` of one, whose `n` and `version` are absent for a new one. A field it does not
 * know may be text.
 */
export function definitionDataProblems(type: string, data: Record<string, unknown>): string[] {
	const out: string[] = [];
	if (!isOfDefinition(type, data)) return out;
	const suggested = type === 'suggestion.open';
	const known = [...(suggested ? ['kind'] : []), 'n', 'version', 'sha256'];
	for (const key of Object.keys(data)) {
		if (!known.includes(key)) out.push(`data.${key} is not for the log: it may be text`);
	}
	if (typeof data.sha256 !== 'string' || !HEX.test(data.sha256)) {
		out.push('data.sha256 is not 64 hex digits');
	}
	if (suggested && !('n' in data) && !('version' in data)) return out;
	if (!isDefinitionNumber(data.n)) out.push('data.n is not the number of a definition');
	if (!isCount(data.version)) out.push('data.version is not a positive whole number');
	else if (type === 'definition.add') {
		if (data.version !== 1 || (data.n as number) <= SET_SIZE)
			out.push('definition.add is not the first version of one written here');
	} else if (!suggested && data.version === 1) out.push(`${type} makes no first version`);
	return out;
}

/** What keeps a version from being the one its event made, or null. */
export function mismatch(event: DefinitionEvent, v: DefinitionVersion): string | null {
	if (event.n !== v.n || event.version !== v.version) {
		return `event ${event.id} made version ${event.version} of definition ${event.n}, not version ${v.version} of ${v.n}`;
	}
	if ((event.type === 'definition.remove') !== (v.senses.length === 0)) {
		return `event ${event.id} is a ${event.type}, and the version has ${v.senses.length} senses`;
	}
	if (createHash('sha256').update(versionText(v)).digest('hex') !== event.sha256) {
		return `its text is not what event ${event.id} has the hash of`;
	}
	return null;
}

export interface ChangeRefs {
	contributors: ReadonlySet<number>;
	/** Entry numbers in data/words. */
	words: ReadonlySet<number>;
	/** Every `definition.*` event of the log; left out, the lines are not held against it. */
	events?: readonly DefinitionEvent[];
}

/** Problems in `definitions/changes.jsonl`, null when there is no such file. */
export function checkChanges(text: string | null, refs: ChangeRefs): string[] {
	const problems: string[] = [];
	const events = refs.events && new Map(refs.events.map((e) => [e.id, e]));
	const written = new Set<number>();
	const versions = new Map<number, number>();
	let last = 0;

	const line = (text: string): string[] => {
		let value: unknown;
		try {
			value = JSON.parse(text);
		} catch {
			return ['not JSON'];
		}
		const found = changeProblems(value);
		if (found.length > 0) return found;
		const change = value as DefinitionChange;
		const { event, n, version, writers, words } = change;
		if (formatChange(event, change) !== text) return ['not in canonical form'];

		const out: string[] = [];
		if (event <= last) out.push(`event ${event} does not follow ${last}`);
		last = event;
		// The first version of one of the set is its line in definitions.jsonl.
		const before = versions.get(n) ?? (n <= SET_SIZE ? 1 : 0);
		if (version !== before + 1) {
			out.push(`version ${version} of definition ${n} does not follow version ${before}`);
		}
		versions.set(n, version);
		for (const id of writers) {
			if (!refs.contributors.has(id)) out.push(`writer ${id} is not in contributors.jsonl`);
		}
		for (const id of words) if (!refs.words.has(id)) out.push(`word ${id} is not in data/words`);
		if (events) {
			written.add(event);
			const made = events.get(event);
			const wrong = made ? mismatch(made, change) : `event ${event} is of no definition`;
			if (wrong) out.push(wrong);
		}
		return out;
	};

	if (text !== null) {
		if (!text.endsWith('\n') || text.endsWith('\n\n') || text.includes('\r')) {
			problems.push('changes.jsonl: must be lines, each ended by one newline');
		}
		const lines = text.replace(/\n$/, '').split('\n');
		lines.forEach((l, i) => line(l).forEach((p) => problems.push(`changes.jsonl:${i + 1}: ${p}`)));
	}
	for (const e of refs.events ?? []) {
		if (!written.has(e.id)) {
			problems.push(
				`changes.jsonl: has no version ${e.version} of definition ${e.n}, which event ${e.id} made`
			);
		}
	}
	return problems;
}
