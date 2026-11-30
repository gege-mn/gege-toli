import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { isReasonCode } from '#lib/content/reasons.ts';
import { localizeAt } from '#lib/shell/locale.ts';
import type { FieldErrors } from '#lib/editorial/errors.ts';
import {
	accept,
	addComment,
	agree,
	EditorialError,
	getSuggestion,
	hideComment,
	LIVE,
	markProposed,
	reject,
	vote,
	withdrawSuggestion
} from '#lib/server/editorial/index.ts';
import { allowed, hereOf, PASSKEY_CHECK, ready, routeWithNext } from '#lib/server/guard.ts';
import { numberParam } from '#lib/server/params.ts';
import { formNumber, formText, overLimit, refused } from '#lib/server/editorial/post.ts';
import { publicPage } from '#lib/server/cache.ts';
import { people as peopleByIds } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import { can } from '#lib/server/policy.ts';
import { atLeast, type SessionUser } from '#lib/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const n = numberParam(event.params.n);
	const db = bindings(event).DB;
	const user = event.locals.user;
	let view;
	try {
		view = await getSuggestion(db, user, n);
	} catch (e) {
		if (e instanceof EditorialError && e.code === 'not-found') error(404, 'No such suggestion');
		throw e;
	}
	const s = view.suggestion;
	const people = await peopleByIds(db, [
		s.actor,
		s.decidedBy,
		s.secondBy,
		...view.comments.flatMap((c) => [c.actor, c.hiddenBy]),
		...view.events.map((e) => e.actor)
	]);
	const live = LIVE.includes(s.state);
	const mine = user !== null && user.id === s.actor;
	// What the person's role allows, apart from the passkey, which they may still check.
	const role = user ? { ...user, passkeyFresh: true } : null;
	const editor = role !== null && can(role, 'decide');
	const may = {
		vote: user !== null && can(user, 'vote') && !mine && live,
		comment: user !== null && can(user, 'comment'),
		withdraw:
			mine &&
			(s.state === 'open' ||
				s.state === 'proposed' ||
				(s.state === 'pending' && s.decidedBy === user?.id)),
		propose: role !== null && can(role, 'mark-proposed', { owner: s.actor }) && s.state === 'open',
		reject:
			role !== null &&
			!mine &&
			(editor ? live : can(role, 'reject-spam') && s.state !== 'pending' && live),
		accept: editor && (s.state === 'open' || s.state === 'proposed'),
		agree: editor && s.state === 'pending' && s.decidedBy !== user?.id,
		hide: role !== null && atLeast(role.role, 'reviewer')
	};
	publicPage(event);
	return {
		view: { ...view, entry: view.entry && { word: view.entry.word, version: view.entry.version } },
		people,
		may,
		editor,
		passkeyFresh: user?.passkeyFresh ?? false,
		passkeyHref: routeWithNext(event.url, PASSKEY_CHECK, hereOf(event.url)),
		signInHref: routeWithNext(event.url, '/signin', hereOf(event.url)),
		mine,
		firstEditor: s.state === 'pending' && user !== null && s.decidedBy === user.id,
		done: event.url.searchParams.get('done')
	};
};

type Event = RequestEvent<{ n: string }>;

/** Runs one action on the suggestion: refusals come back as the action's field errors. */
async function act(
	event: Event,
	name: string,
	run: (db: D1Database, n: number, data: FormData) => Promise<string | null>
) {
	const n = numberParam(event.params.n);
	const db = bindings(event).DB;
	const data = await event.request.formData();
	let done: string | null;
	try {
		done = await run(db, n, data);
	} catch (e) {
		if (e instanceof EditorialError) return refused(e, { action: name });
		if (e instanceof Refusal) return fail(e.status, { action: name, errors: e.errors });
		throw e;
	}
	redirect(303, localizeAt(event.url, `/suggestions/${n}${done ? `?done=${done}` : ''}`));
}

class Refusal extends Error {
	constructor(
		readonly errors: FieldErrors,
		readonly status = 400
	) {
		super('refused');
	}
}

/** A decision needs the box ticked that says the change and its evidence were read. */
function confirmed(data: FormData, errors: FieldErrors = {}) {
	if (formText(data, 'confirm') === '') errors.confirm = 'confirm';
	if (Object.keys(errors).length > 0) throw new Refusal(errors);
}

const limited = async (db: D1Database, what: 'vote' | 'comment', user: SessionUser) => {
	const over = await overLimit(db, what, user.id);
	if (over) throw new Refusal({ form: 'rate' }, 429);
};

export const actions: Actions = {
	vote: (event) =>
		act(event, 'vote', async (db, n, data) => {
			const user = allowed(event, 'vote');
			const value = Number(formText(data, 'value'));
			if (value !== 1 && value !== -1 && value !== 0) throw new Refusal({ form: 'invalid' });
			await limited(db, 'vote', user);
			await vote(db, user, n, value);
			return null;
		}),

	comment: (event) =>
		act(event, 'comment', async (db, n, data) => {
			const user = allowed(event, 'comment');
			const body = formText(data, 'body');
			if (body === '') throw new Refusal({ comment: 'required' });
			await limited(db, 'comment', user);
			await addComment(db, user, n, body);
			return null;
		}),

	hide: (event) =>
		act(event, 'hide', async (db, _n, data) => {
			const user = allowed(event, 'hide-comment');
			const id = formNumber(data, 'comment');
			if (id === null) throw new Refusal({ form: 'notFound' });
			const hidden = formText(data, 'hidden') !== '0';
			const reason = formText(data, 'reason');
			if (hidden && reason === '') throw new Refusal({ words: 'required' });
			await hideComment(db, user, id, { hidden, reason });
			return null;
		}),

	withdraw: (event) =>
		act(event, 'withdraw', async (db, n, data) => {
			const user = ready(event);
			confirmed(data);
			await withdrawSuggestion(db, user, n);
			return 'withdrawn';
		}),

	propose: (event) =>
		act(event, 'propose', async (db, n, data) => {
			const user = ready(event);
			confirmed(data);
			await markProposed(db, user, n, { words: formText(data, 'words') });
			return 'proposed';
		}),

	reject: (event) =>
		act(event, 'reject', async (db, n, data) => {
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

	accept: (event) =>
		act(event, 'accept', async (db, n, data) => {
			const user = allowed(event, 'decide');
			const status = formText(data, 'status');
			confirmed(data, status === 'ruled' || status === 'proposed' ? {} : { status: 'choose' });
			if (status !== 'ruled' && status !== 'proposed') throw new Refusal({ status: 'choose' });
			const version = formNumber(data, 'version') ?? undefined;
			const r = await accept(db, user, n, { status, words: formText(data, 'words'), version });
			return r.state === 'pending' ? 'pending' : 'accepted';
		}),

	agree: (event) =>
		act(event, 'agree', async (db, n, data) => {
			const user = allowed(event, 'decide');
			confirmed(data);
			await agree(db, user, n, { words: formText(data, 'words') });
			return 'accepted';
		})
};
