import { error } from '@sveltejs/kit';
import {
	addComment,
	EditorialError,
	getSuggestion,
	hideComment,
	vote
} from '#lib/server/editorial/index.ts';
import { act, deciding, decisions, Refusal, type Place } from '#lib/server/editorial/deciding.ts';
import { allowed, hereOf, routeWithNext } from '#lib/server/guard.ts';
import { numberParam } from '#lib/server/params.ts';
import { formNumber, formText, overLimit } from '#lib/server/editorial/post.ts';
import { publicPage } from '#lib/server/cache.ts';
import { people as peopleByIds } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { SessionUser } from '#lib/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const n = numberParam(event.params.n);
	const db = bindings(event).DB;
	let view;
	try {
		view = await getSuggestion(db, event.locals.user, n);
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
	publicPage(event);
	return {
		view: { ...view, entry: view.entry && { word: view.entry.word, version: view.entry.version } },
		people,
		...deciding(event, s, view.entry),
		signInHref: routeWithNext(event.url, '/signin', hereOf(event.url)),
		done: event.url.searchParams.get('done')
	};
};

const here: Place = {
	number: (event) => numberParam(event.params.n),
	back: (_, n, done) => `/suggestions/${n}${done ? `?done=${done}` : ''}`
};

const limited = async (db: D1Database, what: 'vote' | 'comment', user: SessionUser) => {
	const over = await overLimit(db, what, user.id);
	if (over) throw new Refusal({ form: 'rate' }, 429);
};

export const actions: Actions = {
	...decisions(here),

	vote: (event) =>
		act(event, 'vote', here, async (db, n, data) => {
			const user = allowed(event, 'vote');
			const value = Number(formText(data, 'value'));
			if (value !== 1 && value !== -1 && value !== 0) throw new Refusal({ form: 'invalid' });
			await limited(db, 'vote', user);
			await vote(db, user, n, value);
			return null;
		}),

	comment: (event) =>
		act(event, 'comment', here, async (db, n, data) => {
			const user = allowed(event, 'comment');
			const body = formText(data, 'body');
			if (body === '') throw new Refusal({ comment: 'required' });
			await limited(db, 'comment', user);
			await addComment(db, user, n, body);
			return null;
		}),

	hide: (event) =>
		act(event, 'hide', here, async (db, _n, data) => {
			const user = allowed(event, 'hide-comment');
			const id = formNumber(data, 'comment');
			if (id === null) throw new Refusal({ form: 'notFound' });
			const hidden = formText(data, 'hidden') !== '0';
			const reason = formText(data, 'reason');
			if (hidden && reason === '') throw new Refusal({ words: 'required' });
			await hideComment(db, user, id, { hidden, reason });
			return null;
		})
};
