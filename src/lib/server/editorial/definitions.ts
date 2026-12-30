import {
	canonicalSenses,
	FIRST_OWN,
	judgeSenses,
	type DefinitionProposal,
	type DefinitionVersion,
	type Sense
} from '../../definitions.ts';
import { sha256Hex } from '../../events/hash.ts';
import type { SessionUser } from '../../session.ts';
import { prepare, type Value } from '../db.ts';
import {
	latestDefinition,
	nextDefinition,
	planVersion,
	saidUnder,
	setWith
} from '../definitions.ts';
import { getEntry } from '../entries.ts';
import { transact, type Plan, type StoredEvent } from '../events.ts';
import { can } from '../policy.ts';
import {
	acting,
	allow,
	EditorialError,
	limited,
	LIMITS,
	required,
	text,
	type Options
} from './common.ts';
import {
	IN_LIVE,
	insertSuggestion,
	loadSuggestion,
	nextSuggestionId,
	updateSuggestion,
	type Suggestion
} from './suggestions.ts';

// A definition is suggested, decided and changed as an entry is, but by one editor alone, and what
// it says never reaches the event log, which is under CC BY 4.0 as not all definitions are.

export interface DefinitionInput {
	/** The entry whose page it is changed from. */
	wordId: number;
	/** A `DefinitionProposal`; checked here, so it may come from a form. */
	proposal: unknown;
	/** The version of the definition they looked at. */
	version?: number;
}

/** A proposal from untrusted input, as it is kept. */
function readDefinition(value: unknown): DefinitionProposal {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new EditorialError('invalid', ['not an object']);
	}
	const { n, senses, ...rest } = value as Record<string, unknown>;
	const { over, wrong } = judgeSenses(senses);
	if (over.length > 0) throw new EditorialError('too-large', over);
	const problems = Object.keys(rest).map((key) => `a proposal does not set ${key}`);
	if (n !== undefined && !(Number.isInteger(n) && (n as number) >= 1)) {
		problems.push('n is not the number of a definition');
	}
	problems.push(...wrong);
	if (n === undefined && Array.isArray(senses) && senses.length === 0) {
		problems.push('a new definition needs a sense');
	}
	if (problems.length > 0) throw new EditorialError('invalid', problems);
	return {
		...(n !== undefined ? { n: n as number } : {}),
		senses: canonicalSenses(senses as Sense[])
	};
}

/** A text as it is compared: its letters and digits, whatever stands between them. */
const bare = (said: string) =>
	said
		.normalize('NFC')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

/** What a sense says: its text, what its phrases mean, and the examples of both. */
const textsOf = ({ text, examples = [], phrases = [] }: Sense): string[] => [
	text,
	...examples,
	...phrases.flatMap((p) => [p.meaning ?? '', ...(p.examples ?? [])])
];

/** Every text of some senses, compared, by whose number it is; the phrases' names with them. */
const index = (said: readonly { n: number; senses: readonly Sense[] }[]) =>
	new Map(
		said.flatMap(({ n, senses }) =>
			senses.flatMap((sense) =>
				[...textsOf(sense), ...(sense.phrases ?? []).map((p) => p.text)].map(
					(text) => [bare(text), n] as const
				)
			)
		)
	);

/** Fewer words than this may be anybody's. */
const isLong = (said: string) => said.split(' ').length >= 3;

/**
 * What a definition that says `text` has in it, however either is punctuated: the two longest
 * words, without their first letters, which may be capitals in one and not in the other.
 */
const soughtFor = (text: string): [string, string][] =>
	[...new Set([text, text.toLowerCase()])].map((said) => {
		const words = (said.match(/[\p{L}\p{N}]+/gu) ?? []).sort((a, b) => b.length - a.length);
		const [a = '', b = ''] = words.map((word) => [...word].slice(1).join(''));
		return [a, b];
	});

/** Each text sought adds some 9 ms to the reading of the set; reading all of it out takes 330. */
const SOUGHT = 30;

/**
 * What keeps `senses` from being the contributors' own under CC BY 4.0, or from being new: a text
 * that another definition of the entry has, or a longer one that toli.query.mn has anywhere. What
 * the definition said before, `had`, it may go on saying.
 */
