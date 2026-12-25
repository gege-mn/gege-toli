import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { changeEntry, getEntry } from '../entries.ts';
import { eventsBySuggestion } from '../events.ts';
import { freshDb } from '../test/db.ts';
import { addComment, hideComment, vote } from './discussion.ts';
import { diffProposal } from './proposal.ts';
import {
	getSuggestion,
	LIVE,
	listSuggestions,
	openSuggestion,
	suggestionsByPerson,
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
beforeEach(() => reset(db));

const person = word('dorji', {
	cyrillic: ['Дорж'],
	names: ['person'],
	origin: ['bo'],
	bearers: 93
});

describe('openSuggestion', () => {
	it('opens a new entry with its event and no version', async () => {
		const s = await openSuggestion(db, as(CARA), {
			proposal: proposal('aγula'),
			evidence: '  a book, page 3  ',
			comment: ''
		});
		expect(s).toMatchObject({
			id: 1,
			kind: 'new',
			wordId: null,
			actor: CARA,
			state: 'open',
			baseVersion: null,
			evidence: 'a book, page 3',
			comment: null,
			proposal: proposal('aγula')
		});
		const [e] = (await eventsBySuggestion(db, 1)).items;
		expect(e).toMatchObject({ type: 'suggestion.open', actor: CARA, wordId: null });
		expect(e.data).toEqual({ kind: 'new', proposal: proposal('aγula') });
		expect(s.createdAt).toBe(e.at);
		await chainOk(db);
	});

	it('opens a change to an entry against its version, and keeps the proposal canonical', async () => {
		const id = await seed(db, word('aγula'));
		const scrambled = { cyrillic: ['агуул'], kind: 'word', roman: 'aγula', lang: 'mn' };
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: { ...scrambled, bichig: toScript('aγula') }
		});
		expect(s).toMatchObject({ kind: 'edit', wordId: id, baseVersion: 1 });
		expect(Object.keys(s.proposal)).toEqual(['lang', 'bichig', 'roman', 'cyrillic', 'kind']);
		const [e] = (await eventsBySuggestion(db, s.id)).items;
		expect(e.data).toEqual({ kind: 'edit', proposal: s.proposal, version: 1 });
		expect(e.wordId).toBe(id);
	});

	it('keeps what no form shows as the entry has it, whatever the proposal says', async () => {
		const id = await seed(db, person);
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('dorji', { cyrillic: ['Дорж', 'Доржи'], names: ['person'] })
		});
		expect(s.proposal).toEqual({
			...proposal('dorji', { cyrillic: ['Дорж', 'Доржи'], names: ['person'] }),
			origin: ['bo'],
			bearers: 93
		});
		expect(Object.keys(s.proposal)).toEqual([
			...['lang', 'bichig', 'roman', 'cyrillic', 'kind', 'names', 'origin', 'bearers']
		]);
		expect(
			await fails(
				openSuggestion(db, as(CARL), {
					wordId: id,
					proposal: proposal('dorji', { cyrillic: ['Дорж'], names: ['person'], bearers: 1 })
				})
			)
		).toMatchObject({ code: 'unchanged' });
	});

	it('refuses anyone not signed in, not ready, blocked or unknown', async () => {
		const input = { proposal: proposal('aγula') };
		expect((await fails(openSuggestion(db, null, input))).code).toBe('forbidden');
		expect((await fails(openSuggestion(db, as(NEW), input))).code).toBe('forbidden');
		// The session thinks they are ready; the database knows they are not.
		expect((await fails(openSuggestion(db, as(NEW, { ready: true }), input))).code).toBe(
			'forbidden'
		);
		await db.prepare("UPDATE users SET blocked_at = 'now' WHERE id = ?").bind(CARL).run();
		expect(await fails(openSuggestion(db, as(CARL), input))).toEqual({
			code: 'forbidden',
			problems: ['blocked']
		});
		expect((await fails(openSuggestion(db, as(99), input))).code).toBe('forbidden');
		expect(await count(db, 'suggestions')).toBe(0);
		expect(await count(db, 'events')).toBe(0);
	});

	it('refuses a proposal that fails the checks or sets what it may not', async () => {
		const bad = await fails(
			openSuggestion(db, as(CARA), { proposal: proposal('aγula', { roman: 'ger' }) })
		);
		expect(bad).toEqual({ code: 'invalid', problems: ['roman does not spell bichig'] });
		for (const key of ['id', 'status', 'reviews', 'replacedBy']) {
			const out = await fails(
				openSuggestion(db, as(CARA), { proposal: { ...proposal('aγula'), [key]: 1 } })
			);
			expect(out.problems).toContain(`a proposal does not set ${key}`);
		}
		expect((await fails(openSuggestion(db, as(CARA), { proposal: 'aγula' }))).problems).toEqual([
			'not an object'
		]);
		const long = await fails(
			openSuggestion(db, as(CARA), { proposal: proposal('aγula'), evidence: 'x'.repeat(2001) })
		);
		expect(long).toEqual({ code: 'too-large', problems: ['evidence is over 2000 characters'] });
	});

	it('refuses a proposal over the size limits as too large, before anything is written', async () => {
		const many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
		const cases: [Record<string, unknown>, string][] = [
			[{ bichig: toScript('a'.repeat(201)) }, 'bichig is over 200 characters'],
			[{ roman: 'a'.repeat(251) }, 'roman is over 250 characters'],
			[{ cyrillic: ['у'.repeat(201)] }, 'cyrillic 1 is over 200 characters'],
			[{ cyrillic: many(41, (i) => 'уул' + 'а'.repeat(i)) }, 'over 40 Cyrillic forms'],
			[{ short: ['УИХ', 'У'.repeat(31)] }, 'short 2 is over 30 characters'],
			[{ short: many(11, (i) => 'У'.repeat(i + 1)) }, 'over 10 abbreviations'],
			[{ en: 'a'.repeat(201) }, 'en is over 200 characters'],
			[
				{ misspellings: many(33, (i) => ({ roman: 'a' + 'q'.repeat(i), bichig: 'x' })) },
				'over 32 misspellings'
			],
			[
				{ misspellings: [{ roman: 'aqula', bichig: toScript('a'.repeat(201)) }] },
				'misspelling 1 bichig is over 200 characters'
			],
			[{ pos: ['n'.repeat(33)] }, 'pos 1 is over 32 characters'],
			[{ kind: 'n'.repeat(33) }, 'kind is over 32 characters']
		];
		for (const [over, problem] of cases) {
			const out = await fails(
				openSuggestion(db, as(CARA), { proposal: { ...proposal('aγula'), ...over } })
			);
			expect(out, problem).toEqual({ code: 'too-large', problems: [problem] });
		}
		const comment = await fails(
			openSuggestion(db, as(CARA), { proposal: proposal('aγula'), comment: 'x'.repeat(2001) })
		);
		expect(comment.code).toBe('too-large');
		expect(await count(db, 'suggestions')).toBe(0);
		expect(await count(db, 'limits')).toBe(0);
	});

	it('limits how many suggestions a person opens in an hour', async () => {
		const now = '2026-12-01T10:20:00.000Z';
		await exhaust(db, 'suggest', CARA, now, 30);
		const out = await fails(openSuggestion(db, as(CARA), { proposal: proposal('aγula') }, at(now)));
		expect(out).toEqual({ code: 'limited', problems: ['too many (suggest) for now'] });
		expect(await count(db, 'suggestions')).toBe(0);
		expect(
			(await openSuggestion(db, as(CARL), { proposal: proposal('aγula') }, at(now))).actor
		).toBe(CARL);
		expect(
			(
				await openSuggestion(
					db,
					as(CARA),
					{ proposal: proposal('aγula') },
					at('2026-12-01T11:00:00.000Z')
				)
			).actor
		).toBe(CARA);
	});

	it('refuses what the rules across entries would refuse', async () => {
		await seed(db, word('ger'));
		const out = await fails(
			openSuggestion(db, as(CARA), {
				proposal: proposal('aγula', { misspellings: [{ roman: 'ger', bichig: toScript('ger') }] })
			})
		);
		expect(out).toEqual({ code: 'invalid', problems: ['misspelling ger is entry 1'] });
	});

	it('refuses an edit that changes nothing, comparing script, not romanization', async () => {
		const id = await seed(db, word('ger', { cyrillic: ['гэр'] }));
		const out = await fails(
			openSuggestion(db, as(CARA), { wordId: id, proposal: proposal('γer', { cyrillic: ['гэр'] }) })
		);
		expect(out.code).toBe('unchanged');
		expect(toScript('γer')).toBe(toScript('ger'));
	});

	it('takes the same words for a rejected entry: they ask to bring it back', async () => {
		const id = await seed(db, word('ger', { status: 'rejected', reviews: [review()] }));
		const s = await openSuggestion(db, as(CARA), { wordId: id, proposal: proposal('ger') });
		expect(s.state).toBe('open');
	});

	it('allows one undecided suggestion per person per entry, and per spelling for new ones', async () => {
		const id = await seed(db, word('aγula'));
		const edit = { wordId: id, proposal: proposal('aγula', { cyrillic: ['агуул'] }) };
		const first = await openSuggestion(db, as(CARA), edit);
		expect(await fails(openSuggestion(db, as(CARA), edit))).toEqual({
			code: 'duplicate',
			problems: [`suggestion ${first.id} on this entry is open`]
		});
		expect((await openSuggestion(db, as(CARL), edit)).state).toBe('open');
		await withdrawSuggestion(db, as(CARA), first.id);
		expect((await openSuggestion(db, as(CARA), edit)).state).toBe('open');

		await openSuggestion(db, as(CARA), { proposal: proposal('dalai') });
		expect(
			(await fails(openSuggestion(db, as(CARA), { proposal: proposal('dalai', { kind: 'form' }) })))
				.code
		).toBe('duplicate');
		await chainOk(db);
	});

	it('refuses an entry that does not exist', async () => {
		expect(
			await fails(openSuggestion(db, as(CARA), { wordId: 9, proposal: proposal('aγula') }))
		).toEqual({ code: 'not-found', problems: ['entry 9'] });
	});
});

