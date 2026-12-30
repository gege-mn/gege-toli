import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { toScript } from '#lib/bichig/roman.ts';
import { FIRST_OWN, type Sense } from '#lib/definitions.ts';
import { fieldOf, senseForms, type MeaningErrors, type SenseForm } from '#lib/editorial/meaning.ts';
import type { Locale } from '#lib/paraglide/runtime.js';
import { definitionsOf } from '#lib/server/definitions.ts';
import {
	changeDefinition,
	loadSuggestion,
	openDefinitionSuggestion,
	rejectEntry
} from '#lib/server/editorial/index.ts';
import { as, CARA, CARL, ED, reset } from '#lib/server/editorial/test/fixtures.ts';
import { act, dataOf, load, seedReal, type Answer } from '#lib/server/editorial/test/route.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { putDefinitions } from '#lib/server/test/words.ts';
import type { SessionUser } from '#lib/session.ts';
import { localize } from '#lib/shell/locale.ts';
import { RAW_INVISIBLE, renderIn, skippedHeading } from '#lib/testing/render.ts';
import * as meaningPage from './+page.server.ts';
import Page from './+page.svelte';

type Data = import('./$types').PageServerData;
type Form = Record<string, string | string[]>;

const IIM = 3230;
const TSAAS = 45355;
const HOW = 'My grandmother says it so.';

/** ийм with a sense of ninety-four set phrases, as the longest of the real ones has, and another. */
const SENSES: Sense[] = [
	{
		text: 'энэ мэт',
		tags: ['яриа', 'шилжсэн'],
		examples: ['ийм юм', 'ийм хүн'],
		phrases: Array.from({ length: 94 }, (_, i) => ({
			text: `ийм хэлц${i + 1}`,
			...(i % 3 > 0 && { meaning: `тайлбар${i + 1}` }),
			...(i % 3 > 1 && { examples: [`жишээ${i + 1}`, `өөр жишээ${i + 1}`] })
		}))
	},
	{ text: 'ийм учраас' }
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	for (const table of ['limits', 'definition_versions', 'definitions'])
		await db.prepare(`DELETE FROM ${table}`).run();
	await seedReal(db, [IIM, TSAAS]);
	await putDefinitions(db, [
		{ n: 1, cyrillic: ['ийм'], words: [IIM, TSAAS], senses: SENSES },
		{ n: 2, cyrillic: ['цаас'], words: [TSAAS], senses: [{ text: 'бичих материал' }] }
	]);
});

const editor = as(ED, { passkeyFresh: true });
const pathOf = (id: number, n?: number) => `/w/${id}/meaning${n === undefined ? '' : `?n=${n}`}`;
const open = (id: number, n?: number, user: SessionUser | null = as(CARA)) =>
	load(meaningPage, { db, path: pathOf(id, n), params: { id: String(id) }, user });
const post = (action: string, id: number, n: number | undefined, form: Form, user = as(CARA)) =>
	act(meaningPage, action, { db, path: pathOf(id, n), params: { id: String(id) }, user, form });

const show = (locale: Locale, data: Data, form: unknown = null) =>
	renderIn(locale, Page, { data, form } as never, {
		path: localize(pathOf(data.id, data.n ?? undefined), locale),
		routeId: '/w/[id]/meaning'
	}).body;

const failed = (a: Answer) => {
	if (a.kind !== 'fail') throw new Error(`expected a refusal, got ${JSON.stringify(a)}`);
	return a.data as {
		errors: MeaningErrors;
		values: { senses: SenseForm[]; why: string };
		repeats?: Record<string, number>;
		version?: number;
	};
};
const wentTo = (a: Answer) => {
	if (a.kind !== 'redirect') throw new Error(`expected a redirect, got ${JSON.stringify(a)}`);
	return a.location;
};

const unescaped = (text: string) =>
	text.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&amp;', '&');
const attribute = (tag: string, name: string) => {
	const [, value] = new RegExp(`\\s${name}="([^"]*)"`).exec(tag) ?? [];
	return value === undefined ? undefined : unescaped(value);
};

