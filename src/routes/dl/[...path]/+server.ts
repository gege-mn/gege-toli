import { preflight, serveDownload } from '#lib/server/export/serve.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params, request, platform }) => {
	if (!platform) return new Response('No storage here\n', { status: 503 });
	return serveDownload(platform.env.FILES, params.path, request);
};

export const HEAD = GET;
export const OPTIONS: RequestHandler = () => preflight();
