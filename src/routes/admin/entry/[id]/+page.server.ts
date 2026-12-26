import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import type { FieldErrors } from '#lib/editorial/errors.ts';
import { formOf } from '#lib/editorial/form.ts';
import { entryAdmin } from '#lib/server/admin/entry.ts';
import { attempt, failure, fields } from '#lib/server/admin/forms.ts';
import { positive } from '#lib/server/params.ts';
import { getEntry } from '#lib/server/entries.ts';
import { allowed, nextOf } from '#lib/server/guard.ts';
import {
	confirmEntry,
	editEntry,
	EditorialError,
	proposalOf,
	rejectEntry,
	type Direct
} from '#lib/server/editorial/index.ts';
import {
	formNumber,
	formText,
	proposalOfPost,
	readWordPost,
	refused
} from '#lib/server/editorial/post.ts';
import { bindings } from '#lib/server/platform.ts';
import type { SessionUser } from '#lib/session.ts';
import { localizeAt } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';

const idOf = (event: Pick<RequestEvent, 'params'>) => {
	const id = positive((event.params as { id?: string }).id);
	if (id === null) error(404, 'No such entry');
	return id;
};

export const load: PageServerLoad = async (event) => {
	const viewer = allowed(event, 'see-admin');
	const id = idOf(event);
	const shown = await entryAdmin(bindings(event).DB, id, viewer);
	if (!shown) error(404, 'No such entry');
	const q = event.url.searchParams;
	const done = q.get('done');
	const base = proposalOf(shown.word);
	return {
		entry: shown,
		base,
		start: formOf(base),
		done: done === 'applied' || done === 'pending' ? done : null,
		/** The part of the review queue the entry was opened from. */
		back: nextOf(event.url),
		suggestion: positive(q.get('s'))
	};
};

/** Back to the queue it came from, or to the page, which says what came of it. */
function said(event: RequestEvent, id: number, out: Direct): never {
	const back = nextOf(event.url);
	if (back && out.state === 'applied') redirect(303, back);
	const query = out.state === 'pending' ? `done=pending&s=${out.suggestionId}` : 'done=applied';
	redirect(303, localizeAt(event.url, `/admin/entry/${id}?${query}`));
}

type Run = (
	db: D1Database,
	me: SessionUser,
	id: number,
	f: Record<string, string>,
	version: number
) => Promise<Direct>;

// An editor or the owner, set up, with a passkey checked lately (`edit-entry`), may do each;
// `editEntry` and the others check what they act on, and that it is the version looked at.
function act(name: 'confirm' | 'reject', run: Run) {
	return async (event: RequestEvent) => {
		const me = allowed(event, 'edit-entry');
		const id = idOf(event);
		const f = fields(await event.request.formData());
		const version = positive(f.version);
		if (version === null) return failure(name, 'invalid', ['the version looked at is missing'], f);
		const r = await attempt(name, f, () => run(bindings(event).DB, me, id, f, version));
		if (!r.ok) return r.failure;
		return said(event, id, r.value);
	};
}

export const actions: Actions = {
	edit: async (event) => {
		const me = allowed(event, 'edit-entry');
		const id = idOf(event);
		const db = bindings(event).DB;
		const data = await event.request.formData();
		const post = readWordPost(data, { suggested: false });
		const reason = formText(data, 'reason');
		const confirm = data.has('confirm');
		const version = formNumber(data, 'version');
		const again = { form: 'edit' as const, values: { form: post.form, reason, confirm } };
		const errors: FieldErrors = { ...post.errors };
		if (reason === '') errors.words = 'required';
		if (version === null) errors.form = 'invalid';
		if (version === null || Object.keys(errors).length > 0) return fail(400, { ...again, errors });
		const entry = await getEntry(db, id);
		if (!entry) error(404, 'No such entry');
		let out: Direct;
		try {
			const proposal = proposalOfPost(post.form, proposalOf(entry.word));
			out = await editEntry(db, me, id, { proposal, confirm, reason, version });
		} catch (e) {
			return refused(e, again);
		}
		return said(event, id, out);
	},
	confirm: act('confirm', (db, me, id, _, version) => confirmEntry(db, me, id, { version })),
	reject: act('reject', (db, me, id, f, version) => {
		const typed = (f.replacedBy ?? '').trim();
		const replacedBy = typed === '' ? null : positive(typed);
		if (typed !== '' && replacedBy === null) {
			throw new EditorialError('invalid', ['replacedBy is not an entry number']);
		}
		return rejectEntry(db, me, id, { reason: f.reason, version, replacedBy });
	})
};
