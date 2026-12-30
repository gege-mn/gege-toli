// The decision on a suggestion, wherever it is taken: on the suggestion's own page or in the
// review queue. What the person may do with it, and the posts that do it.

import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { isReasonCode } from '../../content/reasons.ts';
import type { FieldErrors } from '../../editorial/errors.ts';
import { atLeast } from '../../session.ts';
import { localizeAt } from '../../shell/locale.ts';
import type { Entry } from '../entries.ts';
import { allowed, andBack, PASSKEY_CHECK, ready, type GuardEvent } from '../guard.ts';
import { bindings } from '../platform.ts';
import { can, needsSecondEditor } from '../policy.ts';
import { EditorialError } from './common.ts';
import { accept, agree, markProposed, reject } from './decisions.ts';
import { confirmEntry } from './direct.ts';
import { formNumber, formText, refused } from './post.ts';
import { LIVE, withdrawSuggestion, type Suggestion } from './suggestions.ts';

/**
 * What the person of `event` may do with a suggestion, and what the page tells them of it. What
 * only a passkey check stands in the way of is theirs to do, and `passkeyFresh` says whether it
 * does.
 */
export function deciding(event: GuardEvent, s: Suggestion, entry: Entry | null) {
	const user = event.locals.user;
	const role = user ? { ...user, passkeyFresh: true } : null;
	const live = LIVE.includes(s.state);
	const undecided = s.state === 'open' || s.state === 'proposed';
	const mine = user !== null && user.id === s.actor;
	const first = s.state === 'pending' && user !== null && s.decidedBy === user.id;
	const editor = role !== null && can(role, 'decide');
	return {
		may: {
			vote: user !== null && can(user, 'vote') && !mine && live,
			comment: user !== null && can(user, 'comment'),
			withdraw: mine && (undecided || first),
			propose:
				role !== null && can(role, 'mark-proposed', { owner: s.actor }) && s.state === 'open',
			reject: role !== null && !mine && (editor ? live : can(role, 'reject-spam') && undecided),
			accept: editor && undecided,
			agree: editor && s.state === 'pending' && !first,
			hide: role !== null && atLeast(role.role, 'reviewer')
		},
		editor,
		mine,
		firstEditor: first,
		/** Accepted by one editor, it would wait for another. */
		needsSecond:
			undecided &&
			entry !== null &&
			s.kind !== 'definition' &&
			needsSecondEditor(entry.word, user ?? { id: 0, role: 'contributor' }),
		passkeyFresh: user?.passkeyFresh ?? false,
		passkeyHref: andBack(event.url, PASSKEY_CHECK)
	};
}

export class Refusal extends Error {
	constructor(
		readonly errors: FieldErrors,
		readonly status = 400
	) {
		super('refused');
	}
}

/** A decision needs the box ticked that says the change and its evidence were read. */
export function confirmed(data: FormData, errors: FieldErrors = {}) {
	if (formText(data, 'confirm') === '') errors.confirm = 'confirm';
	if (Object.keys(errors).length > 0) throw new Refusal(errors);
}

export type PostEvent = GuardEvent & Pick<RequestEvent, 'params' | 'platform' | 'request'>;

/** Which suggestion or entry a post is about, and where the person goes once it is done. */
export interface Place {
	number: (event: PostEvent, data: FormData) => number;
	/** The address to go to, as bichig has it; `done` names what was done, where a page says it. */
	back: (event: PostEvent, n: number, done: string | null, data: FormData) => string;
}

/**
 * Runs one action on a suggestion: refusals come back as the action's field errors, with the
 * suggestion's number.
 */
export async function act(
	event: PostEvent,
	name: string,
	place: Place,
	run: (db: D1Database, n: number, data: FormData) => Promise<string | null>
) {
	const db = bindings(event).DB;
	const data = await event.request.formData();
	const n = place.number(event, data);
	let done: string | null;
	try {
		done = await run(db, n, data);
	} catch (e) {
		if (e instanceof EditorialError) return refused(e, { action: name, n });
		if (e instanceof Refusal) return fail(e.status, { action: name, n, errors: e.errors });
		throw e;
	}
	redirect(303, localizeAt(event.url, place.back(event, n, done, data)));
}

/** The posts that decide a suggestion, for a page's `actions`. */
export const decisions = (place: Place) => ({
	propose: (event: PostEvent) =>
		act(event, 'propose', place, async (db, n, data) => {
			const user = ready(event);
			confirmed(data);
			await markProposed(db, user, n, { words: formText(data, 'words') });
			return 'proposed';
		}),

	reject: (event: PostEvent) =>
		act(event, 'reject', place, async (db, n, data) => {
			const user = ready(event);
			const code = formText(data, 'code');
			const words = formText(data, 'words');
			const errors: FieldErrors = {};
			if (!isReasonCode(code)) errors.code = 'choose';
			if (code === 'other' && words === '') errors.words = 'other';
			confirmed(data, errors);
			if (!isReasonCode(code)) throw new Refusal({ code: 'choose' });
			// A reviewer rejects without a passkey; an editor's rejection is an editor's action.
			if (atLeast(user.role, 'editor')) allowed(event, 'decide');
			await reject(db, user, n, { code, words });
			return 'rejected';
		}),

	accept: (event: PostEvent) =>
		act(event, 'accept', place, async (db, n, data) => {
			const user = allowed(event, 'decide');
			confirmed(data);
			const version = formNumber(data, 'version') ?? undefined;
			const r = await accept(db, user, n, { words: formText(data, 'words'), version });
			return r.state === 'pending' ? 'pending' : 'accepted';
		}),

	agree: (event: PostEvent) =>
		act(event, 'agree', place, async (db, n, data) => {
			const user = allowed(event, 'decide');
			confirmed(data);
			await agree(db, user, n, { words: formText(data, 'words') });
			return 'accepted';
		}),

	withdraw: (event: PostEvent) =>
		act(event, 'withdraw', place, async (db, n, data) => {
			const user = ready(event);
			confirmed(data);
			await withdrawSuggestion(db, user, n);
			return 'withdrawn';
		})
});

/** The post by which an editor says that an entry is right as it stands, in the version they read. */
export const confirming = (place: Place) => ({
	confirm: (event: PostEvent) =>
		act(event, 'confirm', place, async (db, n, data) => {
			const user = allowed(event, 'edit-entry');
			const version = formNumber(data, 'version');
			if (version === null) throw new Refusal({ form: 'invalid' });
			await confirmEntry(db, user, n, { version });
			return null;
		})
});
