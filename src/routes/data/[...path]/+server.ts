import { preflight, serveData } from '#lib/server/export/serve.ts';
import { bindings } from '#lib/server/platform.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) =>
	serveData(bindings(event).FILES, event.params.path, event.request);

export const HEAD = GET;
export const OPTIONS: RequestHandler = () => preflight();
