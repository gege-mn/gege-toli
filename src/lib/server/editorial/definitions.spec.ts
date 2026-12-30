import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
	DEFINITION_LIMITS,
	versionText,
	type Definition,
	type DefinitionVersion,
	type Sense
} from '../../definitions.ts';
import { sha256Hex } from '../../events/hash.ts';
import { all } from '../db.ts';
import { definitionAt, definitionsOf, gists, latestDefinition } from '../definitions.ts';
import { getEntry } from '../entries.ts';
import { eventsBySuggestion, getEvent, recentEvents } from '../events.ts';
import { entryHistory, logEvent, logPage, recentChanges } from '../history.ts';
import { tallyOf, workOf } from '../people.ts';
import { freshDb } from '../test/db.ts';
import { routeEvent } from '../test/route.ts';
import { putDefinitions } from '../test/words.ts';
import { changesIn } from './changes.ts';
import { deciding } from './deciding.ts';
import { accept, agree, markProposed, reject } from './decisions.ts';
import {
	changeDefinition,
	liveDefinitionSuggestion,
	openDefinitionSuggestion
} from './definitions.ts';
import { editEntry, rejectEntry, splitEntry } from './direct.ts';
import { definedIn, queueCounts, waitingOn } from './pages.ts';
import { rollback } from './rollback.ts';
import { contributorStats } from './stats.ts';
import {
	getSuggestion,
	listSuggestions,
	liveSuggestionOn,
	loadSuggestion,
	openSuggestion,
	withdrawSuggestion
} from './suggestions.ts';
import {
	as,
	at,
	CARA,
	CARL,
	chainOk,
	count,
	ED,
	EVE,
	exhaust,
	fails,
	NEW,
	OWNER,
	proposal,
	reset,
	REV,
	review,
	seed,
	word
} from './test/fixtures.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());

const SPRING = 'газар дороор оргилон гарах ус';
const FIRST: Sense = {
	text: SPRING,
	examples: ['булгийн хүйтэн ус'],
	phrases: [{ text: 'эх булаг' }, { text: 'эрдмийн булаг', meaning: 'эрдмийн эх' }]
};
const SET: Definition[] = [
	{ n: 7, cyrillic: ['уул'], homonym: 1, words: [1, 2], senses: [FIRST] },
	{ n: 8, cyrillic: ['уул'], words: [1], senses: [{ text: 'өндөр газар' }] }
];
const NEW_SENSE: Sense = { text: 'хад чулуутай өндөр газар' };
const BETTER: Sense[] = [{ text: 'газраас оргилох ус' }];

/** Entry 1 is confirmed by the owner, 2 and 3 by nobody; definition 7 is of the first two. */
beforeEach(async () => {
	await reset(db);
	await seed(db, word('aγula', { status: 'checked', reviews: [review()] }));
	await seed(db, word('dalai', { cyrillic: ['далай'] }));
	await seed(db, word('dorji', { cyrillic: ['Дорж'], names: ['person'] }));
	await putDefinitions(db, SET);
});

const suggest = (
	by: number,
	senses: unknown,
	{ n, ...over }: { n?: number; version?: number; wordId?: number } = {}
) =>
	openDefinitionSuggestion(db, as(by), {
		wordId: 1,
		proposal: n === undefined ? { senses } : { n, senses },
		...over
	});
const change = (by: number, senses: unknown, n?: number, version?: number, wordId = 1) =>
	changeDefinition(db, as(by), {
		wordId,
		proposal: n === undefined ? { senses } : { n, senses },
		version,
		reason: 'r'
	});
const latestEvent = async () => (await recentEvents(db, { limit: 1 })).items[0];
const hashOf = async (n: number, version: number) =>
	sha256Hex(versionText((await definitionAt(db, n, version))!));

/** Runs `meanwhile` just before the first batch that is sent, which then loses the race. */
const raced = (meanwhile: () => Promise<unknown>) => {
	let done = false;
	return {
		prepare: (query: string) => db.prepare(query),
		batch: async (statements: D1PreparedStatement[]) => {
			if (!done) {
				done = true;
				await meanwhile();
			}
			return db.batch(statements);
		}
	} as unknown as D1Database;
};

