import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { limitUser } from '#lib/server/auth/limits.ts';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import {
	accept,
	addComment,
	getSuggestion,
	loadSuggestion,
	markProposed,
	openSuggestion,
	proposalOf,
	rejectEntry,
	type Proposal
} from '#lib/server/editorial/index.ts';
import {
	as,
	CARA,
	CARL,
	ED,
	EVE,
	NEW,
	OWNER,
	proposal,
	reset,
	REV,
	seed,
	word
} from '#lib/server/editorial/test/fixtures.ts';
import { act, dataOf, load, seedReal, type Answer } from '#lib/server/editorial/test/route.ts';
import { freshDb } from '#lib/server/test/db.ts';
import type { Locale } from '#lib/paraglide/runtime.js';
import { localize } from '#lib/shell/locale.ts';
import { RAW_INVISIBLE, renderIn } from '#lib/testing/render.ts';
import * as newPage from './new/+page.server.ts';
import NewPage from './new/+page.svelte';
import * as reviewPage from './review/+page.server.ts';
import ReviewPage from './review/+page.svelte';
import * as listPage from './suggestions/+page.server.ts';
import ListPage from './suggestions/+page.svelte';
import * as onePage from './suggestions/[n]/+page.server.ts';
import OnePage from './suggestions/[n]/+page.svelte';
import * as wordPage from './w/[id]/+page.server.ts';
import WordPage from './w/[id]/+page.svelte';
import * as splitPage from './w/[id]/split/+page.server.ts';
import SplitPage from './w/[id]/split/+page.svelte';
import * as suggestPage from './w/[id]/suggest/+page.server.ts';
import SuggestPage from './w/[id]/suggest/+page.svelte';

// Real entries: а/аа (two headwords, unchecked), авдаг (checked, three spellings), ийм (checked,
// with misspellings), цаас (unchecked, an unstable н).
const A = 1;
const ABDAG = 709;
const IIM = 3230;
const TSAAS = 45355;

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	await db.prepare('DELETE FROM limits').run();
	await seedReal(db, [A, ABDAG, IIM, TSAAS]);
});

const LOCALES: Locale[] = ['mn-Mong', 'mn-MN', 'en'];

async function base(id: number): Promise<Proposal> {
	const entry = await getEntry(db, id);
	return proposalOf(entry!.word);
}

/** CARA's suggestion on цаас: a second Cyrillic spelling. */
async function onTsaas(by = CARA) {
	const p = await base(TSAAS);
	return openSuggestion(db, as(by), {
		wordId: TSAAS,
		proposal: { ...p, cyrillic: ['цаас', 'цаасан'] },
		evidence: 'Seen in a 1957 school book.'
	});
}

const redirectTo = (a: Answer) => {
	if (a.kind !== 'redirect') throw new Error(`expected a redirect, got ${JSON.stringify(a)}`);
	return a.location;
};

const failed = (a: Answer) => {
	if (a.kind !== 'fail') throw new Error(`expected a refusal, got ${JSON.stringify(a)}`);
	return { status: a.status, errors: a.data.errors as Record<string, string> };
};

interface Datas {
	suggest: import('./w/[id]/suggest/$types').PageServerData;
	new: import('./new/$types').PageServerData;
	list: import('./suggestions/$types').PageServerData;
	one: import('./suggestions/[n]/$types').PageServerData;
	review: import('./review/$types').PageServerData;
	split: import('./w/[id]/split/$types').PageServerData;
}

function show(
	locale: Locale,
	Page: unknown,
	data: unknown,
	path: string,
	routeId: string,
	form: unknown = null
) {
	const { head, body } = renderIn(locale, Page as never, { data, form } as never, {
		path,
		routeId
	});
	expect(body).not.toMatch(RAW_INVISIBLE);
	expect(head).not.toMatch(RAW_INVISIBLE);
	return { head, body };
}