/** What a browser without JavaScript posts from the page's form to it, all fields as they stand. */
function fieldsOf(body: string, action: string): Form {
	const form = [...body.matchAll(/<form [\s\S]*?<\/form>/g)].find(([html]) =>
		attribute(html, 'action')?.startsWith(`?/${action}`)
	);
	if (!form) throw new Error(`no form posts to ${action}`);
	const posted: Record<string, string[]> = {};
	for (const [tag, , , inner] of form[0].matchAll(
		/<(input|textarea)(\s[^>]*?)\/?>(?:([^<]*)<\/textarea>)?/g
	)) {
		const name = attribute(tag, 'name');
		if (!name || (/type="checkbox"/.test(tag) && !/\schecked/.test(tag))) continue;
		const value = tag.startsWith('<textarea') ? unescaped(inner ?? '') : attribute(tag, 'value');
		(posted[name] ??= []).push(value ?? '');
	}
	return posted;
}

describe('the form of a meaning', () => {
	it('is for whoever may suggest, of an entry and a meaning of it that there are', async () => {
		expect(wentTo(await open(IIM, 1, null))).toContain('/en/signin?redirectTo=');
		for (const [id, n] of [[99999], [IIM, 9], [IIM, 2]] as const)
			expect(await open(id, n)).toMatchObject({ kind: 'error', status: 404 });
		const wrong = {
			db,
			path: `/w/${IIM}/meaning?n=x`,
			params: { id: String(IIM) },
			user: as(CARA)
		};
		expect(await load(meaningPage, wrong)).toMatchObject({ kind: 'error', status: 404 });
	});

	it('has all of a long meaning in it, and posts it back whole without JavaScript', async () => {
		const data = dataOf<Data>(await open(IIM, 1));
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const body = show(locale, data);
			expect(body).not.toMatch(RAW_INVISIBLE);
			expect(skippedHeading(body), locale).toBeNull();
			const posted = fieldsOf(body, 'suggest');
			expect(posted[fieldOf('text', 0, 93)], locale).toEqual(['ийм хэлц94']);
			// As it stands it is what is there already.
			const same = failed(await post('suggest', IIM, 1, { ...posted, why: HOW }));
			expect(same.errors, locale).toEqual({ form: 'unchanged' });
			expect(same.values.senses).toEqual(senseForms(SENSES));
		}
	});

	it('sends a change with all that was not touched, against the version looked at', async () => {
		const posted = fieldsOf(show('en', dataOf<Data>(await open(IIM, 1))), 'suggest');
		const form = { ...posted, [fieldOf('meaning', 0, 40)]: 'шинэ тайлбар', why: HOW };
		const to = wentTo(await post('suggest', IIM, 1, form));
		expect(to).toMatch(/^\/en\/suggestions\/\d+\?done=sent$/);
		const made = await loadSuggestion(db, Number(/\d+/.exec(to)![0]));
		const senses = structuredClone(SENSES);
		senses[0].phrases![40].meaning = 'шинэ тайлбар';
		expect(made).toMatchObject({
			kind: 'definition',
			wordId: IIM,
			baseVersion: 1,
			evidence: HOW,
			proposal: { n: 1, senses }
		});
		// It waits: the person is led to it, and is asked for no second.
		const body = show('en', dataOf<Data>(await open(IIM, 1)));
		expect(body).toContain(`href="/en/suggestions/${made.id}"`);
		expect(body).not.toContain('<form');
	});

	it('gets its rows arranged without JavaScript, and keeps what was typed', async () => {
		const body = show('en', dataOf<Data>(await open(IIM, 1)));
		const posted = { ...fieldsOf(body, 'suggest'), [fieldOf('text', 1)]: 'тиймээс', why: HOW };
		expect(body).toContain('formaction="?/arrange&amp;n=1#s0-text"');
		const arranged = async (order: string) => {
			const a = await post('arrange', IIM, 1, { ...posted, do: order });
			const given = dataOf<{ values: { senses: SenseForm[]; why: string }; version: number }>(a);
			expect(given.version).toBe(1);
			return given.values;
		};
		const up = await arranged('sense-up-1');
		expect(up.why).toBe(HOW);
		expect(up.senses.map(({ text }) => text)).toEqual(['тиймээс', 'энэ мэт']);
		expect(up.senses[1].phrases).toHaveLength(94);
		expect((await arranged('sense-add')).senses).toHaveLength(3);
		expect((await arranged('phrase-out-0-3')).senses[0].phrases[3].text).toBe('ийм хэлц5');
		expect((await arranged('phrase-add-1')).senses[1].phrases).toHaveLength(1);
		// The page comes back with them so.
		const again = show('en', dataOf<Data>(await open(IIM, 1)), { values: up });
		expect(fieldsOf(again, 'suggest')[fieldOf('text', 0)]).toEqual(['тиймээс']);
		// Enter in a field sends the form: its first button is not one of these.
		expect(/<button[^>]*>/.exec(again.slice(again.indexOf('<form')))![0]).not.toContain(
			'formaction'
		);
	});

	it('says at each field what is wrong with it, and that it needs to know how', async () => {
		const form = {
			[fieldOf('text', 0)]: toScript('eimü'),
			[fieldOf('meaning', 0, 0)]: 'тайлбар',
			why: ' '
		};
		const { errors, values } = failed(await post('suggest', TSAAS, undefined, form));
		expect(errors).toEqual({
			[fieldOf('text', 0)]: 'inCyrillic',
			[fieldOf('text', 0, 0)]: 'required',
			why: 'required'
		});
		const body = show('en', dataOf<Data>(await open(TSAAS)), { values, errors });
		expect(body.match(/aria-invalid="true"/g)).toHaveLength(3);
		expect(body).toContain(`>${toScript('eimü')}</textarea>`);
		// An empty form takes nothing out.
		const empty = failed(await post('suggest', IIM, 1, { version: '1', why: HOW }));
		expect(empty.errors).toEqual({ [fieldOf('text', 0)]: 'required' });
	});

	it('refuses to leave a sense that said something with its phrases alone', async () => {
		const posted = fieldsOf(show('en', dataOf<Data>(await open(IIM, 1))), 'suggest');
		const form = { ...posted, [fieldOf('text', 0)]: '', why: HOW };
		expect(failed(await post('suggest', IIM, 1, form)).errors).toEqual({
			[fieldOf('text', 0)]: 'required'
		});
	});

	it('goes on from the version it was made of, until it is said that there is a newer', async () => {
		const posted = fieldsOf(show('en', dataOf<Data>(await open(IIM, 1))), 'suggest');
		await changeDefinition(db, editor, {
			wordId: IIM,
			proposal: { n: 1, senses: [SENSES[0], { text: 'тийм учраас' }] },
			version: 1,
			reason: 'Theirs'
		});
		const data = dataOf<Data>(await open(IIM, 1));
		expect(data.version).toBe(2);
		const again = (form: unknown) => fieldsOf(show('en', data, form), 'suggest');
		const arranged = dataOf(await post('arrange', IIM, 1, { ...posted, do: 'sense-add' }));
		expect(again(arranged).version).toEqual(['1']);
		const wrong = failed(await post('suggest', IIM, 1, { ...posted, why: '' }));
		expect(again(wrong).version).toEqual(['1']);
		const stale = failed(await post('suggest', IIM, 1, { ...again(wrong), why: HOW }));
		expect(stale.errors).toEqual({ form: 'stale' });
		expect(again(stale).version).toEqual(['2']);
		expect(again(stale)[fieldOf('text', 1)]).toEqual(['ийм учраас']);

		const out = (form: unknown) => fieldsOf(show('en', data, form), 'out').version;
		const nothing = failed(await post('out', IIM, 1, { version: '1', reason: '' }));
		expect(out(nothing)).toEqual(['1']);
		const late = failed(await post('out', IIM, 1, { version: '1', reason: HOW }));
		expect(late).toMatchObject({ code: 'stale' });
		expect(out(late)).toEqual(['2']);
	});

	it('keeps what was typed where the person has suggested one already', async () => {
		const form = { [fieldOf('text', 0)]: 'мөнгө', why: HOW };
		wentTo(await post('suggest', TSAAS, undefined, form));
		const second = { ...form, [fieldOf('text', 0)]: 'боодлын материал' };
		const refused = failed(await post('suggest', TSAAS, undefined, second));
		expect(refused.errors).toEqual({ form: 'duplicate' });
		const data = dataOf<Data>(await open(TSAAS));
		expect(show('en', data)).not.toContain('<form');
		const body = show('en', data, refused);
		expect(fieldsOf(body, 'suggest')).toMatchObject({
			[fieldOf('text', 0)]: ['боодлын материал'],
			why: [HOW]
		});
		expect(body).toContain(`href="/en/suggestions/${data.open}"`);
	});

	it('tells a screen reader which sense and which phrase a thing is of', async () => {
		const senses: Sense[] = [
			{ text: 'энэ мэт', phrases: [{ text: 'ийм юм' }, { text: 'ийм хүн' }] },
			{ text: 'ийм учраас', phrases: [{ text: 'ийм учир' }] }
		];
		await putDefinitions(db, [{ n: 3, cyrillic: ['ийм'], words: [IIM], senses }]);
		const data = dataOf<Data>(await open(IIM, 3));
		const says = {
			en: ['Meaning', 'Phrase', 'Move up', 'Move down', 'Remove'],
			'mn-MN': ['Утга', 'Хэллэг', 'Дээш зөөх', 'Доош зөөх', 'Хасах'],
			'mn-Mong': ['Утга', 'Хэллэг', 'Дээш зөөх', 'Доош зөөх', 'Хасах']
		};
		for (const [locale, [meaning, phrase, up, down, remove]] of Object.entries(says)) {
			const body = show(locale as Locale, data);
			const read = (tag: string) =>
				[...body.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))]
					.map(([, inner]) =>
						inner
							.replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g, '')
							.replace(/<[^>]*>/g, '')
							.replace(/\s+/g, ' ')
							.trim()
					)
					.filter((name) => name.startsWith(meaning));
			expect(read('h2').slice(0, 2), locale).toEqual([`${meaning} 1`, `${meaning} 2`]);
			const names = [...body.matchAll(/<button[^>]* aria-label="([^"]*)"/g)].map(
				([, name]) => name
			);
			expect(names, locale).toEqual([
				...[1, 2].flatMap((sense) => [
					`${up}: ${meaning} ${sense}`,
					`${down}: ${meaning} ${sense}`,
					`${remove}: ${meaning} ${sense}`,
					...(sense === 1 ? [1, 2] : [1]).map(
						(n) => `${remove}: ${meaning} ${sense}, ${phrase} ${n}`
					)
				])
			]);
			expect(body, locale).toContain(`aria-label="${meaning} 2, ${phrase} 1"`);
		}
		// Where it is the only one it has no number.
		const alone = show('en', dataOf<Data>(await open(TSAAS, 2)));
		expect(alone).not.toMatch(/Meaning\s*(<[^>]*>)?\s*1/);
	});

	it('refuses, at its sense, what toli.query.mn says already as somebody’s own', async () => {
		const form = {
			[fieldOf('text', 0)]: '',
			[fieldOf('text', 1)]: 'сонины цаас',
			[fieldOf('text', 2)]: 'Бичих материал.',
			why: HOW
		};
		const refused = failed(await post('suggest', TSAAS, undefined, form));
		expect(refused.errors).toEqual({ [fieldOf('text', 2)]: 'repeats' });
		// The one it repeats can have been taken out, and then only this leads to it.
		await changeDefinition(db, editor, {
			wordId: TSAAS,
			proposal: { n: 2, senses: [] },
			version: 1,
			reason: 'Wrong'
		});
		const again = failed(await post('suggest', TSAAS, undefined, form));
		expect(again.repeats).toEqual({ [fieldOf('text', 2)]: 2 });
		const data = dataOf<Data>(await open(TSAAS));
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const)
			expect(show(locale, data, again).match(/href="[^"]*\/meaning\?n=[^"]*"/g), locale).toEqual([
				`href="${localize(`/w/${TSAAS}/meaning?n=2`, locale)}"`
			]);
		expect(await open(TSAAS, 2)).toMatchObject({ kind: 'data' });
	});

	it('refuses, at its sense, what toli.query.mn says of another word in so many words', async () => {
		await putDefinitions(db, [
			{ n: 3, cyrillic: ['ийм'], words: [IIM], senses: [{ text: 'энэ мэт байдалтай болох' }] }
		]);
		const refused = failed(
			await post('suggest', TSAAS, undefined, {
				[fieldOf('text', 0)]: 'мөнгө',
				[fieldOf('text', 1)]: 'Энэ мэт байдалтай болох.',
				why: HOW
			})
		);
		expect(refused.errors).toEqual({ [fieldOf('text', 1)]: 'copied' });
		const body = show('en', dataOf<Data>(await open(TSAAS)), refused);
		expect(body).toContain('A meaning of another word says exactly this.');
		expect(body).not.toContain('/meaning?n=');
	});

	it('says under which licence it is given', async () => {
		const added = show('en', dataOf<Data>(await open(TSAAS)));
		expect(added).toMatch(/licence:[\s\S]{0,200}CC BY 4\.0/);
		const licence = (body: string) => /<a[^>]*rel="license"[^>]*>([^<]*)</.exec(body)?.[1];
		expect(licence(added)).toBe('CC BY 4.0');
		expect(licence(show('en', dataOf<Data>(await open(TSAAS, 2))))).toBe('CC BY-NC-SA 3.0');
		await changeDefinition(db, editor, {
			wordId: TSAAS,
			proposal: { senses: [{ text: 'мөнгө' }] },
			reason: 'New'
		});
		expect(licence(show('en', dataOf<Data>(await open(TSAAS, FIRST_OWN))))).toBe('CC BY 4.0');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const)
			expect(show(locale, dataOf<Data>(await open(TSAAS)))).toContain(
				`href="${localize('/policy', locale)}#meanings"`
			);
	});

	it('names the other entries that show the same meaning', async () => {
		const shared = show('en', dataOf<Data>(await open(IIM, 1)));
		expect(shared).toMatch(new RegExp(`href="/en/w/${TSAAS}"[^>]*>[\\s\\S]*?цаас`));
		expect(show('en', dataOf<Data>(await open(TSAAS, 2)))).not.toContain(`href="/en/w/${IIM}"`);
	});

	it('adds nothing to a word that is rejected', async () => {
		await rejectEntry(db, editor, TSAAS, { version: 1, reason: 'Not a word' });
		const data = dataOf<Data>(await open(TSAAS));
		expect(data.closed).toBe(true);
		expect(show('en', data)).not.toContain('<form');
		expect(dataOf<Data>(await open(TSAAS, 2)).closed).toBe(false);
	});
});