describe('openDefinitionSuggestion', () => {
	it('suggests a new one, with only the hash of it in the log', async () => {
		const s = await openDefinitionSuggestion(db, as(CARA), {
			wordId: 1,
			proposal: { senses: [{ tags: ['бичиг'], text: 'хад' }] },
			evidence: 'миний',
			comment: ' '
		});
		expect(s).toMatchObject({
			kind: 'definition',
			wordId: 1,
			baseVersion: null,
			state: 'open',
			evidence: 'миний',
			comment: null,
			verdict: null
		});
		const kept = JSON.stringify(s.proposal);
		expect(kept).toBe('{"senses":[{"text":"хад","tags":["бичиг"]}]}');
		const [e] = (await eventsBySuggestion(db, s.id)).items;
		expect(e).toMatchObject({ type: 'suggestion.open', actor: CARA, wordId: 1, reason: null });
		expect(e.data).toEqual({ kind: 'definition', sha256: await sha256Hex(kept) });
		await chainOk(db);
	});

	it('suggests a change to one, against the version that stands', async () => {
		const s = await suggest(CARA, BETTER, { n: 7, version: 1 });
		expect(s).toMatchObject({ baseVersion: 1, proposal: { n: 7, senses: BETTER } });
		expect((await latestEvent()).data).toEqual({
			kind: 'definition',
			n: 7,
			version: 1,
			sha256: await sha256Hex(JSON.stringify(s.proposal))
		});
		expect((await suggest(CARL, [], { n: 7 })).baseVersion).toBe(1);
		expect(await definitionsOf(db, 1)).toMatchObject([{ n: 7, version: 1 }, { n: 8 }]);
	});

	it('refuses anyone not signed in, not ready, blocked or unknown', async () => {
		const input = { wordId: 1, proposal: { senses: [NEW_SENSE] } };
		for (const user of [null, as(NEW), as(NEW, { ready: true }), as(99)])
			expect((await fails(openDefinitionSuggestion(db, user, input))).code).toBe('forbidden');
		await db.prepare("UPDATE users SET blocked_at = 'now' WHERE id = ?").bind(CARL).run();
		expect((await fails(suggest(CARL, [NEW_SENSE]))).problems).toEqual(['blocked']);
		expect(await count(db, 'suggestions')).toBe(0);
	});

	it('refuses what is no definition, and what is of no entry or of another', async () => {
		const problems = async (proposal: unknown) =>
			fails(openDefinitionSuggestion(db, as(CARA), { wordId: 1, proposal }));
		expect(await problems('x')).toEqual({ code: 'invalid', problems: ['not an object'] });
		expect(await problems({ senses: [] })).toEqual({
			code: 'invalid',
			problems: ['a new definition needs a sense']
		});
		expect(await problems({ n: '7', senses: BETTER, words: [3] })).toEqual({
			code: 'invalid',
			problems: ['a proposal does not set words', 'n is not the number of a definition']
		});
		expect(await problems({ senses: [{ text: '\u1820' }] })).toEqual({
			code: 'invalid',
			problems: ['sense 1 text has Mongolian script']
		});
		expect(await problems({ senses: [{ text: 'х'.repeat(DEFINITION_LIMITS.text + 1) }] })).toEqual({
			code: 'too-large',
			problems: ['sense 1 text is over 4000 characters']
		});
		expect((await fails(suggest(CARA, [NEW_SENSE], { wordId: 99 }))).code).toBe('not-found');
		expect((await fails(suggest(CARA, BETTER, { n: 99 }))).code).toBe('not-found');
		expect(await fails(suggest(CARA, BETTER, { n: 8, wordId: 2 }))).toEqual({
			code: 'not-found',
			problems: ['definition 8 of entry 2']
		});
	});

	it('refuses a change that is none, and one of a version that no longer stands', async () => {
		expect((await fails(suggest(CARA, SET[0].senses, { n: 7 }))).code).toBe('unchanged');
		await change(ED, BETTER, 7, 1);
		expect(await fails(suggest(CARA, [NEW_SENSE], { n: 7, version: 1 }))).toEqual({
			code: 'stale',
			problems: ['definition 7 is at version 2, and this was compared with version 1']
		});
		await change(ED, [], 7, 2);
		expect((await fails(suggest(CARA, [], { n: 7 }))).code).toBe('unchanged');
	});

	it('takes one undecided a person of each definition, and one new one of each entry', async () => {
		const own = await suggest(CARA, BETTER, { n: 7 });
		const again = { code: 'duplicate', problems: [`suggestion ${own.id} of this is open`] };
		expect(await fails(suggest(CARA, [NEW_SENSE], { n: 7 }))).toEqual(again);
		// The same definition, from the page of the other entry it is of.
		expect(await fails(suggest(CARA, [NEW_SENSE], { n: 7, wordId: 2 }))).toEqual(again);
		await suggest(CARL, BETTER, { n: 7 });
		await suggest(CARA, BETTER, { n: 8 });
		const fresh = await suggest(CARA, [NEW_SENSE]);
		expect((await fails(suggest(CARA, [{ text: 'өөр' }]))).code).toBe('duplicate');
		await suggest(CARA, [NEW_SENSE], { wordId: 2 });
		expect(await liveDefinitionSuggestion(db, CARA, 1, 7)).toEqual({ id: own.id });
		expect(await liveDefinitionSuggestion(db, CARA, 1, null)).toEqual({ id: fresh.id });
		expect(await liveDefinitionSuggestion(db, CARL, 1, null)).toBeNull();
		await withdrawSuggestion(db, as(CARA), own.id);
		expect(await liveDefinitionSuggestion(db, CARA, 1, 7)).toBeNull();
		await suggest(CARA, [NEW_SENSE], { n: 7 });
	});

	it('does not stand in the way of a suggestion on the entry, nor that in its way', async () => {
		await suggest(CARA, [NEW_SENSE]);
		expect(await liveSuggestionOn(db, CARA, 1)).toBeNull();
		const edit = { wordId: 1, proposal: proposal('aγula', { pos: ['noun'] }) };
		const s = await openSuggestion(db, as(CARA), edit);
		expect(await liveSuggestionOn(db, CARA, 1)).toEqual({ id: s.id });
		await suggest(CARA, BETTER, { n: 7 });
	});

	it('refuses the second of two sent at once', async () => {
		const racing = raced(() => suggest(CARA, [NEW_SENSE]));
		const second = openDefinitionSuggestion(racing, as(CARA), {
			wordId: 1,
			proposal: { senses: [NEW_SENSE] }
		});
		expect((await fails(second)).code).toBe('duplicate');
		expect(await count(db, 'suggestions')).toBe(1);
		await chainOk(db);
	});

	it('counts against the hourly limit', async () => {
		const iso = '2030-01-01T10:00:00.000Z';
		await exhaust(db, 'suggest', CARA, iso, 30);
		const input = { wordId: 1, proposal: { senses: [NEW_SENSE] } };
		expect((await fails(openDefinitionSuggestion(db, as(CARA), input, at(iso)))).code).toBe(
			'limited'
		);
	});
});