describe('withdrawSuggestion', () => {
	it('lets the author withdraw an undecided suggestion, once, with an event', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		expect((await fails(withdrawSuggestion(db, as(CARL), s.id))).code).toBe('forbidden');
		expect((await fails(withdrawSuggestion(db, as(ED), s.id))).code).toBe('forbidden');
		const done = await withdrawSuggestion(db, as(CARA), s.id);
		expect(done.state).toBe('withdrawn');
		expect(await fails(withdrawSuggestion(db, as(CARA), s.id))).toEqual({
			code: 'state',
			problems: [`suggestion ${s.id} is withdrawn`]
		});
		expect((await eventsBySuggestion(db, s.id)).items.map((e) => e.type)).toEqual([
			'suggestion.withdraw',
			'suggestion.open'
		]);
		expect((await fails(withdrawSuggestion(db, as(CARA), 99))).code).toBe('not-found');
		await chainOk(db);
	});
});

describe('lists', () => {
	it('pages newest first by state, entry and person, with votes and comments', async () => {
		const id = await seed(db, word('aγula'));
		const a = await openSuggestion(db, as(CARA), { proposal: proposal('dalai') });
		const b = await openSuggestion(db, as(CARL), {
			wordId: id,
			proposal: proposal('aγula', { kind: 'form' })
		});
		const c = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { pos: ['noun'] })
		});
		await withdrawSuggestion(db, as(CARA), a.id);
		await vote(db, as(CARL), c.id, 1);
		await vote(db, as(REV), c.id, -1);
		await vote(db, as(ED), c.id, 1);
		const comment = await addComment(db, as(CARL), c.id, 'yes');
		await addComment(db, as(REV), c.id, 'spam');
		await hideComment(db, as(REV), comment.id + 1);

		const first = await listSuggestions(db, {}, { limit: 2 });
		expect(first.items.map((s) => s.id)).toEqual([c.id, b.id]);
		expect(first.items[0]).toMatchObject({ up: 2, down: 1, comments: 1 });
		const rest = await listSuggestions(db, {}, { limit: 2, before: first.next });
		expect(rest).toMatchObject({ items: [{ id: a.id, state: 'withdrawn' }], next: null });

		expect((await listSuggestions(db, { states: LIVE })).items.map((s) => s.id)).toEqual([
			c.id,
			b.id
		]);
		expect((await listSuggestions(db, { wordId: id })).items.map((s) => s.id)).toEqual([
			c.id,
			b.id
		]);
		expect((await suggestionsByPerson(db, CARA)).items.map((s) => s.id)).toEqual([c.id, a.id]);
		expect((await listSuggestions(db, { kind: 'new' })).items.map((s) => s.id)).toEqual([a.id]);
		expect((await listSuggestions(db, { states: [] })).items).toEqual([]);
	});
});