async function repeated(
	db: D1Database,
	{ n, wordId }: { n: number; wordId: number },
	senses: readonly Sense[],
	had: readonly Sense[]
): Promise<string[]> {
	const already = new Set(had.flatMap(textsOf).map(bare)).add('');
	const anew = senses.map((sense) => textsOf(sense).filter((text) => !already.has(bare(text))));
	const here = index(await saidUnder(db, wordId, n));
	const long = [...new Set(anew.flat())].filter((text) => isLong(bare(text)));
	const sought = long.length > SOUGHT ? [['', ''] as const] : long.flatMap(soughtFor);
	const anywhere = index(sought.length > 0 ? await setWith(db, sought) : []);
	return anew.flatMap((texts, i) => {
		const said = texts.map(bare);
		const own = said.find((text) => here.has(text));
		if (own !== undefined)
			return [`sense ${i + 1} repeats definition ${here.get(own)}: change that one`];
		const theirs = said.find((text) => isLong(text) && anywhere.has(text));
		return theirs === undefined ? [] : [`sense ${i + 1} copies definition ${anywhere.get(theirs)}`];
	});
}

/** Refuses words for the log that have a text of a definition in them, but for short ones. */
function unquoted(words: string | null, ...definitions: (readonly Sense[])[]): void {
	const said = ` ${bare(words ?? '')} `;
	const texts = definitions.flat().flatMap(textsOf).map(bare);
	if (texts.some((text) => isLong(text) && said.includes(` ${text} `))) {
		throw new EditorialError('invalid', ['the reason quotes the definition']);
	}
}

/** The same for what is said of a suggested definition that is not accepted, or not yet. */
export async function allowWords(
	db: D1Database,
	s: Suggestion,
	words: string | null
): Promise<void> {
	if (words === null) return;
	const { n, senses } = s.proposal as DefinitionProposal;
	const now = n === undefined ? null : await latestDefinition(db, n);
	unquoted(words, senses, now?.senses ?? []);
}

export interface NextVersion {
	/** What stands now; null for a new definition. */
	before: DefinitionVersion | null;
	next: DefinitionVersion;
}

/**
 * The version a proposal makes of what stands, with `writer` among its writers. Refuses one read
 * against another `version`, one that changes nothing, one that brings a definition under a
 * rejected entry, and one that would put a text of toli.query.mn's under the licence of those
 * written here, or say again what one of those says. Reads the database: call it within the plan.
 */
export async function nextVersion(
	db: D1Database,
	wordId: number,
	{ n, senses }: DefinitionProposal,
	{ version, writer }: { version: number | undefined; writer: number }
): Promise<NextVersion> {
	const entry = await getEntry(db, wordId);
	if (!entry) throw new EditorialError('not-found', [`entry ${wordId}`]);
	const before = n === undefined ? null : await latestDefinition(db, n);
	if (n !== undefined && !before?.words.includes(wordId)) {
		throw new EditorialError('not-found', [`definition ${n} of entry ${wordId}`]);
	}
	if (before && version !== undefined && version !== before.version) {
		throw new EditorialError('stale', [
			`definition ${n} is at version ${before.version}, and this was compared with version ${version}`
		]);
	}
	const had = before?.senses ?? [];
	if (JSON.stringify(had) === JSON.stringify(senses)) {
		throw new EditorialError('unchanged', ['the definition is already so']);
	}
	if (had.length === 0 && entry.word.status === 'rejected') {
		throw new EditorialError('state', [`entry ${wordId} is rejected`]);
	}
	const number = n ?? (await nextDefinition(db));
	if (number >= FIRST_OWN) {
		const problems = await repeated(db, { n: number, wordId }, senses, had);
		if (problems.length > 0) throw new EditorialError('invalid', problems);
	}
	if (!before) {
		const { cyrillic } = entry.word;
		return {
			before,
			next: { n: number, version: 1, writers: [writer], words: [wordId], cyrillic, senses }
		};
	}
	// Who takes one out has written nothing in it, and it may be put back.
	const writers = senses.length === 0 ? before.writers : [...new Set([...before.writers, writer])];
	return { before, next: { ...before, version: before.version + 1, writers, senses } };
}

/**
 * The person's suggestion on definition `n`, or, for null, of a new one under the entry, that is
 * not yet decided, if any.
 */
export const liveDefinitionSuggestion = (
	db: D1Database,
	actor: number,
	wordId: number,
	n: number | null
): Promise<{ id: number } | null> => {
	const [about, value]: [string, Value] =
		n === null
			? ["word_id = ? AND json_extract(proposal, '$.n') IS NULL", wordId]
			: ["json_extract(proposal, '$.n') = ?", n];
	return prepare(
		db,
		`SELECT id FROM suggestions WHERE actor = ? AND kind = 'definition' AND ${about}
		AND ${IN_LIVE} LIMIT 1`,
		[actor, value]
	).first<{ id: number }>();
};