describe('a new definition and the set’s', () => {
	const repeats = { code: 'invalid', problems: ['sense 2 repeats definition 7: change that one'] };

	it('may not repeat a sense of the same entry', async () => {
		const loud = { text: 'Газар дороор, оргилон гарах  ус'.replace('  ', ' ') + '.' };
		expect(await fails(suggest(CARA, [NEW_SENSE, loud]))).toEqual(repeats);
		expect(await fails(change(ED, [NEW_SENSE, loud]))).toEqual(repeats);
		const phrase = { text: '', phrases: [{ text: 'Эрдмийн булаг', meaning: 'эрдмийн эх' }] };
		expect(await fails(suggest(CARA, [NEW_SENSE, phrase]))).toEqual(repeats);
		await suggest(CARA, [NEW_SENSE, { text: '', phrases: [{ text: 'эх булаг' }] }]);
	});

	it.each<[string, Sense]>([
		['a sense as an example', { text: 'нэг', examples: [SPRING] }],
		['a sense as what a phrase means', { text: '', phrases: [{ text: 'нэг', meaning: SPRING }] }],
		['a sense as a phrase’s example', { text: '', phrases: [{ text: 'нэг', examples: [SPRING] }] }],
		['an example as a sense', { text: 'Булгийн хүйтэн ус.' }],
		['what a phrase means as a sense', { text: 'эрдмийн эх' }],
		['a phrase as a sense', { text: 'эх булаг' }]
	])('may not have %s of the same entry', async (_, sense) => {
		expect(await fails(suggest(CARA, [NEW_SENSE, sense]))).toEqual(repeats);
	});

	it('may not copy a longer text of the set from any entry, in whatever place', async () => {
		const copies = { code: 'invalid', problems: ['sense 2 copies definition 7'] };
		const elsewhere = (sense: Sense) => suggest(CARA, [NEW_SENSE, sense], { wordId: 3 });
		for (const sense of [
			{ text: SPRING },
			{ text: 'Газар дороор, оргилон гарах - ус!' },
			{ text: 'нэг', examples: [SPRING] },
			{ text: '', phrases: [{ text: 'нэг', meaning: 'булгийн хүйтэн ус' }] }
		])
			expect(await fails(elsewhere(sense))).toEqual(copies);
		expect(await fails(change(ED, [NEW_SENSE, FIRST], undefined, undefined, 3))).toEqual(copies);
		// Two words may be anybody's, and part of a sense is not the sense.
		await elsewhere({ text: 'эрдмийн эх', examples: ['газар дороор оргилон', `${SPRING} мөн`] });
	});

	it('may not copy from any entry what the set said in an earlier version', async () => {
		await change(ED, [{ text: 'НҮБ-ын гишүүн орон' }], 7, 1);
		await change(ED, [], 7, 2);
		for (const text of [SPRING, 'НҮБ-ын гишүүн орон'])
			expect((await fails(change(ED, [{ text }], undefined, undefined, 3))).problems).toEqual([
				'sense 1 copies definition 7'
			]);
	});

	it('may not copy one text among many', async () => {
		const examples = Array.from({ length: 30 }, (_, i) => `энэ бол өөр жишээ ${i}`);
		const senses = [
			{ text: 'нэг', examples },
			{ text: 'хоёр', examples: ['дахиад нэг өөр жишээ', SPRING] }
		];
		expect((await fails(suggest(CARA, senses, { wordId: 3 }))).problems).toEqual([
			'sense 2 copies definition 7'
		]);
		await suggest(CARA, senses.slice(0, 1), { wordId: 3 });
	});

	it('may not be the senses of an entry it was split from', async () => {
		const id = await seed(db, word('ger', { cyrillic: ['гэр', 'гэрийн'] }));
		const text = 'хүн амьдрах байр';
		await putDefinitions(db, [{ n: 9, cyrillic: ['гэр'], words: [id], senses: [{ text }] }]);
		const split = await splitEntry(db, as(ED), id, {
			keep: proposal('ger', { cyrillic: ['гэр'] }),
			into: proposal('ger', { cyrillic: ['гэрийн'] }),
			reason: 'r',
			version: 1
		});
		const into = split.state === 'applied' ? split.into! : 0;
		expect((await fails(change(ED, [{ text }], undefined, undefined, into))).problems).toEqual([
			'sense 1 copies definition 9'
		]);
	});

	it('lets a change to one of the set say what the set says elsewhere', async () => {
		expect(await change(ED, [...SET[1].senses, FIRST], 8, 1)).toEqual({ n: 8, version: 2 });
	});

	it('may not say again what another one written here says', async () => {
		const again = (n: number) => ({
			code: 'invalid',
			problems: [`sense 1 repeats definition ${n}: change that one`]
		});
		const first = await suggest(CARA, [NEW_SENSE]);
		const second = await suggest(CARL, [{ text: 'Хад чулуутай, өндөр газар.' }]);
		await accept(db, as(ED), first.id);
		expect(await fails(accept(db, as(ED), second.id))).toEqual(again(100_001));
		expect(await fails(change(ED, [NEW_SENSE]))).toEqual(again(100_001));
		expect((await reject(db, as(ED), second.id, { code: 'duplicate' })).state).toBe('rejected');
		const other = await change(ED, [{ text: 'нэг' }]);
		expect(await fails(change(ED, [NEW_SENSE], other.n, 1))).toEqual(again(100_001));
		// Itself it may, as another entry's may, and one that was taken out stands in nobody's way.
		await change(ED, [NEW_SENSE, { text: 'нэмсэн' }], 100_001, 1);
		await change(ED, [NEW_SENSE], undefined, undefined, 3);
		await change(ED, [], 100_001, 2);
		await change(ED, [NEW_SENSE], other.n, 1);
	});

	it('may not repeat one that was changed or taken out since', async () => {
		await change(ED, BETTER, 7, 1);
		expect((await fails(suggest(CARA, [NEW_SENSE, FIRST]))).problems).toEqual(repeats.problems);
		expect((await fails(suggest(CARA, [NEW_SENSE, ...BETTER]))).problems).toEqual(repeats.problems);
		await change(ED, [], 7, 2);
		expect((await fails(suggest(CARA, [NEW_SENSE, FIRST]))).problems).toEqual(repeats.problems);
		expect((await fails(suggest(CARA, [NEW_SENSE, FIRST], { wordId: 2 }))).problems).toEqual(
			repeats.problems
		);
	});

	it('may not come to repeat one by a change, nor by being accepted later', async () => {
		const { n } = await change(ED, [NEW_SENSE]);
		expect(await fails(change(ED, [NEW_SENSE, FIRST], n, 1))).toEqual(repeats);
		const s = await suggest(CARA, [{ text: 'нэг' }, { text: 'хоёр' }]);
		await change(ED, [{ text: 'хоёр' }], 7, 1);
		expect(await fails(accept(db, as(ED), s.id))).toEqual(repeats);
		// What it said first, it goes on saying.
		await change(ED, [{ text: 'хоёр' }, NEW_SENSE], 7, 2);
		await change(ED, [NEW_SENSE, { text: 'гурав' }], n, 1);
	});

	it('goes under a live entry only', async () => {
		const s = await suggest(CARA, [NEW_SENSE], { wordId: 3 });
		await rejectEntry(db, as(OWNER), 3, { reason: 'r', version: 1 });
		const rejected = { code: 'state', problems: ['entry 3 is rejected'] };
		expect(await fails(suggest(CARL, [NEW_SENSE], { wordId: 3 }))).toEqual(rejected);
		expect(await fails(change(ED, [NEW_SENSE], undefined, undefined, 3))).toEqual(rejected);
		expect(await fails(accept(db, as(ED), s.id))).toEqual(rejected);
		expect((await reject(db, as(ED), s.id, { code: 'wrong-meaning' })).state).toBe('rejected');
	});
});