describe('an editor', () => {
	it('changes a meaning at once, with a reason', async () => {
		const body = show('en', dataOf<Data>(await open(IIM, 1, editor)));
		const posted = fieldsOf(body, 'change');
		expect(body).not.toContain('action="?/suggest');
		const form = { ...posted, [fieldOf('text', 1)]: 'тиймээс' };
		expect(failed(await post('change', IIM, 1, { ...form, why: '' }, editor)).errors).toEqual({
			why: 'required'
		});
		expect(wentTo(await post('change', IIM, 1, { ...form, why: 'Plainer' }, editor))).toBe(
			`/en/w/${IIM}`
		);
		const [now] = await definitionsOf(db, IIM);
		expect(now).toMatchObject({ n: 1, version: 2, writers: [ED] });
		expect(now.senses).toEqual([SENSES[0], { text: 'тиймээс' }]);
		// Read before that, another change is refused, with what was typed kept.
		const late = failed(await post('change', IIM, 1, { ...form, why: 'Mine' }, editor));
		expect(late.errors).toEqual({ form: 'stale' });
		expect(late.values.why).toBe('Mine');
	});

	it('gives a reason that does not say the meaning over, since the log has it', async () => {
		const long = 'модны эслэгээр хийсэн бичих материал';
		const data = dataOf<Data>(await open(TSAAS, 2, editor));
		const refused = failed(
			await post(
				'change',
				TSAAS,
				2,
				{ version: '1', [fieldOf('text', 0)]: long, why: `Now it says: ${long}` },
				editor
			)
		);
		expect(refused.errors).toEqual({ why: 'quotes' });
		expect(show('en', data, refused)).toMatch(
			/id="[^"]*-error"[^>]*>[\s\S]{0,400}Give the reason without copying the meaning\./
		);
		await changeDefinition(db, editor, {
			wordId: TSAAS,
			proposal: { n: 2, senses: [{ text: long }] },
			version: 1,
			reason: 'Fuller'
		});
		const out = failed(
			await post('out', TSAAS, 2, { version: '2', reason: `Not ${long}` }, editor)
		);
		const body = show('en', dataOf<Data>(await open(TSAAS, 2, editor)), out);
		expect(body).toContain('Give the reason without copying the meaning.');
		expect(body).toContain(`>Not ${long}</textarea>`);
	});

	it('is asked for a passkey first, and may suggest without', async () => {
		const stale = as(ED, { passkeyFresh: false });
		const body = show('en', dataOf<Data>(await open(IIM, 1, stale)));
		expect(body).toContain('/en/account?passkey=1&amp;redirectTo=');
		expect(body).toContain('action="?/suggest&amp;n=1"');
		const a = await post('change', IIM, 1, { version: '1' }, stale);
		expect(wentTo(a)).toContain('/en/account?passkey=1');
		expect(await post('change', IIM, 1, { version: '1' })).toMatchObject({
			kind: 'error',
			status: 403
		});
	});

	it('takes a meaning out, and it can be put back', async () => {
		const out = fieldsOf(show('en', dataOf<Data>(await open(TSAAS, 2, editor))), 'out');
		expect(await post('out', TSAAS, 2, out, editor)).toMatchObject({
			kind: 'fail',
			data: { form: 'out', code: 'invalid' }
		});
		expect(wentTo(await post('out', TSAAS, 2, { ...out, reason: 'Wrong' }, editor))).toBe(
			`/en/w/${TSAAS}`
		);
		expect((await definitionsOf(db, TSAAS)).map(({ n }) => n)).toEqual([1]);
		const data = dataOf<Data>(await open(TSAAS, 2, editor));
		const body = show('en', data);
		expect(body).not.toContain('action="?/out');
		const form = { ...fieldsOf(body, 'change'), [fieldOf('text', 0)]: 'бичих материал' };
		wentTo(await post('change', TSAAS, 2, { ...form, why: 'Right after all' }, editor));
		expect((await definitionsOf(db, TSAAS)).map(({ n }) => n)).toEqual([1, 2]);
	});
});

it('lets anybody else suggest that a meaning be taken out', async () => {
	const out = fieldsOf(show('en', dataOf<Data>(await open(TSAAS, 2))), 'out');
	const to = wentTo(await post('out', TSAAS, 2, { ...out, reason: 'Nobody says so' }));
	const made = await loadSuggestion(db, Number(/\d+/.exec(to)![0]));
	expect(made).toMatchObject({ evidence: 'Nobody says so', proposal: { n: 2, senses: [] } });
	expect(await definitionsOf(db, TSAAS)).toHaveLength(2);
	// One of another person's does not stand in the way.
	expect(dataOf<Data>(await open(TSAAS, 2, as(CARL))).open).toBeNull();
	await openDefinitionSuggestion(db, as(CARL), {
		wordId: TSAAS,
		proposal: { n: 2, senses: [{ text: 'бичих, хэвлэх материал' }] }
	});
});