describe('/w/[id]/suggest', () => {
	const path = `/w/${TSAAS}/suggest`;
	const params = { id: String(TSAAS) };

	it('sends the signed-out to sign in, the unready to set up, and 404s an unknown entry', async () => {
		expect(redirectTo(await load(suggestPage, { db, path, params }))).toBe(
			`/en/signin?redirectTo=${encodeURIComponent(`/en${path}`)}`
		);
		expect(redirectTo(await load(suggestPage, { db, path, params, user: as(NEW) }))).toMatch(
			/^\/en\/account\/setup\?redirectTo=/
		);
		const none = await load(suggestPage, {
			db,
			path: '/w/99999/suggest',
			params: { id: '99999' },
			user: as(CARA)
		});
		expect(none).toEqual({ kind: 'error', status: 404 });
		const bad = await load(suggestPage, { db, path, params: { id: '01' }, user: as(CARA) });
		expect(bad).toEqual({ kind: 'error', status: 404 });
	});

	it('gives the entry as it is and a form that starts from it', async () => {
		const data = dataOf<Datas['suggest']>(
			await load(suggestPage, { db, path, params, user: as(CARA) })
		);
		expect(data.base).toMatchObject({ roman: 'čaγasu', cyrillic: ['цаас'], unstableN: true });
		expect(data.start).toMatchObject({ bichig: data.base.bichig, cyrillic: ['цаас'] });
		expect(data.open).toBeNull();
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);
	});

	it('takes a suggestion typed as romanization, without JavaScript, and links it after', async () => {
		const posted = await act(suggestPage, 'default', {
			db,
			path,
			params,
			user: as(CARA),
			form: {
				bichig: '',
				roman: 'čaγasu',
				cyrillic: ['цаас', ' Цаасан ', ''],
				kind: 'word',
				pos: '',
				unstableN: '1',
				misspellingRoman: ['', 'čaγas'],
				evidence: 'Seen in a 1957 school book.',
				comment: ''
			}
		});
		const location = redirectTo(posted);
		const n = Number(/^\/en\/suggestions\/(\d+)\?done=sent$/.exec(location)?.[1]);
		const s = await loadSuggestion(db, n);
		expect(s?.proposal).toMatchObject({
			bichig: toScript('čaγasu'),
			roman: 'čaγasu',
			cyrillic: ['цаас', 'цаасан'],
			misspellings: [{ bichig: toScript('čaγas'), roman: 'čaγas' }]
		});
		const again = dataOf<Datas['suggest']>(
			await load(suggestPage, { db, path, params, user: as(CARA) })
		);
		expect(again.open).toBe(n);
	});

	it('takes the script ScriptInput posts, and keeps the entry’s romanization for its own bichig', async () => {
		const ijm = await base(IIM);
		const posted = await act(suggestPage, 'default', {
			db,
			path: `/w/${IIM}/suggest`,
			params: { id: String(IIM) },
			user: as(CARL),
			form: {
				bichig: ijm.bichig,
				roman: 'something else',
				cyrillic: ['ийм', 'иймэрхүү'],
				kind: 'word',
				misspelling: ijm.misspellings!.map((m) => m.bichig),
				evidence: 'A newspaper.'
			}
		});
		const n = Number(/suggestions\/(\d+)/.exec(redirectTo(posted))?.[1]);
		expect((await loadSuggestion(db, n))?.proposal).toMatchObject({
			roman: 'eimü',
			misspellings: ijm.misspellings
		});
	});

	it('takes the fields of a name, and keeps those its form does not have', async () => {
		const place = await seed(db, word('bulγan', { cyrillic: ['Булган'], names: ['aimag'] }));
		const river = {
			names: ['soum' as const, 'river' as const],
			within: { river: [place] },
			short: ['ОС']
		};
		const id = await seed(db, word('orqun', { cyrillic: ['Орхон'], en: 'Orkhon', ...river }));
		const post = async (user: number, form: Record<string, string | string[]>) => {
			const call = { db, path: `/w/${id}/suggest`, params: { id: String(id) }, user: as(user) };
			const kept = { roman: 'orqun', kind: 'word', evidence: 'A map.' };
			return act(suggestPage, 'default', { ...call, form: { ...kept, ...form } });
		};
		const made = async (a: Promise<Answer>) =>
			(await loadSuggestion(db, Number(/suggestions\/(\d+)/.exec(redirectTo(await a))?.[1])))
				.proposal;

		const spellings = { cyrillic: ['Орхон', ' Орхон  гол '] };
		expect(await made(post(CARA, spellings))).toEqual({
			...proposal('orqun', { cyrillic: ['Орхон', 'Орхон гол'], en: 'Orkhon', ...river })
		});
		expect(
			await made(post(CARL, { cyrillic: ['Орхон'], names: 'river', en: "Orkhon's River" }))
		).toEqual({
			...proposal('orqun', { cyrillic: ['Орхон'], en: 'Orkhon’s River', names: ['river'] }),
			within: { river: [place] }
		});

		const wrong = { cyrillic: ['орхон'], names: 'river', short: ['1'], en: 'Орхон' };
		expect(failed(await post(REV, wrong)).errors).toEqual({
			cyrillic: 'proper',
			short: 'short',
			en: 'english'
		});
		expect(failed(await post(REV, { cyrillic: ['Орхон'], names: 'swamp' })).errors).toEqual({
			names: 'choose'
		});
	});

	it('puts each problem beside its field', async () => {
		const post = (form: Record<string, string | string[]>) =>
			act(suggestPage, 'default', { db, path, params, user: as(CARA), form });
		const empty = failed(await post({ roman: '', cyrillic: [''], kind: 'x', evidence: '' }));
		expect(empty).toEqual({
			status: 400,
			errors: { bichig: 'required', cyrillic: 'required', kind: 'choose', evidence: 'required' }
		});
		const unreadable = failed(
			await post({ roman: 'q!!', cyrillic: ['цаас'], kind: 'word', evidence: 'x' })
		);
		expect(unreadable.errors).toEqual({ bichig: 'unreadable' });
		const same = failed(
			await post({
				roman: 'čaγasu',
				cyrillic: ['цаас'],
				kind: 'word',
				unstableN: '1',
				evidence: 'x'
			})
		);
		expect(same.errors).toEqual({ form: 'unchanged' });
		const wrongScript = failed(
			await post({ bichig: 'abc', cyrillic: ['цаас'], kind: 'word', evidence: 'x' })
		);
		expect(wrongScript.errors.bichig).toBe('script');
	});

	it('refuses a second open suggestion on the entry, and past the hourly limit', async () => {
		await onTsaas();
		const form = { roman: 'čaγasun', cyrillic: ['цаасан'], kind: 'word', evidence: 'x' };
		expect(
			failed(await act(suggestPage, 'default', { db, path, params, user: as(CARA), form })).errors
		).toEqual({
			form: 'duplicate'
		});
		for (let i = 0; i < 30; i++) await limitUser(db, 'suggest', CARL);
		const limited = failed(
			await act(suggestPage, 'default', { db, path, params, user: as(CARL), form })
		);
		expect(limited).toEqual({ status: 429, errors: { form: 'rate' } });
	});

	it('renders in every language, the bichig in columns with Cyrillic beside it', async () => {
		const data = dataOf(await load(suggestPage, { db, path, params, user: as(CARA) }));
		const bichig = show('mn-Mong', SuggestPage, data, path, '/w/[id]/suggest');
		expect(bichig.body).toContain('lang="mn-Mong"');
		expect(bichig.body).toContain('цаас');
		// Without JavaScript, the spelling is typed as romanization.
		expect(bichig.body).toContain('name="roman"');
		expect(bichig.body).toContain('value="čaγasu"');
		expect(show('mn-MN', SuggestPage, data, path, '/w/[id]/suggest').body).toContain(
			'Хаана бичсэнийг харсан бэ?'
		);
		const en = show('en', SuggestPage, data, path, '/w/[id]/suggest');
		expect(en.body).toContain('Where have you seen it written?');
		expect(en.head).toContain('noindex');
	});

	it('links the open suggestion instead of a second form', async () => {
		const s = await onTsaas();
		const data = dataOf(await load(suggestPage, { db, path, params, user: as(CARA) }));
		const { body } = show('en', SuggestPage, data, path, '/w/[id]/suggest');
		expect(body).toContain(`href="/en/suggestions/${s.id}"`);
		expect(body).not.toContain('name="evidence"');
	});

	it('shows a refusal beside its field, keeping what was typed', async () => {
		const data = dataOf(await load(suggestPage, { db, path, params, user: as(CARA) }));
		const form = {
			values: {
				form: {
					bichig: '',
					roman: 'q!!',
					cyrillic: ['цаасан'],
					kind: 'word',
					pos: '',
					misspellings: [],
					unstableN: false
				},
				evidence: '',
				comment: 'kept'
			},
			errors: { bichig: 'unreadable', evidence: 'required' }
		};
		const { body } = show('en', SuggestPage, data, path, '/w/[id]/suggest', form);
		expect(body).toContain('value="q!!"');
		expect(body).toContain('value="цаасан"');
		expect(body).toContain('kept');
		expect(body).toMatch(/aria-invalid="true"/);
	});
});