describe('accepting a definition', () => {
	it('adds a new one at once, by its author, and leaves the entry as it is', async () => {
		const before = await getEntry(db, 1);
		const s = await suggest(CARA, [NEW_SENSE]);
		await markProposed(db, as(REV), s.id);
		const out = await accept(db, as(ED), s.id, { words: 'тийм' }, at('2030-01-01T00:00:00.000Z'));
		expect(out).toMatchObject({ state: 'accepted', wordId: 1 });
		expect(out.suggestion).toMatchObject({
			state: 'accepted',
			decidedBy: ED,
			decision: 'тийм',
			decidedAt: '2030-01-01T00:00:00.000Z',
			verdict: null,
			secondBy: null
		});
		const own = {
			n: 100_001,
			cyrillic: ['уул'],
			words: [1],
			senses: [NEW_SENSE],
			version: 1,
			writers: [CARA]
		};
		expect((await definitionsOf(db, 1)).at(-1)).toEqual(own);
		expect(await definitionAt(db, 100_001, 1)).toEqual(own);
		const events = (await eventsBySuggestion(db, s.id)).items;
		expect(events.map((e) => [e.type, e.actor, e.wordId, e.reason])).toEqual([
			['suggestion.accept', ED, 1, 'тийм'],
			['definition.add', ED, 1, 'тийм'],
			['suggestion.propose', REV, 1, null],
			['suggestion.open', CARA, 1, null]
		]);
		expect(events[0].data).toEqual({});
		expect(events[1].data).toEqual({ n: 100_001, version: 1, sha256: await hashOf(100_001, 1) });
		// Confirmed by the owner alone, and still at the version it was.
		expect(await getEntry(db, 1)).toEqual(before);
		await chainOk(db);
	});

	it('changes one of the set under every entry it is of, and keeps its first version', async () => {
		const s = await suggest(CARA, BETTER, { n: 7, wordId: 2 });
		await accept(db, as(ED), s.id);
		const second: DefinitionVersion = {
			n: 7,
			version: 2,
			writers: [CARA],
			words: [1, 2],
			cyrillic: ['уул'],
			homonym: 1,
			senses: BETTER
		};
		expect(await latestDefinition(db, 7)).toEqual(second);
		for (const id of [1, 2])
			expect((await definitionsOf(db, id))[0]).toEqual({ ...second, words: [id] });
		expect(await definitionAt(db, 7, 1)).toEqual({ ...SET[0], version: 1, writers: [] });
		expect(await definitionAt(db, 7, 3)).toBeNull();
		const made = (await eventsBySuggestion(db, s.id)).items[1];
		expect(made).toMatchObject({ type: 'definition.edit', wordId: 2 });
		const rows = await all(
			db,
			'SELECT n, version, event FROM definition_versions ORDER BY version'
		);
		expect(rows).toEqual([
			{ n: 7, version: 1, event: null },
			{ n: 7, version: 2, event: made.id }
		]);

		for (const by of [CARL, CARA]) {
			const { version } = (await latestDefinition(db, 7))!;
			const next = await suggest(by, [{ text: `${by}` }], { n: 7, version });
			await accept(db, as(ED), next.id);
		}
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 4, writers: [CARA, CARL] });
	});

	it('takes one out, whose writers it keeps, and nothing is said where it stood', async () => {
		await change(EVE, BETTER, 7, 1);
		await change(ED, [], 8, 1);
		const s = await suggest(CARA, [], { n: 7, version: 2 });
		await accept(db, as(ED), s.id);
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 3, writers: [EVE], senses: [] });
		expect(await definitionsOf(db, 1)).toEqual([]);
		expect(await definitionsOf(db, 2)).toEqual([]);
		expect(await gists(db, [1, 2])).toEqual(new Map());
		expect((await eventsBySuggestion(db, s.id)).items[1]).toMatchObject({
			type: 'definition.remove',
			data: { n: 7, version: 3, sha256: await hashOf(7, 3) }
		});
	});

	it('refuses one whose definition has moved until the editor has seen it as it stands', async () => {
		const s = await suggest(CARA, [NEW_SENSE], { n: 7 });
		expect((await getSuggestion(db, null, s.id)).definition).toEqual({
			n: 7,
			version: 1,
			before: SET[0].senses,
			after: [NEW_SENSE],
			current: null
		});
		await change(EVE, BETTER, 7, 1);
		const view = await getSuggestion(db, null, s.id);
		expect(view).toMatchObject({ stale: true, diff: [], split: null, current: null });
		expect(view.definition).toEqual({
			n: 7,
			version: 2,
			before: SET[0].senses,
			after: [NEW_SENSE],
			current: BETTER
		});
		expect((await fails(accept(db, as(ED), s.id))).code).toBe('stale');
		expect((await fails(accept(db, as(ED), s.id, { version: 1 }))).code).toBe('stale');
		await accept(db, as(ED), s.id, { version: 2 });
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 3, writers: [EVE, CARA] });
		expect(await getSuggestion(db, null, s.id)).toMatchObject({
			stale: false,
			definition: { version: 3, before: SET[0].senses, current: null }
		});
	});

	it('does not go stale with its entry, nor the entry’s suggestions with it', async () => {
		const mine = await suggest(CARA, BETTER, { n: 7 });
		const edit = { wordId: 1, proposal: proposal('aγula', { pos: ['noun'] }) };
		const theirs = await openSuggestion(db, as(CARL), edit);
		await editEntry(db, as(OWNER), 1, {
			proposal: proposal('aγula', { pos: ['verb'] }),
			confirm: true,
			reason: 'r',
			version: 1
		});
		expect((await getSuggestion(db, null, mine.id)).stale).toBe(false);
		await accept(db, as(ED), mine.id);
		await change(ED, [], 8, 1);
		// Version n of an entry is still its nth word event.
		const view = await getSuggestion(db, null, theirs.id);
		expect(view).toMatchObject({ stale: true, definition: null, was: 'checked' });
		expect(view.diff.find((d) => d.field === 'pos')).toMatchObject({ change: 'added' });
		expect((await getEntry(db, 1))?.version).toBe(2);
	});

	it('is an editor’s, as they are now, and once', async () => {
		const s = await suggest(CARA, BETTER, { n: 7 });
		for (const user of [null, as(CARL), as(REV), as(ED, { passkeyFresh: false })])
			expect((await fails(accept(db, user, s.id))).code).toBe('forbidden');
		await db.prepare("UPDATE users SET role = 'reviewer' WHERE id = ?").bind(EVE).run();
		expect((await fails(accept(db, as(EVE), s.id))).code).toBe('forbidden');
		expect((await fails(reject(db, as(REV), s.id, { code: 'copied' }))).code).toBe('forbidden');
		expect((await fails(agree(db, as(ED), s.id))).code).toBe('state');
		expect((await fails(withdrawSuggestion(db, as(CARL), s.id))).code).toBe('forbidden');

		const racing = raced(() => accept(db, as(OWNER), s.id));
		expect((await fails(accept(racing, as(ED), s.id))).code).toBe('state');
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 2 });
		expect((await fails(reject(db, as(ED), s.id, { code: 'spam' }))).code).toBe('state');
		await chainOk(db);
	});

	it('loses to a change made while it was being accepted', async () => {
		const s = await suggest(CARA, BETTER, { n: 7 });
		const racing = raced(() => change(EVE, [], 7, 1));
		expect((await fails(accept(racing, as(ED), s.id))).code).toBe('stale');
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 2, senses: [] });
		expect((await getSuggestion(db, null, s.id)).definition?.current).toEqual([]);
	});
});

