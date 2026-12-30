import { escapeInvisibles } from '../words.ts';
import type { HashedFields } from './hash.ts';

export const EVENT_TYPES = [
	'word.import',
	'word.create',
	'word.edit',
	'word.confirm',
	'word.split',
	'suggestion.open',
	'suggestion.propose',
	'suggestion.accept',
	'suggestion.reject',
	'suggestion.withdraw',
	'role.change',
	'rollback',
	'definition.add',
	'definition.edit',
	'definition.remove'
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** One line of a file of `data/events/`: an `events` row under its public names. */
export interface LogEvent {
	id: number;
	at: string;
	actor: number;
	type: string;
	word?: number;
	suggestion?: number;
	subject?: number;
	data: Record<string, unknown>;
	reason?: string;
	prev: string;
	hash: string;
}

export const EVENT_FIELDS = [
	'id',
	'at',
	'actor',
	'type',
	'word',
	'suggestion',
	'subject',
	'data',
	'reason',
	'prev',
	'hash'
] as const;

function canonicalEvent(e: LogEvent): LogEvent {
	const out: Record<string, unknown> = {};
	for (const key of EVENT_FIELDS) if (e[key] !== undefined) out[key] = e[key];
	return out as unknown as LogEvent;
}

export const formatEvent = (e: LogEvent) => escapeInvisibles(JSON.stringify(canonicalEvent(e)));

export const hashFields = (e: LogEvent): HashedFields => ({
	prev_hash: e.prev,
	id: e.id,
	at: e.at,
	actor: e.actor,
	type: e.type,
	word_id: e.word,
	suggestion_id: e.suggestion,
	subject: e.subject,
	data: JSON.stringify(e.data),
	reason: e.reason
});

/** About 22 MB at the 440 bytes an import takes: far under the 100 MB GitHub refuses. */
export const EVENTS_PER_FILE = 50_000;

/**
 * The events file an event belongs in, named for the number of the first event it holds. A full
 * file never changes again; only the last one grows.
 */
export const eventFile = (id: number) =>
	`${String(id - ((id - 1) % EVENTS_PER_FILE)).padStart(7, '0')}.jsonl`;