describe('getSuggestion', () => {
	it('shows the diff, the votes with the viewer’s own, comments and events', async () => {
		const id = await seed(db, word('aγula', { cyrillic: ['уул', 'агуул'] }));
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { cyrillic: ['агуул', 'ууд'], pos: ['noun'] })
		});
		await vote(db, as(CARL), s.id, -1);
		const c = await addComment(db, as(CARL), s.id, 'why?');
		await hideComment(db, as(REV), c.id);

		const view = await getSuggestion(db, as(CARL), s.id);
		expect(view.stale).toBe(false);
		expect(view.current).toBeNull();
		expect(view.was).toBe('unchecked');
		expect(view.votes).toEqual({ up: 0, down: 1, mine: -1 });
		expect(view.diff.find((d) => d.field === 'cyrillic')).toMatchObject({
			change: 'changed',
			added: ['ууд'],
			removed: ['уул']
		});
		expect(view.diff.find((d) => d.field === 'pos')).toMatchObject({
			change: 'added',
			after: ['noun']
		});
		expect(view.diff.find((d) => d.field === 'bichig')).toMatchObject({ change: 'same' });
		expect(view.comments).toEqual([
			{
				id: c.id,
				actor: CARL,
				body: null,
				hidden: true,
				hiddenBy: null,
				hiddenReason: null,
				createdAt: c.createdAt
			}
		]);
		expect(view.events.map((e) => e.type)).toEqual(['suggestion.open']);

		const reviewer = await getSuggestion(db, as(REV), s.id);
		expect(reviewer.comments[0]).toMatchObject({ body: 'why?', hiddenBy: REV });
		expect((await getSuggestion(db, null, s.id)).votes.mine).toBe(0);
	});

	it('is stale once the entry moves, and diffs against both versions', async () => {
		const id = await seed(db, word('aγula'));
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { cyrillic: ['агуул'] })
		});
		await changeEntry(db, {
			type: 'word.edit',
			actor: OWNER,
			id,
			doc: word('aγula', { cyrillic: ['уулс'] })
		});
		const view = await getSuggestion(db, null, s.id);
		expect(view.stale).toBe(true);
		expect(view.diff.find((d) => d.field === 'cyrillic')).toMatchObject({ removed: ['уул'] });
		expect(view.current?.find((d) => d.field === 'cyrillic')).toMatchObject({ removed: ['уулс'] });
		expect((await getEntry(db, id))?.version).toBe(2);
	});

	it('shows a stale one without what it could not mean to change', async () => {
		const id = await seed(db, person);
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('dorji', { cyrillic: ['Дорж', 'Доржи'], names: ['person'] })
		});
		const doc = { ...person, bearers: 94 };
		await changeEntry(db, { type: 'word.edit', actor: OWNER, id, doc });
		const view = await getSuggestion(db, null, s.id);
		const changed = view.current?.filter((d) => d.change !== 'same');
		expect(changed?.map((d) => d.field)).toEqual(['cyrillic']);
	});

	it('refuses a suggestion that does not exist', async () => {
		expect((await fails(getSuggestion(db, null, 5))).code).toBe('not-found');
	});
});

