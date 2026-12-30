import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Sense } from '#lib/definitions.ts';
import type { ErrorKey } from '#lib/editorial/errors.ts';
import {
	arrange,
	emptySense,
	errorsIn,
	fieldOf,
	placeOf,
	readSenses,
	senseForms,
	sensesFrom,
	type MeaningErrors,
	type SenseForm
} from '#lib/editorial/meaning.ts';
import { attempt, failure, fields } from '#lib/server/admin/forms.ts';
import { latestDefinition } from '#lib/server/definitions.ts';
import {
	changeDefinition,
	EditorialError,
	liveDefinitionSuggestion,
	openDefinitionSuggestion
} from '#lib/server/editorial/index.ts';
import { formNumber, formText, refused } from '#lib/server/editorial/post.ts';
import { getEntries, getEntry } from '#lib/server/entries.ts';
import { allowed, andBack, PASSKEY_CHECK } from '#lib/server/guard.ts';
import { numberParam } from '#lib/server/params.ts';
import { bindings } from '#lib/server/platform.ts';
import { can } from '#lib/server/policy.ts';
import { atLeast } from '#lib/session.ts';
import { localizeAt } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';

type Values = { senses: SenseForm[]; why: string };
/** What a refused form is given back with. */
interface Again {
	values: Values;
	errors: MeaningErrors;
	/** The definitions that say the same already, by the field. */
	repeats?: Partial<Record<string, number>>;
	/** The version the form was made of; none for it to go on from the newest. */
	version?: number;
}
type Event = Pick<RequestEvent, 'url' | 'platform'> & { params: { id: string } };

/** The entry, and the definition of it that the address names; none for a new one. */
async function named(event: Event) {
	const id = numberParam(event.params.id);
	const asked = event.url.searchParams.get('n');
	const n = asked === null ? null : numberParam(asked);
	const db = bindings(event).DB;
	const [entry, definition] = await Promise.all([
		getEntry(db, id),
		n === null ? null : latestDefinition(db, n)
	]);
	if (!entry) error(404, 'No such entry');
	if (n !== null && !definition?.words.includes(id)) error(404, 'No such meaning of this entry');
	return { db, id, n, entry, definition };
}

export const load: PageServerLoad = async (event) => {
	const user = allowed(event, 'suggest');
	const { db, id, n, entry, definition } = await named(event);
	const before = definition?.senses ?? [];
	const [open, others] = await Promise.all([
		liveDefinitionSuggestion(db, user.id, id, n),
		getEntries(db, definition?.words.filter((word) => word !== id) ?? [])
	]);
	return {
		id,
		word: { bichig: entry.word.bichig, cyrillic: entry.word.cyrillic },
		n,
		version: definition?.version ?? null,
		before,
		start: before.length > 0 ? senseForms(before) : [emptySense()],
		/** Nothing new is said of a word that is rejected. */
		closed: before.length === 0 && entry.word.status === 'rejected',
		/** The other entries that show the same definition. */
		others: [...others.values()].map(({ word }) => ({
			id: word.id,
			bichig: word.bichig,
			cyrillic: word.cyrillic[0] ?? ''
		})),
		open: open?.id ?? null,
		/** Whether they change it at once, as an editor does. */
		direct: can(user, 'edit-entry'),
		/** Where an editor confirms a passkey, which that needs. */
		passkeyHref:
			atLeast(user.role, 'editor') && !user.passkeyFresh ? andBack(event.url, PASSKEY_CHECK) : null
	};
};

async function posted(event: Pick<RequestEvent, 'request'>, before: readonly Sense[] = []) {
	const data = await event.request.formData();
	const senses = readSenses(data);
	const values: Values = {
		senses: senses.length > 0 ? senses : [emptySense()],
		why: formText(data, 'why')
	};
	const errors = errorsIn(values.senses, before);
	if (values.why === '') errors.why = 'required';
	return { data, values, errors, version: formNumber(data, 'version') ?? undefined };
}