describe('changeDefinition', () => {
	it('adds, changes, takes out and puts back, each at once and with its version', async () => {
		expect(await change(ED, [NEW_SENSE])).toEqual({ n: 100_001, version: 1 });
		expect(await latestEvent()).toMatchObject({
			type: 'definition.add',
			actor: ED,
			wordId: 1,
			suggestionId: null,
			reason: 'r'
		});
		expect(await change(EVE, [{ text: 'хоёр' }], undefined, undefined, 3)).toEqual({
			n: 100_002,
			version: 1
		});
		expect((await latestDefinition(db, 100_002))?.cyrillic).toEqual(['Дорж']);
		expect(await change(EVE, BETTER, 100_002, 1, 3)).toEqual({ n: 100_002, version: 2 });
		expect(await change(OWNER, [], 100_002, 2, 3)).toEqual({ n: 100_002, version: 3 });
		expect(await definitionsOf(db, 3)).toEqual([]);
		expect(await change(OWNER, BETTER, 100_002, 3, 3)).toEqual({ n: 100_002, version: 4 });
		expect(await latestEvent()).toMatchObject({ type: 'definition.edit' });
		expect(await definitionsOf(db, 3)).toMatchObject([{ version: 4, writers: [EVE, OWNER] }]);
		// Taken out or not, a number is never given again.
		await change(OWNER, [], 100_002, 4, 3);
		expect((await change(ED, BETTER, undefined, undefined, 3)).n).toBe(100_003);
		await chainOk(db);
	});

	it('is an editor’s, as they are now, with a reason', async () => {
		for (const user of [
			null,
			as(CARA),
			as(CARA, { role: 'editor' }),
			as(REV),
			as(ED, { passkeyFresh: false })
		]) {
			const input = { wordId: 1, proposal: { n: 7, senses: BETTER }, version: 1, reason: 'r' };
			expect((await fails(changeDefinition(db, user, input))).code).toBe('forbidden');
		}
		await db.prepare("UPDATE users SET role = 'contributor' WHERE id = ?").bind(EVE).run();
		expect((await fails(change(EVE, BETTER, 7, 1))).code).toBe('forbidden');
		await db.prepare("UPDATE users SET blocked_at = 'now' WHERE id = ?").bind(ED).run();
		expect((await fails(change(ED, BETTER, 7, 1))).problems).toEqual(['blocked']);
		const silent = { wordId: 1, proposal: { senses: BETTER }, reason: ' ' };
		expect(await fails(changeDefinition(db, as(OWNER), silent))).toEqual({
			code: 'invalid',
			problems: ['reason is required']
		});
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 1 });
	});

	it('is of the version the editor looked at, even while another change lands', async () => {
		expect(await fails(change(ED, BETTER, 7))).toEqual({
			code: 'invalid',
			problems: ['version is required']
		});
		expect((await fails(change(ED, BETTER, 7, 2))).code).toBe('stale');
		expect((await fails(change(ED, SET[0].senses, 7, 1))).code).toBe('unchanged');
		const racing = raced(() => change(EVE, [NEW_SENSE], 7, 1));
		const input = { wordId: 1, proposal: { n: 7, senses: BETTER }, version: 1, reason: 'r' };
		expect((await fails(changeDefinition(racing, as(ED), input))).code).toBe('stale');
		expect(await latestDefinition(db, 7)).toMatchObject({ version: 2, writers: [EVE] });
	});

	it('gives two added at once each its own number', async () => {
		const racing = raced(() => change(EVE, [NEW_SENSE]));
		const input = { wordId: 1, proposal: { senses: BETTER }, reason: 'r' };
		expect((await changeDefinition(racing, as(ED), input)).n).toBe(100_002);
		expect(await latestDefinition(db, 100_001)).toMatchObject({ writers: [EVE] });
		await chainOk(db);
	});

	it('changes and takes out one whose entry was rejected since, and puts none back there', async () => {
		await rejectEntry(db, as(OWNER), 1, { reason: 'r', version: 1 });
		await change(ED, BETTER, 8, 1);
		await change(ED, [], 8, 2);
		expect(await fails(change(ED, BETTER, 8, 3))).toEqual({
			code: 'state',
			problems: ['entry 1 is rejected']
		});
	});
});