describe('/new', () => {
	it('needs a ready person, and starts from the Cyrillic a search gives it', async () => {
		expect(redirectTo(await load(newPage, { db, path: '/new' }))).toMatch(/^\/en\/signin/);
		const data = dataOf<Datas['new']>(
			await load(newPage, { db, path: '/new?cyrillic=%20Шинэ', user: as(CARA) })
		);
		expect(data.start.cyrillic).toEqual(['шинэ']);
	});

	it('finds the entries a new word already is, by bichig or by Cyrillic', async () => {
		const checked = dataOf<{ duplicates: { id: number; same: string[] }[] }>(
			await act(newPage, 'check', {
				db,
				path: '/new',
				user: as(CARA),
				form: { roman: 'čaγasu', cyrillic: ['цаас'], kind: 'word' }
			})
		);
		expect(checked.duplicates).toEqual([
			expect.objectContaining({ id: TSAAS, same: ['bichig', 'cyrillic'] })
		]);
		const byCyrillic = dataOf<{ duplicates: { id: number; same: string[] }[] }>(
			await act(newPage, 'check', {
				db,
				path: '/new',
				user: as(CARA),
				form: { roman: 'abuγ', cyrillic: ['аа'], kind: 'word' }
			})
		);
		expect(byCyrillic.duplicates.map((d) => [d.id, d.same])).toEqual([[A, ['cyrillic']]]);
	});

	it('takes a new word, and gives back the entries it may be when it refuses', async () => {
		const posted = await act(newPage, 'send', {
			db,
			path: '/mn/new',
			locale: 'mn-MN',
			user: as(CARA),
			form: { roman: 'sinekü', cyrillic: ['шинэхэн'], kind: 'word', evidence: 'Heard and read.' }
		});
		expect(redirectTo(posted)).toMatch(/^\/mn\/suggestions\/\d+\?done=sent$/);
		const r = await act(newPage, 'send', {
			db,
			path: '/new',
			user: as(CARL),
			form: { roman: 'čaγasu', cyrillic: ['цаас'], kind: 'word', evidence: '' }
		});
		expect(failed(r).errors).toEqual({ evidence: 'required' });
		expect(r.kind === 'fail' && r.data.duplicates).toEqual([
			expect.objectContaining({ id: TSAAS })
		]);
	});

	it('renders in every language, with the entries it may be and a way from Cyrillic', async () => {
		const data = dataOf(await load(newPage, { db, path: '/new', user: as(CARA) }));
		const form = {
			checked: true,
			duplicates: [
				{
					id: TSAAS,
					bichig: toScript('čaγasu'),
					roman: 'čaγasu',
					cyrillic: ['цаас'],
					status: 'unchecked',
					same: ['bichig']
				}
			]
		};
		for (const locale of LOCALES) {
			const { body } = show(locale, NewPage, data, '/new', '/new', form);
			expect(body).toContain(`/w/${TSAAS}`);
			expect(body).toContain('formaction="?/check"');
			expect(body).toContain('action="?/send"');
		}
		expect(show('en', NewPage, data, '/new', '/new').body).toContain('Write from Cyrillic');
		expect(show('mn-Mong', NewPage, data, '/new', '/new', form).body).toContain('цаас');
	});
});

