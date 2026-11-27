// The editorial pages' loads and actions, called as SvelteKit would call them, against a test
// database with real entries of data/words. For tests only.

import { seedReal as seedAll } from '../../test/words.ts';
import {
	answer,
	routeEvent,
	type Answer as BaseAnswer,
	type Call as Base
} from '../../test/route.ts';

/** Adds these real entries, as the seed does; the people are the editorial fixtures'. */
export const seedReal = (db: D1Database, ids: readonly number[]) =>
	seedAll(db, ids, { people: false });

export type Call = Omit<Base, 'origin'>;

export type Answer =
	| Exclude<BaseAnswer, { kind: 'data' }>
	| { kind: 'data'; data: Record<string, unknown>; headers: Record<string, string> };

type Handler = (event: never) => unknown;

/** What a load or an action answered, with the headers it set: in English unless said. */
async function answerAt(handler: Handler, call: Call): Promise<Answer> {
	const event = routeEvent({ locale: 'en', ...call, origin: 'https://toli.gege.mn' });
	const a = await answer(() => handler(event as never));
	return a.kind === 'data' ? { ...a, headers: event.headersSet } : a;
}

export const load = (page: { load: unknown }, call: Call) => answerAt(page.load as Handler, call);

export const act = (page: { actions: unknown }, name: string, call: Omit<Call, 'action'>) =>
	answerAt((page.actions as Record<string, Handler>)[name], { ...call, action: name });

/** The data of an answer that must be data. */
export function dataOf<T = Record<string, unknown>>(a: Answer): T {
	if (a.kind !== 'data') throw new Error(`expected data, got ${JSON.stringify(a)}`);
	return a.data as T;
}