describe('the words of a decision', () => {
	const quotes = { code: 'invalid', problems: ['the reason quotes the definition'] };
	const LONG: Sense = {
		text: 'хад чулуутай өндөр газар',
		examples: ['уулын бэлд буудаллав'],
		phrases: [{ text: 'уул ус нутаг', meaning: 'төрж өссөн газар' }]
	};

	it('may not say what the definition says, before a change or after it', async () => {
		const direct = (reason: string, senses: readonly Sense[], n?: number, version?: number) =>
			changeDefinition(db, as(ED), { wordId: 1, proposal: { n, senses }, version, reason });
		for (const reason of [
			`Байсан нь: «${SPRING}».`,
			'Газар дороор, оргилон гарах ус гэж байв',
			'жишээ нь буруу: булгийн хүйтэн ус',
			`одоо: ${LONG.text}`,
			'болсон: төрж өссөн газар'
		])
			expect(await fails(direct(reason, [LONG], 7, 1)), reason).toEqual(quotes);
		expect(await fails(direct(SPRING, [], 7, 1))).toEqual(quotes);
		expect(await fails(direct(LONG.examples![0], [LONG]))).toEqual(quotes);
		expect((await recentEvents(db)).items.every((e) => e.type === 'word.create')).toBe(true);
		// A phrase may be named, a short text said, and a word that only begins alike.
		await direct('уул ус нутаг, эрдмийн эх, газар дороор оргилон гарах усны', [LONG], 7, 1);
	});

	it('may not on accepting, rejecting or marking a suggestion either', async () => {
		const s = await suggest(CARA, [LONG], { n: 7 });
		for (const words of [`${SPRING} байсан`, `«${LONG.text}» нь зөв`]) {
			expect(await fails(accept(db, as(ED), s.id, { words }))).toEqual(quotes);
			expect(await fails(reject(db, as(ED), s.id, { code: 'other', words }))).toEqual(quotes);
			expect(await fails(markProposed(db, as(REV), s.id, { words }))).toEqual(quotes);
		}
		expect(await loadSuggestion(db, s.id)).toMatchObject({ state: 'open', decision: null });
		await markProposed(db, as(REV), s.id, { words: 'зөв' });
		await reject(db, as(ED), s.id, { code: 'other', words: 'өндөр газар биш' });
		const fresh = await suggest(CARL, [LONG]);
		const words = LONG.text;
		expect(await fails(reject(db, as(ED), fresh.id, { code: 'other', words }))).toEqual(quotes);
		// Of an entry it may be said: its proposal is in the log as it is.
		const edit = { wordId: 1, proposal: proposal('aγula', { pos: ['noun'] }) };
		const entry = await openSuggestion(db, as(CARA), edit);
		await reject(db, as(ED), entry.id, { code: 'other', words: SPRING });
	});
});

