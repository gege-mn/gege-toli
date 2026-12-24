import { error, fail, redirect } from '@sveltejs/kit';
import { localizeAt } from '#lib/shell/locale.ts';
import type { FieldErrors } from '#lib/editorial/errors.ts';
import { isKind, isPos } from '#lib/editorial/form.ts';
import { splitParts, type SplitPick } from '#lib/editorial/split.ts';
import { getEntry } from '#lib/server/entries.ts';
import { EditorialError, proposalOf, splitEntry } from '#lib/server/editorial/index.ts';
import { allowed } from '#lib/server/guard.ts';
import { numberParam, numberQuery } from '#lib/server/params.ts';
import { formNumber, formText, refused } from '#lib/server/editorial/post.ts';
import { bindings } from '#lib/server/platform.ts';
import { needsSecondEditor } from '#lib/server/policy.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

const STATUSES = ['ruled', 'proposed', 'unreviewed'] as const;
type SplitStatus = (typeof STATUSES)[number];
const isStatus = (v: string): v is SplitStatus => (STATUSES as readonly string[]).includes(v);

async function entryOf(event: RequestEvent) {
	const id = numberParam(event.params.id);
	const entry = await getEntry(bindings(event).DB, id);
	if (!entry) error(404, 'No such entry');
	return { id, entry, base: proposalOf(entry.word) };
}

function pickOf(data: FormData, kind: string): SplitPick {
	const pos = formText(data, 'pos');
	return {
		move: data.getAll('move').map(String),
		moveMisspellings: data.getAll('moveMisspelling').map(String),
		kind: isKind(kind) ? kind : 'stem',
		pos: isPos(pos) ? pos : ''
	};
}

export const load: PageServerLoad = async (event) => {
	const user = allowed(event, 'split-entry');
	const { id, entry, base } = await entryOf(event);
	return {
		id,
		version: entry.version,
		status: entry.word.status,
		base,
		splittable: entry.word.status !== 'rejected' && base.cyrillic.length > 1,
		second: needsSecondEditor(entry.word.status, user),
		done: event.url.searchParams.get('done') === 'split',
		into: numberQuery(event.url, 'into')
	};
};

export const actions: Actions = {
	/** Both entries as they would be, without JavaScript; with it the page draws them itself. */
	preview: async (event) => {
		allowed(event, 'split-entry');
		const { base } = await entryOf(event);
		const data = await event.request.formData();
		const pick = pickOf(data, formText(data, 'kind') || base.kind);
		return { pick, parts: splitParts(base, pick), reason: formText(data, 'reason') };
	},
	split: async (event) => {
		const user = allowed(event, 'split-entry');
		const { id, entry, base } = await entryOf(event);
		const data = await event.request.formData();
		const pick = pickOf(data, formText(data, 'kind') || base.kind);
		const reason = formText(data, 'reason');
		const status = formText(data, 'status') || entry.word.status;
		const back = { pick, reason };
		const errors: FieldErrors = {};
		const parts = splitParts(base, pick);
		if (parts.keep.cyrillic.length === 0 || parts.into.cyrillic.length === 0) {
			errors.parts = 'emptyPart';
		}
		if (!isStatus(status)) errors.status = 'choose';
		if (reason === '') errors.words = 'required';
		if (formText(data, 'confirm') === '') errors.confirm = 'confirm';
		if (Object.keys(errors).length > 0) return fail(400, { ...back, errors });
		let out;
		try {
			out = await splitEntry(bindings(event).DB, user, id, {
				reason,
				version: formNumber(data, 'version') ?? entry.version,
				keep: parts.keep,
				into: parts.into,
				status: status as SplitStatus
			});
		} catch (e) {
			if (!(e instanceof EditorialError)) throw e;
			const r = refused(e, back);
			// The domain names the parts' Cyrillic; on this page that is the choice of what moves.
			const { cyrillic } = r.data.errors;
			if (cyrillic) r.data.errors.parts = cyrillic === 'cyrillic' ? 'emptyPart' : cyrillic;
			return r;
		}
		if (out.state === 'pending') {
			redirect(303, localizeAt(event.url, `/suggestions/${out.suggestionId}?done=pending`));
		}
		redirect(303, localizeAt(event.url, `/w/${id}/split?done=split&into=${out.into}`));
	}
};
