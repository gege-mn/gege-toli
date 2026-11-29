import { error } from '@sveltejs/kit';
import { card } from '#lib/server/card/serve.ts';
import { positive } from '#lib/server/params.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) => {
	const id = positive(event.params.id);
	if (id === null) error(404);
	return card(event, id);
};