const again = (status: number, back: Again) => fail(status, back);

/**
 * A refusal at the field of the form that it is about. Only one that says somebody has changed the
 * definition lets the form go on from the newest version, or that change would be undone unseen.
 */
function refusal(e: unknown, values: Values, version: number | undefined) {
	if (!(e instanceof EditorialError)) throw e;
	const errors: MeaningErrors = {};
	const repeats: Again['repeats'] = {};
	for (const problem of e.problems) {
		const [, sense, how, n] = /^sense (\d+) (repeats|copies) definition (\d+)/.exec(problem) ?? [];
		if (sense) {
			const field = fieldOf('text', placeOf(values.senses, Number(sense) - 1));
			errors[field] = how === 'repeats' ? 'repeats' : 'copied';
			if (how === 'repeats') repeats[field] = Number(n);
		} else if (/^(evidence|reason) is over/.test(problem)) errors.why = 'long';
		else if (/^the reason quotes the definition/.test(problem)) errors.why = 'quotes';
	}
	const { status, data } = refused(e);
	const others: Partial<Record<string, ErrorKey>> = data.errors;
	return again(status, {
		values,
		errors: Object.keys(errors).length > 0 ? errors : others,
		repeats,
		version: e.code === 'stale' ? undefined : version
	});
}

export const actions: Actions = {
	/** Without JavaScript: the form again, with a row more, moved or taken out. */
	arrange: async (event) => {
		allowed(event, 'suggest');
		const { data, values, version } = await posted(event);
		arrange(values.senses, formText(data, 'do'));
		return { values, version };
	},

	suggest: async (event) => {
		const user = allowed(event, 'suggest');
		const { db, id, n, definition } = await named(event);
		const { values, errors, version } = await posted(event, definition?.senses);
		if (Object.keys(errors).length > 0) return again(400, { values, errors, version });
		let made: number;
		try {
			const suggestion = await openDefinitionSuggestion(db, user, {
				wordId: id,
				proposal: { ...(n !== null && { n }), senses: sensesFrom(values.senses) },
				version,
				evidence: values.why
			});
			made = suggestion.id;
		} catch (e) {
			return refusal(e, values, version);
		}
		redirect(303, localizeAt(event.url, `/suggestions/${made}?done=sent`));
	},

	change: async (event) => {
		const user = allowed(event, 'edit-entry');
		const { db, id, n, definition } = await named(event);
		const { values, errors, version } = await posted(event, definition?.senses);
		if (Object.keys(errors).length > 0) return again(400, { values, errors, version });
		try {
			await changeDefinition(db, user, {
				wordId: id,
				proposal: { ...(n !== null && { n }), senses: sensesFrom(values.senses) },
				version,
				reason: values.why
			});
		} catch (e) {
			return refusal(e, values, version);
		}
		redirect(303, localizeAt(event.url, `/w/${id}`));
	},

	/** An editor takes it out at once; anyone else suggests it. */
	out: async (event) => {
		const user = allowed(event, 'suggest');
		const { db, id, n } = await named(event);
		if (n === null) error(404, 'No meaning to take out');
		const data = await event.request.formData();
		const values = fields(data);
		const reason = formText(data, 'reason');
		if (reason === '') return failure('out', 'invalid', ['reason is required'], values);
		const input = {
			wordId: id,
			proposal: { n, senses: [] },
			version: formNumber(data, 'version') ?? undefined
		};
		const taken = await attempt('out', values, async () => {
			if (can(user, 'edit-entry')) {
				await changeDefinition(db, user, { ...input, reason });
				return `/w/${id}`;
			}
			const suggestion = await openDefinitionSuggestion(db, user, { ...input, evidence: reason });
			return `/suggestions/${suggestion.id}?done=sent`;
		});
		if (!taken.ok) return taken.failure;
		redirect(303, localizeAt(event.url, taken.value));
	}
};