describe('/suggestions', () => {
	beforeEach(async () => {
		const a = await onTsaas();
		await markProposed(db, as(REV), a.id, {});
		await openSuggestion(db, as(CARL), {
			wordId: A,
			proposal: { ...(await base(A)), cyrillic: ['а'] },
			evidence: 'x'
		});
	});

	it('lists a tab, filtered by entry and person, and lets the signed-out copy be cached', async () => {
		const open = await load(listPage, { db, path: '/suggestions' });
		const data = dataOf<Datas['list']>(open);
		expect(data.tab).toBe('open');
		expect(data.items.map((s) => s.wordId)).toEqual([A]);
		expect(data.people[CARL]).toBeDefined();
		expect(open.kind === 'data' && open.headers['cache-control']).toMatch(/^public/);
		const proposed = dataOf<Datas['list']>(
			await load(listPage, { db, path: '/suggestions?tab=proposed' })
		);
		expect(proposed.items.map((s) => s.wordId)).toEqual([TSAAS]);
		const byPerson = dataOf<Datas['list']>(
			await load(listPage, { db, path: `/suggestions?tab=proposed&person=${CARL}` })
		);
		expect(byPerson.items).toEqual([]);
		const byEntry = dataOf<Datas['list']>(
			await load(listPage, { db, path: `/suggestions?entry=${A}&tab=nonsense` })
		);
		expect(byEntry.tab).toBe('open');
		expect(byEntry.items).toHaveLength(1);
		const mine = await load(listPage, { db, path: '/suggestions', user: as(CARA) });
		expect(mine.kind === 'data' && mine.headers['cache-control']).toBe('private, no-cache');
	});

	it('pages from the newest', async () => {
		for (const [roman, cyrillic] of [
			['qara', 'хар'],
			['čaγan', 'цагаан'],
			['sira', 'шар']
		]) {
			await openSuggestion(db, as(CARA), {
				proposal: proposal(roman, { cyrillic: [cyrillic] }),
				evidence: 'x'
			});
		}
		const first = dataOf<Datas['list']>(await load(listPage, { db, path: '/suggestions' }));
		expect(first.items).toHaveLength(4);
		expect(first.next).toBeNull();
		const older = dataOf<Datas['list']>(
			await load(listPage, { db, path: `/suggestions?before=${first.items[1].id}` })
		);
		expect(older.items.map((s) => s.id)).toEqual(first.items.slice(2).map((s) => s.id));
	});

	it('renders in every language, with tabs, a named filter and an empty state', async () => {
		const data = dataOf(await load(listPage, { db, path: '/suggestions' }));
		const bichig = show('mn-Mong', ListPage, data, '/suggestions', '/suggestions');
		expect(bichig.body).toContain('aria-current="page"');
		expect(bichig.body).toMatch(/class="headword[^>]*>а</);
		expect(show('mn-MN', ListPage, data, '/suggestions', '/suggestions').body).toContain('Санал');
		const en = show('en', ListPage, data, '/suggestions', '/suggestions');
		expect(en.body).not.toContain('name="entry"');
		expect(en.body).toContain('href="/en/suggestions?tab=decided"');
		const byEntry = dataOf(await load(listPage, { db, path: `/suggestions?entry=${A}` }));
		const narrowed = show('en', ListPage, byEntry, '/suggestions', '/suggestions').body;
		expect(narrowed).toContain('Suggestions on this word');
		expect(narrowed).toContain(`href="/en/w/${A}"`);
		expect(narrowed).toContain('href="/en/suggestions"');
		const none = dataOf(await load(listPage, { db, path: '/suggestions?tab=decided' }));
		expect(show('en', ListPage, none, '/suggestions', '/suggestions').body).toContain(
			'No suggestions here'
		);
	});
});

describe('/suggestions/[n]', () => {
	const at = (n: number) => ({ path: `/suggestions/${n}`, params: { n: String(n) } });
	const may = async (n: number, user: ReturnType<typeof as> | null) =>
		dataOf<Datas['one']>(await load(onePage, { db, ...at(n), user })).may;

	it('shows the change, the evidence, the votes and who may do what, by role', async () => {
		const s = await onTsaas();
		const data = dataOf<Datas['one']>(await load(onePage, { db, ...at(s.id) }));
		expect(data.view.diff.filter((d) => d.change !== 'same')).toEqual([
			expect.objectContaining({ field: 'cyrillic', added: ['цаасан'], removed: [] })
		]);
		expect(data.view.suggestion.evidence).toContain('1957');
		expect(data.people[CARA]).toBeDefined();
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);

		expect(await may(s.id, null)).toMatchObject({ vote: false, comment: false, accept: false });
		expect(await may(s.id, as(CARA))).toMatchObject({ vote: false, withdraw: true, reject: false });
		expect(await may(s.id, as(CARL))).toMatchObject({
			vote: true,
			withdraw: false,
			propose: false
		});
		expect(await may(s.id, as(REV))).toMatchObject({
			propose: true,
			reject: true,
			accept: false,
			hide: true
		});
		expect(await may(s.id, as(ED))).toMatchObject({ accept: true, reject: true, agree: false });
		expect((await load(onePage, { db, ...at(999) })).kind).toBe('error');
	});

	it('takes votes from others, never on one’s own, and takes one back', async () => {
		const s = await onTsaas();
		const vote = (user: number, value: string) =>
			act(onePage, 'vote', { db, ...at(s.id), user: as(user), form: { value } });
		expect(redirectTo(await vote(CARL, '1'))).toBe(`/en/suggestions/${s.id}`);
		expect(failed(await vote(CARA, '1')).status).toBe(403);
		expect(failed(await vote(CARL, '7')).errors).toEqual({ form: 'invalid' });
		let view = await getSuggestion(db, as(CARL), s.id);
		expect(view.votes).toEqual({ up: 1, down: 0, mine: 1 });
		await vote(CARL, '0');
		view = await getSuggestion(db, as(CARL), s.id);
		expect(view.votes).toEqual({ up: 0, down: 0, mine: 0 });
		expect(
			redirectTo(await act(onePage, 'vote', { db, ...at(s.id), form: { value: '1' } }))
		).toMatch(/^\/en\/signin/);
	});

	it('takes comments, which reviewers hide with a reason and show again', async () => {
		const s = await onTsaas();
		expect(
			redirectTo(
				await act(onePage, 'comment', {
					db,
					...at(s.id),
					user: as(CARL),
					form: { body: 'Also in 1960.' }
				})
			)
		).toBe(`/en/suggestions/${s.id}`);
		expect(
			failed(
				await act(onePage, 'comment', { db, ...at(s.id), user: as(CARL), form: { body: ' ' } })
			).errors
		).toEqual({
			comment: 'required'
		});
		const [c] = (await getSuggestion(db, as(REV), s.id)).comments;
		const hide = (user: number, form: Record<string, string>) =>
			act(onePage, 'hide', {
				db,
				...at(s.id),
				user: as(user),
				form: { comment: String(c.id), ...form }
			});
		expect(await hide(CARL, { reason: 'no' })).toEqual({ kind: 'error', status: 403 });
		expect(failed(await hide(REV, { reason: '' })).errors).toEqual({ words: 'required' });
		await hide(REV, { reason: 'Off topic.' });
		const seen = (await getSuggestion(db, as(REV), s.id)).comments[0];
		expect(seen).toMatchObject({ hidden: true, hiddenReason: 'Off topic.', body: 'Also in 1960.' });
		const public_ = (await getSuggestion(db, null, s.id)).comments[0];
		expect(public_).toMatchObject({ hidden: true, body: null, hiddenReason: null });
		await hide(REV, { hidden: '0' });
		expect((await getSuggestion(db, null, s.id)).comments[0].hidden).toBe(false);
		expect((await getSuggestion(db, as(REV), s.id)).comments[0].hiddenReason).toBeNull();
	});

	it('stops comments past the hourly limit', async () => {
		const s = await onTsaas();
		for (let i = 0; i < 30; i++) await limitUser(db, 'comment', CARL);
		const r = await act(onePage, 'comment', {
			db,
			...at(s.id),
			user: as(CARL),
			form: { body: 'One more.' }
		});
		expect(failed(r)).toEqual({ status: 429, errors: { form: 'rate' } });
	});

	it('lets the author withdraw, once confirmed', async () => {
		const s = await onTsaas();
		const withdraw = (form: Record<string, string>, user = CARA) =>
			act(onePage, 'withdraw', { db, ...at(s.id), user: as(user), form });
		expect(failed(await withdraw({})).errors).toEqual({ confirm: 'confirm' });
		expect(failed(await withdraw({ confirm: '1' }, CARL)).status).toBe(403);
		expect(redirectTo(await withdraw({ confirm: '1' }))).toBe(
			`/en/suggestions/${s.id}?done=withdrawn`
		);
		expect((await loadSuggestion(db, s.id))?.state).toBe('withdrawn');
	});

	it('lets a reviewer mark it proposed or reject it as spam, but not decide', async () => {
		const s = await onTsaas();
		const r = (name: string, form: Record<string, string>, user = REV) =>
			act(onePage, name, { db, ...at(s.id), user: as(user), form });
		expect(failed(await r('reject', { code: 'incorrect', words: '', confirm: '1' })).status).toBe(
			403
		);
		expect(await r('accept', { confirm: '1' })).toEqual({
			kind: 'error',
			status: 403
		});
		expect(failed(await r('propose', { confirm: '1' }, CARL)).status).toBe(403);
		expect(redirectTo(await r('propose', { confirm: '1', words: 'Good evidence.' }))).toBe(
			`/en/suggestions/${s.id}?done=proposed`
		);
		expect(failed(await r('reject', { code: 'nonsense', confirm: '1' })).errors).toEqual({
			code: 'choose'
		});
		expect(failed(await r('reject', { code: 'other', confirm: '1' })).errors).toEqual({
			words: 'other'
		});
		expect(redirectTo(await r('reject', { code: 'spam', confirm: '1' }))).toBe(
			`/en/suggestions/${s.id}?done=rejected`
		);
		expect(await loadSuggestion(db, s.id)).toMatchObject({ state: 'rejected', reasonCode: 'spam' });
	});

	it('asks an editor for a fresh passkey before a decision', async () => {
		const s = await onTsaas();
		const stale = as(ED, { passkeyFresh: false });
		const r = await act(onePage, 'accept', {
			db,
			...at(s.id),
			user: stale,
			form: { confirm: '1' }
		});
		expect(redirectTo(r)).toBe(
			`/en/account?passkey=1&redirectTo=${encodeURIComponent(`/en/suggestions/${s.id}`)}`
		);
		const data = dataOf<Datas['one']>(await load(onePage, { db, ...at(s.id), user: stale }));
		expect(data.may.accept).toBe(true);
		expect(data.passkeyFresh).toBe(false);
		const { body } = show('en', OnePage, data, `/suggestions/${s.id}`, '/suggestions/[n]');
		expect(body).toContain('href="/en/account?passkey=1&amp;redirectTo=');
		expect(body).not.toContain('action="?/accept"');
		expect(body).not.toContain('action="?/propose"');
		expect(body).not.toContain('Pass to the editors');
	});

	it('gives an editor a way to agree and one to turn it down, each asking for its own box', async () => {
		const s = await onTsaas();
		const data = dataOf<Datas['one']>(await load(onePage, { db, ...at(s.id), user: as(ED) }));
		const { body } = show('en', OnePage, data, `/suggestions/${s.id}`, '/suggestions/[n]');
		expect(body.match(/name="confirm"/g)).toHaveLength(2);
		expect(body).toContain('action="?/accept"');
		expect(body).toContain('action="?/reject"');
		expect(body).not.toContain('action="?/propose"');
		expect(body).toContain('A reviewer checks the evidence');
		expect(body).not.toMatch(/#\d+/);
	});

	it('changes an entry nobody has confirmed when one editor accepts, and so confirms it', async () => {
		const s = await onTsaas();
		const r = await act(onePage, 'accept', {
			db,
			...at(s.id),
			user: as(ED),
			form: { confirm: '1', words: '' }
		});
		expect(redirectTo(r)).toBe(`/en/suggestions/${s.id}?done=accepted`);
		expect((await getEntry(db, TSAAS))?.word).toMatchObject({
			cyrillic: ['цаас', 'цаасан'],
			status: 'checked',
			reviews: [{ by: ED }]
		});
	});

	it('waits for a second editor on an entry another confirmed, who must be someone else', async () => {
		const p = await base(IIM);
		const s = await openSuggestion(db, as(CARA), {
			wordId: IIM,
			proposal: { ...p, cyrillic: ['ийм', 'иймэрхүү'] },
			evidence: 'x'
		});
		const decide = (name: string, user: number, form: Record<string, string> = {}) =>
			act(onePage, name, { db, ...at(s.id), user: as(user), form: { confirm: '1', ...form } });
		expect(redirectTo(await decide('accept', ED))).toBe(`/en/suggestions/${s.id}?done=pending`);
		expect((await getEntry(db, IIM))?.word.cyrillic).toEqual(['ийм']);
		const first = dataOf<Datas['one']>(await load(onePage, { db, ...at(s.id), user: as(ED) }));
		expect(first).toMatchObject({ firstEditor: true, may: { agree: false } });
		expect(failed(await decide('agree', ED)).errors).toEqual({ form: 'sameEditor' });
		const second = dataOf<Datas['one']>(await load(onePage, { db, ...at(s.id), user: as(EVE) }));
		expect(second.may.agree).toBe(true);
		expect(redirectTo(await decide('agree', EVE, { words: 'Agreed.' }))).toBe(
			`/en/suggestions/${s.id}?done=accepted`
		);
		expect((await getEntry(db, IIM))?.word.cyrillic).toEqual(['ийм', 'иймэрхүү']);
		expect(await loadSuggestion(db, s.id)).toMatchObject({
			state: 'accepted',
			decidedBy: ED,
			secondBy: EVE
		});
	});

	it('shows a stale suggestion against both, and accepts it only against the entry as it is now', async () => {
		const s = await onTsaas();
		const entry = (await getEntry(db, TSAAS))!;
		await changeEntry(db, {
			type: 'word.edit',
			actor: OWNER,
			id: TSAAS,
			doc: { ...entry.word, pos: ['noun'] },
			expectedVersion: entry.version
		});
		const data = dataOf<Datas['one']>(await load(onePage, { db, ...at(s.id), user: as(ED) }));
		expect(data.view.stale).toBe(true);
		expect(data.view.current?.map((d) => d.field)).toContain('pos');
		const { body } = show('en', OnePage, data, `/suggestions/${s.id}`, '/suggestions/[n]');
		expect(body).toContain('Against the entry as it is now');
		expect(body).toContain(`name="version" value="${entry.version + 1}"`);
		const blind = await act(onePage, 'accept', {
			db,
			...at(s.id),
			user: as(ED),
			form: { confirm: '1' }
		});
		expect(failed(blind)).toEqual({ status: 409, errors: { form: 'stale' } });
		const seen = await act(onePage, 'accept', {
			db,
			...at(s.id),
			user: as(ED),
			form: { confirm: '1', version: String(entry.version + 1) }
		});
		expect(redirectTo(seen)).toMatch(/done=accepted$/);
	});

	it('renders in every language: diff, votes, comments, decision and events', async () => {
		const s = await onTsaas();
		await addComment(db, as(CARL), s.id, 'Also in 1960.');
		await accept(db, as(ED), s.id, { words: 'Well shown.' });
		const data = dataOf(await load(onePage, { db, ...at(s.id), user: as(CARL) }));
		const bichig = show('mn-Mong', OnePage, data, `/suggestions/${s.id}`, '/suggestions/[n]');
		expect(bichig.body).toContain('цаасан');
		expect(bichig.body).toContain('lang="mn-Mong"');
		expect(bichig.body).toContain('Also in 1960.');
		expect(show('mn-MN', OnePage, data, `/suggestions/${s.id}`, '/suggestions/[n]').body).toContain(
			'Well shown.'
		);
		const en = show('en', OnePage, data, `/suggestions/${s.id}`, '/suggestions/[n]');
		expect(en.body).toContain('name="body"');
		expect(en.body).toContain('href="/en/log/');
		expect(en.head).toContain(`/en/suggestions/${s.id}`);
	});
});

describe('/review', () => {
	it('is for reviewers and up', async () => {
		expect(redirectTo(await load(reviewPage, { db, path: '/review' }))).toMatch(/^\/en\/signin/);
		expect(await load(reviewPage, { db, path: '/review', user: as(CARA) })).toEqual({
			kind: 'error',
			status: 403
		});
		expect((await load(reviewPage, { db, path: '/review', user: as(REV) })).kind).toBe('data');
	});

	it('counts each part, and leaves out of “pending” what the viewer accepted', async () => {
		await onTsaas();
		const p = await base(IIM);
		const s = await openSuggestion(db, as(CARL), {
			wordId: IIM,
			proposal: { ...p, pos: ['pronoun'] },
			evidence: 'x'
		});
		await accept(db, as(ED), s.id);
		const ed = dataOf<Datas['review']>(
			await load(reviewPage, { db, path: '/review?tab=pending', user: as(ED) })
		);
		expect(ed.counts).toEqual({ open: 1, proposed: 0, pending: 0, split: 1 });
		expect(ed).toMatchObject({ queue: [], at: null, suggestion: null, entry: null });
		const eve = dataOf<Datas['review']>(
			await load(reviewPage, { db, path: '/review?tab=pending', user: as(EVE) })
		);
		expect(eve.counts.pending).toBe(1);
		expect(eve.queue.map((one) => one.id)).toEqual([s.id]);
		const split = dataOf<Datas['review']>(
			await load(reviewPage, { db, path: '/review?tab=split', user: as(REV) })
		);
		expect(split.queue.map((one) => one.id)).toEqual([A]);
		expect(split).toMatchObject({ at: A, suggestion: null, entry: { one: { word: { id: A } } } });
		expect(split.editor).toBe(false);
	});

	/** Two that wait: the newest, and the one after it. */
	async function two() {
		const older = await onTsaas();
		const newer = await openSuggestion(db, as(CARL), {
			wordId: ABDAG,
			proposal: { ...(await base(ABDAG)), pos: ['noun'] },
			evidence: 'x'
		});
		return [newer.id, older.id];
	}

	it('shows one at a time: the one asked for, or the first that waits', async () => {
		const [first, second] = await two();
		const at = async (query: string) =>
			dataOf<Datas['review']>(
				await load(reviewPage, { db, path: `/review${query}`, user: as(REV) })
			);
		const data = await at('');
		expect(data).toMatchObject({ at: first, queue: [{ id: first }, { id: second }], next: null });
		expect(data.suggestion?.offer).toMatchObject({ editor: false, may: { propose: true } });
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);
		expect((await at(`?at=${second}`)).suggestion?.view.suggestion.id).toBe(second);
		expect((await at('?at=999')).at).toBe(first);
	});

	it('decides the one it shows, and goes on to the one after it', async () => {
		const [first, second] = await two();
		const reject = (form: Record<string, string>, user = REV) =>
			act(reviewPage, 'reject', { db, path: '/review', user: as(user), form });
		const one = { n: String(first), next: String(second), code: 'spam' };
		expect(await reject({ code: 'spam', confirm: '1' })).toEqual({ kind: 'error', status: 404 });
		const unread = await reject(one);
		expect(failed(unread).errors).toEqual({ confirm: 'confirm' });
		expect(unread).toMatchObject({ data: { action: 'reject', n: first } });
		expect(failed(await reject({ ...one, confirm: '1' }, CARA)).status).toBe(403);
		expect(redirectTo(await reject({ ...one, confirm: '1' }))).toBe(
			`/en/review?at=${second}&done=rejected`
		);
		expect((await loadSuggestion(db, first))?.state).toBe('rejected');
		const last = await act(reviewPage, 'propose', {
			db,
			path: '/review?tab=open&before=99',
			user: as(REV),
			form: { n: String(second), confirm: '1' }
		});
		// Nothing stands after it: from its place on.
		expect(redirectTo(last)).toBe(`/en/review?before=99&at=${second}&done=proposed`);
	});

	it('goes on to the one after when the one asked for is seen to, or to the first', async () => {
		const [first, second] = await two();
		const at = async (n: number) =>
			dataOf<Datas['review']>(
				await load(reviewPage, { db, path: `/review?at=${n}`, user: as(REV) })
			).at;
		expect(await at(second)).toBe(second);
		await markProposed(db, as(REV), first);
		expect(await at(first)).toBe(second);
		const third = await openSuggestion(db, as(CARL), {
			wordId: IIM,
			proposal: { ...(await base(IIM)), pos: ['pronoun'] },
			evidence: 'x'
		});
		await markProposed(db, as(REV), second);
		expect(await at(second)).toBe(third.id);
	});

	it('says why it was refused beside the one it is about, and on top of any other', async () => {
		const [first, second] = await two();
		const data = dataOf(await load(reviewPage, { db, path: '/review', user: as(REV) }));
		const page = (form: unknown) => show('en', ReviewPage, data, '/review', '/review', form).body;
		const asked = page({ action: 'reject', n: first, errors: { code: 'choose' } });
		expect(asked).toMatch(/<details[^>]* open/);
		const late = page({ action: 'reject', n: second, errors: { form: 'state' } });
		expect(late).not.toMatch(/<details[^>]* open/);
		expect(late).toContain('role="alert"');
	});

	describe('the entries nobody has checked', () => {
		const queue = async (query: string, user = as(ED)) =>
			dataOf<Datas['review']>(await load(reviewPage, { db, path: `/review?tab=${query}`, user }));
		const confirm = (form: Record<string, string>, user = as(ED), query = '?tab=unchecked') =>
			act(reviewPage, 'confirm', { db, path: `/review${query}`, user, form });

		/** Two more words that wait, in the order of the script before and after цаас. */
		const more = async () => [
			await seed(db, word('aqa', { cyrillic: ['ах'] })),
			await seed(db, word('yamun', { cyrillic: ['яам'] }))
		];

		it('wait for an editor in a part of their own, which a reviewer has not', async () => {
			const [first, last] = await more();
			const data = await queue('unchecked');
			expect(data).toMatchObject({ tab: 'unchecked', set: 'words', at: first, back: null });
			expect(data.queue.map((one) => one.id)).toEqual([first, TSAAS, last]);
			expect(data.entry).toMatchObject({
				one: { word: { id: first }, version: 1 },
				upcoming: { word: { id: TSAAS } },
				today: 0,
				passkeyHref: null
			});
			expect(JSON.parse(JSON.stringify(data))).toEqual(data);
			expect((await queue('unchecked', as(REV))).tab).toBe('open');
			const { body } = show('en', ReviewPage, await queue('open', as(REV)), '/review', '/review');
			expect(body).not.toContain('tab=unchecked');
		});

		it('open at the one asked for, a set at its first, and else after the last confirmed', async () => {
			const [first, last] = await more();
			const bat = await seed(db, word('batu', { cyrillic: ['Бат'], names: ['person'] }));
			expect(await queue(`unchecked&at=${last}`)).toMatchObject({ at: last, back: TSAAS });
			expect(await queue('unchecked&set=people')).toMatchObject({ set: 'people', at: bat });
			await confirm({ n: String(TSAAS), version: '1' });
			expect(await queue('unchecked')).toMatchObject({ at: last, back: first });
			expect(await queue('unchecked&set=words')).toMatchObject({ at: first, back: null });
			expect(await queue('unchecked&set=names')).toMatchObject({
				at: null,
				queue: [],
				entry: null
			});
			expect((await queue('unchecked')).entry?.today).toBe(1);
		});

		it('stay once they are confirmed, and no other comes up until it is asked for', async () => {
			const [first, last] = await more();
			const r = await confirm({ n: String(first), version: '1' });
			expect(redirectTo(r)).toBe(`/en/review?tab=unchecked&at=${first}`);
			expect((await getEntry(db, first))?.word).toMatchObject({
				status: 'checked',
				reviews: [{ by: ED, basis: 'reviewed' }]
			});
			const data = await queue(`unchecked&at=${first}`);
			expect(data).toMatchObject({
				at: first,
				entry: { one: { word: { id: first } }, settled: true, upcoming: { word: { id: TSAAS } } }
			});
			for (const locale of LOCALES) {
				const { body } = show(locale, ReviewPage, data, '/review', '/review');
				// It says so, with nothing there that confirms a word and one way on.
				expect(body).toMatch(/<p class="settled[^>]*role="status">[\s\S]*?(Шалгасан|Checked)/);
				expect(body).not.toContain('/confirm"');
				expect(body.match(new RegExp(`at=${TSAAS}\\b`, 'g'))).toHaveLength(1);
				expect(body).toContain(`at=${TSAAS}" rel="next"`);
				expect(body).not.toContain(`at=${last}`);
			}
			// Asked for, the next waits like any other.
			expect(await queue(`unchecked&at=${TSAAS}`)).toMatchObject({
				at: TSAAS,
				entry: { settled: false, upcoming: { word: { id: last } } }
			});
			// Of the last there is no way on.
			await confirm({ n: String(TSAAS), version: '1' });
			await confirm({ n: String(last), version: '1' });
			const end = await queue(`unchecked&at=${last}`);
			expect(end).toMatchObject({ at: last, queue: [], entry: { settled: true, upcoming: null } });
			expect(show('en', ReviewPage, end, '/review', '/review').body).not.toContain('rel="next"');
		});

		it('stay when somebody else has confirmed them meanwhile, and say so', async () => {
			const [first] = await more();
			await confirm({ n: String(first), version: '1' }, as(EVE));
			const late = await confirm({ n: String(first), version: '1' });
			expect(failed(late)).toEqual({ status: 409, errors: { form: 'stale' } });
			const data = await queue(`unchecked&at=${first}`);
			expect(data).toMatchObject({ at: first, entry: { settled: true } });
			const form = late.kind === 'fail' ? late.data : null;
			const { body } = show('en', ReviewPage, data, '/review', '/review', form);
			expect(body).toMatch(/class="dock[\s\S]*role="alert"[\s\S]*Checked/);
			expect(body).not.toContain('/confirm"');
			// One that was found wrong stays too, so that a second press is about no other.
			const id = TSAAS;
			await rejectEntry(db, as(EVE), id, { reason: 'r', version: 1 });
			const again = await confirm({ n: String(id), version: '1' });
			const wrong = await queue(`unchecked&at=${id}`);
			expect(wrong).toMatchObject({ at: id, entry: { settled: true } });
			const answer = again.kind === 'fail' ? again.data : null;
			const shown = show('en', ReviewPage, wrong, '/review', '/review', answer).body;
			expect(shown).toMatch(/class="dock[\s\S]*role="alert"[\s\S]*Rejected/);
			expect(shown).not.toContain('/confirm"');
		});

		it('are not said to be confirmed until they are', async () => {
			const [first] = await more();
			for (const at of [first, 99999, 'x']) {
				const data = await queue(`unchecked&at=${at}`);
				expect(data.entry?.settled, String(at)).toBe(false);
				expect(data.entry?.one.word.status).toBe('unchecked');
			}
		});

		it('are confirmed by an editor with a fresh passkey, as they were read', async () => {
			const one = { n: String(TSAAS), version: '1' };
			expect(await confirm(one, as(REV))).toEqual({ kind: 'error', status: 403 });
			expect(redirectTo(await confirm(one, as(ED, { passkeyFresh: false })))).toMatch(
				/^\/en\/account\?passkey=1&redirectTo=/
			);
			expect(failed(await confirm({ n: one.n }))).toEqual({
				status: 400,
				errors: { form: 'invalid' }
			});
			const word = (await getEntry(db, TSAAS))!.word;
			await changeEntry(db, {
				type: 'word.edit',
				actor: OWNER,
				id: TSAAS,
				doc: { ...word, pos: ['noun'] }
			});
			const late = await confirm(one);
			expect(failed(late)).toEqual({ status: 409, errors: { form: 'stale' } });
			expect((await getEntry(db, TSAAS))?.word.status).toBe('unchecked');
			// It says so beside the word, which it shows as it is now.
			const { body } = show(
				'en',
				ReviewPage,
				await queue(`unchecked&at=${TSAAS}`),
				'/review',
				'/review',
				late.kind === 'fail' ? late.data : null
			);
			expect(body).toContain('role="alert"');
			expect(body).toContain('name="version" value="2"');
		});

		it('show the word with what can be done, in every language and without JavaScript', async () => {
			const [first, last] = await more();
			const data = await queue(`unchecked&at=${TSAAS}`);
			for (const locale of LOCALES) {
				const { body } = show(locale, ReviewPage, data, '/review', '/review');
				const to = (at: number) => `${localize('/review', locale)}?tab=unchecked&amp;at=${at}`;
				expect(body).toContain(`action="?tab=unchecked&amp;at=${TSAAS}&amp;/confirm"`);
				expect(body).toContain(`name="n" value="${TSAAS}"`);
				expect(body).toContain(`href="${to(first)}" rel="prev"`);
				expect(body).toContain(`href="${to(last)}" rel="next"`);
				// Its editor comes back here.
				const back = encodeURIComponent(`${localize('/review', locale)}?tab=unchecked&at=${TSAAS}`);
				expect(body).toContain(`/admin/entry/${TSAAS}?redirectTo=${back}"`);
				expect(body).toContain('tab=unchecked&amp;set=people');
			}
			const tired = await queue('unchecked', as(ED, { passkeyFresh: false }));
			const { body } = show('en', ReviewPage, tired, '/review', '/review');
			expect(body).not.toContain('/confirm"');
			expect(body).toMatch(/href="\/en\/account\?passkey=1&amp;redirectTo=/);
		});

		it('that may be several words are confirmed as one, or split, in theirs', async () => {
			const data = await queue('split');
			expect(data).toMatchObject({ set: null, back: null, entry: { upcoming: null } });
			const { body } = show('en', ReviewPage, data, '/review', '/review');
			expect(body).toContain(`action="?tab=split&amp;at=${A}&amp;/confirm"`);
			expect(body).toContain(`/w/${A}/split`);
			const r = await confirm({ n: String(A), version: '1' }, as(ED), '?tab=split');
			expect(redirectTo(r)).toBe(`/en/review?tab=split&at=${A}`);
			expect(await queue('split')).toMatchObject({ queue: [], counts: { split: 0 } });
			// After the oldest of them there is no other, though a newer one still waits.
			const newer = await seed(db, word('ebüge', { cyrillic: ['өвөг', 'өвөө'] }));
			const end = await queue(`split&at=${A}`);
			expect(end).toMatchObject({ at: A, entry: { settled: true, upcoming: null } });
			const last = show('en', ReviewPage, end, '/review', '/review').body;
			expect(last).not.toContain('rel="next"');
			expect(last).toContain(`at=${newer}" rel="prev"`);
			// A reviewer, who confirms nothing, is shown where to suggest a change.
			const seen = await queue('split', as(REV));
			expect(show('en', ReviewPage, seen, '/review', '/review').body).not.toContain('/confirm"');
		});
	});

	it('renders in every language, with what can be done and the way to the next', async () => {
		const [first, second] = await two();
		const data = dataOf(await load(reviewPage, { db, path: '/review', user: as(ED) }));
		for (const locale of LOCALES) {
			const { body } = show(locale, ReviewPage, data, '/review', '/review');
			expect(body).toContain(`/suggestions/${first}#comments`);
			expect(body).toContain(`action="?at=${first}&amp;/accept"`);
			expect(body).toContain(`action="?at=${first}&amp;/reject"`);
			expect(body).toContain(`name="n" value="${first}"`);
			expect(body).toContain(`name="next" value="${second}"`);
		}
		expect(show('en', ReviewPage, data, '/review', '/review').body).toMatch(
			new RegExp(`href="/en/review\\?at=${second}" rel="next"`)
		);
		const split = dataOf(await load(reviewPage, { db, path: '/review?tab=split', user: as(ED) }));
		expect(show('mn-Mong', ReviewPage, split, '/review', '/review').body).toContain(
			`/w/${A}/split`
		);
		const empty = dataOf(
			await load(reviewPage, { db, path: '/review?tab=proposed', user: as(ED) })
		);
		expect(show('en', ReviewPage, empty, '/review', '/review').body).toContain(
			'Nothing waits here'
		);
	});
});

describe('vouching on /w/[id]', () => {
	const at = (id: number, query = '') => ({ path: `/w/${id}${query}`, params: { id: String(id) } });
	const confirm = (
		id: number,
		form: Record<string, string>,
		{ user = as(ED), query = '' }: { user?: ReturnType<typeof as> | null; query?: string } = {}
	) => act(wordPage, 'confirm', { db, ...at(id, query), user, form });
	const reviewsOf = async (id: number) => (await getEntry(db, id))?.word.reviews;

	it('confirms that word and stays on it, in the tab it was done in', async () => {
		const r = await confirm(TSAAS, { version: '1' });
		expect(redirectTo(r)).toBe(`/en/w/${TSAAS}`);
		expect((await getEntry(db, TSAAS))?.word).toMatchObject({
			status: 'checked',
			reviews: [{ by: ED, basis: 'reviewed' }]
		});
		expect(await reviewsOf(A)).toBeUndefined();
		const data = dataOf(await load(wordPage, { db, ...at(TSAAS), user: as(ED) }));
		for (const locale of LOCALES) {
			const props = { ...data, user: as(ED) };
			const { body } = show(locale, WordPage, props, `/w/${TSAAS}`, '/w/[id]');
			// It is said, with nothing there to press again and nothing that leads to another.
			expect(body).not.toContain('/confirm"');
			expect(body).not.toContain(localize('/review', locale));
			expect(body).toMatch(/Редактор шалгаж баталсан|An editor checked it and confirmed it/);
		}
		const spelling = await confirm(A, { version: '1' }, { query: '?tab=spelling' });
		expect(redirectTo(spelling)).toBe(`/en/w/${A}?tab=spelling`);
	});

	it('is an editor’s, with a fresh passkey', async () => {
		const one = { version: '1' };
		for (const user of [as(REV), as(CARA)])
			expect(await confirm(TSAAS, one, { user })).toEqual({ kind: 'error', status: 403 });
		expect(redirectTo(await confirm(TSAAS, one, { user: null }))).toMatch(/^\/en\/signin\?/);
		expect(
			redirectTo(await confirm(TSAAS, one, { user: as(ED, { passkeyFresh: false }) }))
		).toMatch(/^\/en\/account\?passkey=1&redirectTo=%2Fen%2Fw%2F45355$/);
		expect(await reviewsOf(TSAAS)).toBeUndefined();
	});

	it('is once an editor, and of the word as it was read', async () => {
		expect(failed(await confirm(TSAAS, {}))).toEqual({ status: 400, errors: { form: 'invalid' } });
		expect(failed(await confirm(TSAAS, { version: '9' }))).toEqual({
			status: 409,
			errors: { form: 'stale' }
		});
		expect(await reviewsOf(TSAAS)).toBeUndefined();
		await confirm(TSAAS, { version: '1' });
		// A second press, before the page has come back, does nothing more.
		for (const [version, form] of [
			['1', 'stale'],
			['2', 'unchanged']
		]) {
			expect(failed(await confirm(TSAAS, { version })).errors).toEqual({ form });
			expect(await reviewsOf(TSAAS)).toHaveLength(1);
		}
	});

	it('is of an entry there is, which was not found wrong', async () => {
		expect(failed(await confirm(99999, { version: '1' })).status).toBe(404);
		const { word } = (await getEntry(db, TSAAS))!;
		const reviews = [{ by: OWNER, date: '2026-11-28', basis: 'reviewed' as const }];
		await changeEntry(db, {
			type: 'word.edit',
			actor: OWNER,
			id: TSAAS,
			doc: { ...word, status: 'rejected', reviews }
		});
		expect(failed(await confirm(TSAAS, { version: '2' })).errors).toEqual({ form: 'state' });
	});
});

describe('/w/[id]/split', () => {
	const at = (id: number) => ({ path: `/w/${id}/split`, params: { id: String(id) } });

	it('is for editors with a fresh passkey', async () => {
		expect(await load(splitPage, { db, ...at(A), user: as(REV) })).toEqual({
			kind: 'error',
			status: 403
		});
		expect(
			redirectTo(await load(splitPage, { db, ...at(A), user: as(ED, { passkeyFresh: false }) }))
		).toMatch(/^\/en\/account\?passkey=1&redirectTo=/);
		const data = dataOf<Datas['split']>(await load(splitPage, { db, ...at(A), user: as(ED) }));
		expect(data).toMatchObject({ splittable: true, second: false, status: 'unchecked' });
		const one = dataOf<Datas['split']>(await load(splitPage, { db, ...at(TSAAS), user: as(ED) }));
		expect(one.splittable).toBe(false);
	});

	it('previews both entries without JavaScript, and splits an entry nobody else confirmed at once', async () => {
		const preview = dataOf<{ parts: { keep: Proposal; into: Proposal } }>(
			await act(splitPage, 'preview', {
				db,
				...at(A),
				user: as(ED),
				form: { move: ['аа'], kind: 'word' }
			})
		);
		expect(preview.parts.keep.cyrillic).toEqual(['а']);
		expect(preview.parts.into.cyrillic).toEqual(['аа']);
		const r = await act(splitPage, 'split', {
			db,
			...at(A),
			user: as(ED),
			form: {
				move: ['аа'],
				kind: 'word',
				reason: 'Two words.',
				confirm: '1',
				version: '1'
			}
		});
		const into = Number(/^\/en\/w\/1\/split\?done=split&into=(\d+)$/.exec(redirectTo(r))?.[1]);
		expect((await getEntry(db, A))?.word).toMatchObject({ cyrillic: ['а'], status: 'checked' });
		expect((await getEntry(db, into))?.word).toMatchObject({
			cyrillic: ['аа'],
			status: 'checked'
		});
	});

	it('wants something to move, something to stay, a reason and a confirmation', async () => {
		const post = (form: Record<string, string | string[]>) =>
			act(splitPage, 'split', { db, ...at(A), user: as(ED), form: { kind: 'word', ...form } });
		expect(failed(await post({})).errors).toEqual({
			parts: 'emptyPart',
			words: 'required',
			confirm: 'confirm'
		});
		expect(failed(await post({ move: ['а', 'аа'], reason: 'x', confirm: '1' })).errors).toEqual({
			parts: 'emptyPart'
		});
		const stale = failed(await post({ move: ['аа'], reason: 'x', confirm: '1', version: '9' }));
		expect(stale).toEqual({ status: 409, errors: { form: 'stale' } });
	});

	it('says of what moves why else the parts’ Cyrillic was refused', async () => {
		await seed(db, word('ab-a', { cyrillic: ['аа'], variantOf: A }));
		const form = { move: ['аа'], kind: 'word', reason: 'Two words.', confirm: '1' };
		const r = failed(await act(splitPage, 'split', { db, ...at(A), user: as(ED), form }));
		expect(r.errors.parts).toBe('variant');
	});

	it('waits for a second editor on an entry another confirmed', async () => {
		const r = await act(splitPage, 'split', {
			db,
			...at(ABDAG),
			user: as(ED),
			form: {
				move: ['авдаггүй'],
				kind: 'form',
				reason: 'The negative is its own word.',
				confirm: '1'
			}
		});
		const n = Number(/^\/en\/suggestions\/(\d+)\?done=pending$/.exec(redirectTo(r))?.[1]);
		expect((await getEntry(db, ABDAG))?.word.cyrillic).toHaveLength(3);
		const agreed = await act(onePage, 'agree', {
			db,
			path: `/suggestions/${n}`,
			params: { n: String(n) },
			user: as(EVE),
			form: { confirm: '1' }
		});
		expect(redirectTo(agreed)).toMatch(/done=accepted$/);
		expect((await getEntry(db, ABDAG))?.word.cyrillic).toEqual(['авдаг', 'авдагаас']);
	});

	it('renders in every language, with both entries', async () => {
		const data = dataOf(await load(splitPage, { db, ...at(ABDAG), user: as(ED) }));
		for (const locale of LOCALES) {
			const { body } = show(locale, SplitPage, data, `/w/${ABDAG}/split`, '/w/[id]/split', {
				pick: { move: ['авдаггүй'], moveMisspellings: [], kind: 'form', pos: '' }
			});
			expect(body).toContain('авдаггүй');
			expect(body).toContain('name="move"');
			expect(body).toContain('action="?/split"');
		}
		expect(show('en', SplitPage, data, `/w/${ABDAG}/split`, '/w/[id]/split').body).toContain(
			'waits for a second editor'
		);
	});
});
