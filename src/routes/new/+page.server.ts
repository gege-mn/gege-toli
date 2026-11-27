import { fail, redirect } from '@sveltejs/kit';
import { cleanCyrillic, emptyForm } from '#lib/editorial/form.ts';
import { EditorialError, openSuggestion } from '#lib/server/editorial/index.ts';
import { allowed } from '#lib/server/editorial/page-guard.ts';
import { duplicatesOf } from '#lib/server/editorial/pages.ts';
import { here } from '#lib/server/editorial/params.ts';
import { overLimit, proposalOfPost, readWordPost, refused } from '#lib/server/editorial/post.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	allowed(event, 'suggest');
	// A search that found nothing can send its Cyrillic here to start from.
	const cyrillic = cleanCyrillic(event.url.searchParams.get('cyrillic') ?? '').slice(0, 64);
	return { start: { ...emptyForm(), cyrillic: [cyrillic] } };
};

export const actions: Actions = {
	/** The entries that already have this bichig or Cyrillic: as typed, and without JavaScript. */
	check: async (event) => {
		allowed(event, 'suggest');
		const post = readWordPost(await event.request.formData());
		const duplicates = await duplicatesOf(
			bindings(event).DB,
			post.form.bichig || null,
			post.form.cyrillic
		);
		return {
			checked: true,
			duplicates,
			values: { form: post.form, evidence: post.evidence, comment: post.comment }
		};
	},
	default: async (event) => {
		const user = allowed(event, 'suggest');
		const db = bindings(event).DB;
		const post = readWordPost(await event.request.formData());
		const values = { form: post.form, evidence: post.evidence, comment: post.comment };
		const duplicates = await duplicatesOf(db, post.form.bichig || null, post.form.cyrillic);
		if (Object.keys(post.errors).length > 0) {
			return fail(400, { values, duplicates, errors: post.errors });
		}
		const limited = await overLimit(db, 'suggest', user.id);
		if (limited) return limited;
		let made: number;
		try {
			const s = await openSuggestion(db, user, {
				proposal: proposalOfPost(post.form, null),
				evidence: post.evidence,
				comment: post.comment
			});
			made = s.id;
		} catch (e) {
			if (e instanceof EditorialError) return refused(e, { values, duplicates });
			throw e;
		}
		redirect(303, here(event.url, `/suggestions/${made}?done=sent`));
	}
};
