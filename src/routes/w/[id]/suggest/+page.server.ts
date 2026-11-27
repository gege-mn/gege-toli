import { error, fail, redirect } from '@sveltejs/kit';
import { formOf } from '#lib/editorial/form.ts';
import { getEntry } from '#lib/server/entries.ts';
import {
	EditorialError,
	liveSuggestionOn,
	openSuggestion,
	proposalOf
} from '#lib/server/editorial/index.ts';
import { allowed } from '#lib/server/guard.ts';
import { numberParam } from '#lib/server/params.ts';
import { overLimit, proposalOfPost, readWordPost, refused } from '#lib/server/editorial/post.ts';
import { bindings } from '#lib/server/platform.ts';
import { localizeAt } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = allowed(event, 'suggest');
	const id = numberParam(event.params.id);
	const db = bindings(event).DB;
	const entry = await getEntry(db, id);
	if (!entry) error(404, 'No such entry');
	const open = await liveSuggestionOn(db, user.id, id);
	const base = proposalOf(entry.word);
	return {
		id,
		status: entry.word.status,
		version: entry.version,
		base,
		start: formOf(base),
		open: open?.id ?? null
	};
};

export const actions: Actions = {
	default: async (event) => {
		const user = allowed(event, 'suggest');
		const id = numberParam(event.params.id);
		const db = bindings(event).DB;
		const entry = await getEntry(db, id);
		if (!entry) error(404, 'No such entry');
		const post = readWordPost(await event.request.formData());
		const values = { form: post.form, evidence: post.evidence, comment: post.comment };
		if (Object.keys(post.errors).length > 0) return fail(400, { values, errors: post.errors });
		const limited = await overLimit(db, 'suggest', user.id);
		if (limited) return limited;
		let made: number;
		try {
			const s = await openSuggestion(db, user, {
				wordId: id,
				proposal: proposalOfPost(post.form, proposalOf(entry.word)),
				evidence: post.evidence,
				comment: post.comment
			});
			made = s.id;
		} catch (e) {
			if (e instanceof EditorialError) return refused(e, { values });
			throw e;
		}
		redirect(303, localizeAt(event.url, `/suggestions/${made}?done=sent`));
	}
};