/**
 * Suggests a definition: a new one under a live entry, a change to one, or, without senses, that
 * it be taken out. A person has at most one undecided on each, and one new one per entry.
 */
export async function openDefinitionSuggestion(
	db: D1Database,
	user: SessionUser | null,
	input: DefinitionInput & { evidence?: string | null; comment?: string | null },
	options: Options = {}
): Promise<Suggestion> {
	const evidence = text(input.evidence, LIMITS.evidence, 'evidence');
	const comment = text(input.comment, LIMITS.comment, 'comment');
	const asked = readDefinition(input.proposal);
	// Counted once, outside the transaction, which runs again on a lost race.
	const who = await acting(db, user);
	allow(can(who, 'suggest'), 'suggest');
	await limited(db, 'suggest', who, options);
	const { wordId } = input;
	const { result } = await transact(
		db,
		async () => {
			const me = await acting(db, user);
			allow(can(me, 'suggest'), 'suggest');
			const { before } = await nextVersion(db, wordId, asked, {
				version: input.version,
				writer: me.id
			});
			const open = await liveDefinitionSuggestion(db, me.id, wordId, asked.n ?? null);
			if (open) {
				throw new EditorialError('duplicate', [`suggestion ${open.id} of this is open`]);
			}
			const id = await nextSuggestionId(db);
			const proposal = JSON.stringify(asked);
			const against = before ? { n: before.n, version: before.version } : {};
			return {
				events: [
					{
						actor: me.id,
						type: 'suggestion.open',
						wordId,
						suggestionId: id,
						data: { kind: 'definition', ...against, sha256: await sha256Hex(proposal) }
					}
				],
				statements: (evs: StoredEvent[]) => [
					insertSuggestion(
						db,
						{
							id,
							kind: 'definition',
							actor: me.id,
							word_id: wordId,
							base_version: before?.version ?? null,
							proposal,
							evidence,
							comment
						},
						evs[0].at
					)
				],
				result: id
			};
		},
		options
	);
	return loadSuggestion(db, result);
}

/** What an editor's acceptance of a suggested definition appends and writes, all at once. */
export async function planAccepted(
	db: D1Database,
	me: SessionUser,
	s: Suggestion,
	{ words, version }: { words: string | null; version?: number }
): Promise<Plan<number>> {
	const wordId = s.wordId!;
	const { before, next } = await nextVersion(db, wordId, s.proposal as DefinitionProposal, {
		version: version ?? s.baseVersion ?? undefined,
		writer: s.actor
	});
	unquoted(words, before?.senses ?? [], next.senses);
	const common = { actor: me.id, wordId, suggestionId: s.id, reason: words };
	const plan = await planVersion(db, before, next, common);
	return {
		events: [plan.event, { ...common, type: 'suggestion.accept', data: {} }],
		statements: ([made, accepted]) => [
			...plan.statements(made),
			updateSuggestion(db, s.id, s.state, {
				state: 'accepted',
				decided_by: me.id,
				decision: words,
				decided_at: accepted.at,
				updated_at: accepted.at
			})
		],
		result: wordId
	};
}

/**
 * An editor adds a definition, changes one or takes it out, without a suggestion: at once, whoever
 * wrote it, since nobody confirms a definition.
 */
export async function changeDefinition(
	db: D1Database,
	user: SessionUser | null,
	input: DefinitionInput & { reason: string },
	options: Options = {}
): Promise<{ n: number; version: number }> {
	const reason = required(input.reason, LIMITS.words, 'reason');
	const proposal = readDefinition(input.proposal);
	const { wordId, version } = input;
	if (proposal.n !== undefined && version === undefined) {
		throw new EditorialError('invalid', ['version is required']);
	}
	const { result } = await transact(
		db,
		async () => {
			const me = await acting(db, user);
			allow(can(me, 'edit-entry'), 'change a definition');
			const { before, next } = await nextVersion(db, wordId, proposal, { version, writer: me.id });
			unquoted(reason, before?.senses ?? [], next.senses);
			const plan = await planVersion(db, before, next, { actor: me.id, wordId, reason });
			return {
				events: [plan.event],
				statements: ([made]) => plan.statements(made),
				result: { n: next.n, version: next.version }
			};
		},
		options
	);
	return result;
}