describe('diffProposal', () => {
	it('marks every field of a new entry added', () => {
		const d = diffProposal(null, proposal('ger'));
		expect(d.map((f) => [f.field, f.change])).toEqual([
			['lang', 'added'],
			['bichig', 'added'],
			['roman', 'added'],
			['cyrillic', 'added'],
			['kind', 'added']
		]);
	});

	it('calls two romanizations of one spelling the same, and finds list changes', () => {
		const m = (r: string) => ({ roman: r, bichig: toScript(r) });
		const d = diffProposal(
			proposal('ger', { misspellings: [m('ker')], unstableN: true }),
			proposal('γer', { misspellings: [m('gir')], cyrillic: ['уул'] })
		);
		expect(d.find((f) => f.field === 'roman')).toMatchObject({
			change: 'same',
			before: 'ger',
			after: 'γer'
		});
		expect(d.find((f) => f.field === 'misspellings')).toMatchObject({
			change: 'changed',
			added: [m('gir')],
			removed: [m('ker')]
		});
		expect(d.find((f) => f.field === 'unstableN')).toMatchObject({
			change: 'removed',
			before: true
		});
		expect(d.find((f) => f.field === 'cyrillic')).toMatchObject({ change: 'same' });
	});

	it('takes a reordering of the Cyrillic as a change: the first is the headword', () => {
		const d = diffProposal(
			proposal('ger', { cyrillic: ['а', 'б'] }),
			proposal('ger', { cyrillic: ['б', 'а'] })
		);
		expect(d.find((f) => f.field === 'cyrillic')).toMatchObject({
			change: 'changed',
			added: [],
			removed: []
		});
	});
});
