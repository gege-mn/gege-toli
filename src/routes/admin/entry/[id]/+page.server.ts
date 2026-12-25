import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { entryAdmin, formOf, proposalFromForm } from '#lib/server/admin/entry.ts';
import { attempt, failure, fields } from '#lib/server/admin/forms.ts';
import { positive } from '#lib/server/params.ts';
import { allowed } from '#lib/server/guard.ts';
import {
	confirmEntry,
	editEntry,
	EditorialError,
	rejectEntry,
	type Direct
} from '#lib/server/editorial/index.ts';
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
	return {
		entry: shown,
		edit: formOf(shown.word, viewer),
		done: done === 'applied' || done === 'pending' ? done : null,
		suggestion: positive(q.get('s'))
	};
};

type Run = (
	db: D1Database,
	me: SessionUser,
	id: number,
	f: Record<string, string>,
	version: number
) => Promise<Direct>;

/** A direct action: guarded, with the version looked at, then back to the page. */
function act(name: 'edit' | 'confirm' | 'reject', run: Run) {
	return async (event: RequestEvent) => {
		// An editor or the owner, set up, with a passkey checked lately; `editEntry` and the
		// others check what they act on.
		const me = allowed(event, 'edit-entry');
		const id = idOf(event);
		const f = fields(await event.request.formData());
		const version = positive(f.version);
		if (version === null) return failure(name, 'invalid', ['the version looked at is missing'], f);
		const r = await attempt(name, f, () => run(bindings(event).DB, me, id, f, version));
		if (!r.ok) return r.failure;
		const out = r.value;
		const query = out.state === 'pending' ? `done=pending&s=${out.suggestionId}` : 'done=applied';
		redirect(303, localizeAt(event.url, `/admin/entry/${id}?${query}`));
	};
}

export const actions: Actions = {
	edit: act('edit', (db, me, id, f, version) => {
		const { proposal, problems } = proposalFromForm(f);
		if (!proposal) throw new EditorialError('invalid', problems);
		return editEntry(db, me, id, { proposal, confirm: !!f.confirm, reason: f.reason, version });
	}),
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