describe('the lists and the queue', () => {
	it('count and list it, say which word it is of, and ask no second editor', async () => {
		const s = await suggest(CARA, BETTER, { n: 7 });
		const edit = await openSuggestion(db, as(CARL), {
			wordId: 1,
			proposal: proposal('aγula', { pos: ['noun'] })
		});
		const { items } = await listSuggestions(db, { states: ['open'] });
		expect(items.map((i) => [i.id, i.kind])).toEqual([
			[edit.id, 'edit'],
			[s.id, 'definition']
		]);
		expect((await listSuggestions(db, { kind: 'definition' })).items).toHaveLength(1);
		expect(await definedIn(db, items)).toEqual({
			1: expect.objectContaining({ id: 1, cyrillic: ['уул'], roman: 'aγula' }) as unknown
		});
		const changes = await changesIn(db, items);
		expect(changes[s.id]).toMatchObject({ was: null, fields: [], nothing: false });
		expect(changes[edit.id].fields).toEqual(['pos']);
		expect(await queueCounts(db, ED)).toMatchObject({ open: 2, pending: 0 });
		expect(await waitingOn(db, 1)).toEqual({ count: 2, tab: 'open' });

		const entry = await getEntry(db, 1);
		const event = routeEvent({ db, path: '/review', user: as(ED) });
		expect(deciding(event, s, entry)).toMatchObject({ needsSecond: false, may: { accept: true } });
		expect(deciding(event, edit, entry).needsSecond).toBe(true);
	});

	it('counts towards what a contributor is promoted for', async () => {
		const s = await suggest(CARA, BETTER, { n: 7 });
		await accept(db, as(ED), s.id);
		const other = await suggest(CARA, [NEW_SENSE]);
		await reject(db, as(ED), other.id, { code: 'copied' });
		expect(await contributorStats(db, CARA)).toMatchObject({ accepted: 1, decided: 2 });
		expect(await tallyOf(db, CARA)).toMatchObject({ accepted: 1, changes: 2 });
		expect(await tallyOf(db, ED)).toMatchObject({ changes: 3, reviews: 0 });
	});
});

describe('the history', () => {
	it('shows what each change made of a definition, under every entry it is of', async () => {
		await change(ED, BETTER, 7, 1, 2);
		await change(ED, [NEW_SENSE]);
		await change(EVE, [], 7, 2, 2);
		const took = { n: 7, version: 3, before: BETTER, after: [] };
		const edited = { n: 7, version: 2, before: SET[0].senses, after: BETTER };
		const added = { n: 100_001, version: 1, before: [], after: [NEW_SENSE] };

		const { events, entries, people } = await entryHistory(db, 1);
		expect(events.map((e) => [e.type, e.wordId, e.definition])).toEqual([
			['definition.remove', 2, took],
			['definition.add', 1, added],
			['definition.edit', 2, edited],
			['word.create', 1, undefined]
		]);
		expect(events.slice(0, 3).every((e) => e.changes === undefined)).toBe(true);
		expect(entries[2].cyrillic).toEqual(['далай']);
		expect(Object.keys(people)).toEqual([`${OWNER}`, `${ED}`, `${EVE}`]);
		expect((await entryHistory(db, 2)).events.map((e) => e.definition)).toEqual([
			took,
			edited,
			undefined
		]);
		expect((await entryHistory(db, 3)).events).toHaveLength(1);

		for (const filter of ['all', 'entries'] as const) {
			const recent = (await recentChanges(db, { filter, limit: 3 })).events;
			expect(recent.map((e) => e.definition)).toEqual([took, added, edited]);
		}
		expect((await recentChanges(db, { filter: 'suggestions' })).events).toEqual([]);
		expect((await logPage(db, null, 1)).events[0].definition).toEqual(took);
		const one = await logEvent(db, events[0].id);
		expect(one).toMatchObject({ hashMatches: true, event: { definition: took } });
		expect(one?.line).not.toContain(BETTER[0].text);
	});

	it('is of what the entry is, whatever its definitions became', async () => {
		await change(ED, BETTER, 7, 1);
		const doc = proposal('aγula', { pos: ['noun'] });
		await editEntry(db, as(OWNER), 1, { proposal: doc, confirm: true, reason: 'r', version: 1 });
		const [edit] = (await entryHistory(db, 1)).events;
		expect(edit.changes?.map((c) => c.field)).toEqual(['pos']);
	});

	it('is on the page of who did it', async () => {
		await change(ED, BETTER, 7, 1);
		const work = await workOf(db, ED, { total: 1 });
		expect(work.items).toMatchObject([{ type: 'definition.edit', entry: { id: 1 } }]);
	});
});

it('never lets what a definition says into the log, by any way it is changed', async () => {
	const secret = (i: number): Sense => ({
		text: `нууцүг ${i}`,
		examples: [`нууцүг ${i} жишээ`],
		phrases: [{ text: 'нууцүг', meaning: `нууцүг ${i} утга` }]
	});
	const day = (n: number) => at(`2030-01-0${n}T00:00:00.000Z`);
	const open = (by: number, senses: Sense[], n?: number) =>
		openDefinitionSuggestion(
			db,
			as(by),
			{
				wordId: 1,
				proposal: { ...(n !== undefined && { n }), senses },
				evidence: 'нууцүг',
				comment: 'нууцүг'
			},
			day(1)
		);
	const direct = (senses: Sense[], n?: number, version?: number) =>
		changeDefinition(
			db,
			as(EVE),
			{ wordId: 1, proposal: { ...(n !== undefined && { n }), senses }, version, reason: 'r' },
			day(2)
		);
	await accept(db, as(ED), (await open(CARA, [secret(1)])).id, { words: 'w' }, day(2));
	await accept(db, as(ED), (await open(CARA, [secret(2)], 7)).id, {}, day(2));
	await reject(db, as(ED), (await open(CARL, [secret(3)], 7)).id, { code: 'copied' }, day(2));
	await withdrawSuggestion(db, as(CARL), (await open(CARL, [secret(3)], 7)).id, day(2));
	const pending = await open(EVE, [secret(4)]);
	const { n } = await direct([secret(5)]);
	await direct([secret(6)], n, 1);
	await direct([secret(7)], 8, 1);
	await direct([], 8, 2);
	const window = { from: '2030-01-01T00:00:00.000Z', to: '2030-01-03T00:00:00.000Z' };
	const { plan } = await rollback(db, as(ED), { of: EVE, ...window, reason: 'r' }, day(4));
	expect(plan.definitions.restore.map((d) => d.n)).toEqual([n, 8]);
	expect(plan.suggestions).toEqual([pending.id]);

	const log = await all<{ type: string }>(db, 'SELECT * FROM events');
	expect(new Set(log.map((e) => e.type))).toEqual(
		new Set([
			...['word.create', 'suggestion.open', 'suggestion.accept', 'suggestion.reject'],
			...['suggestion.withdraw', 'definition.add', 'definition.edit', 'definition.remove'],
			'rollback'
		])
	);
	const written = JSON.stringify(log);
	expect(written).not.toContain('нууцүг');
	for (const { senses } of SET) expect(written).not.toContain(senses[0].text);
	expect(JSON.stringify(await all(db, 'SELECT * FROM definition_versions'))).toContain('нууцүг');
	expect(await getEvent(db, log.length)).not.toBeNull();
	await chainOk(db);
});
