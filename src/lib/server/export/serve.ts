import { EXPORT_PREFIX, SNAPSHOT_PREFIX } from './keys.ts';

const MONTH = '\\d{4}-(?:0[1-9]|1[0-2])';
const DAY = '(?:0[1-9]|[12]\\d|3[01])';

/** What `/data/<path>` serves: last night's export. Nothing else is looked up. */
export const DATA_PATH = new RegExp(
	`^(?:head\\.json|contributors\\.jsonl|words/[a-z]+\\.jsonl|events/${MONTH}\\.jsonl)$`
);

/** What `/dl/<path>` serves: the manifest, and each month's files, named for a day of it. */
export const DL_PATH = new RegExp(
	`^(?:manifest\\.json|(${MONTH})/(?:SHA256SUMS|gege-toli-\\1-${DAY}\\.(?:jsonl|csv|sqlite)\\.gz))$`
);

const CORS = {
	'access-control-allow-origin': '*',
	'access-control-expose-headers': 'ETag, Content-Length, Content-Range, Accept-Ranges'
};

interface Kind {
	type: string;
	cache: string;
	download: boolean;
}

function kindOf(path: string, snapshot: boolean): Kind {
	const base = path.slice(path.lastIndexOf('/') + 1);
	// The export changes nightly and its head most of all; an ETag makes asking again cheap.
	if (!snapshot) {
		return base === 'head.json'
			? { type: 'application/json; charset=utf-8', cache: 'public, max-age=60', download: false }
			: { type: 'application/jsonl; charset=utf-8', cache: 'public, max-age=300', download: false };
	}
	if (base === 'manifest.json') {
		return {
			type: 'application/json; charset=utf-8',
			cache: 'public, max-age=300',
			download: false
		};
	}
	const cache = 'public, max-age=86400';
	if (base === 'SHA256SUMS') return { type: 'text/plain; charset=utf-8', cache, download: true };
	return { type: 'application/gzip', cache, download: true };
}

const notFound = () =>
	new Response('Not found\n', {
		status: 404,
		headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
	});

const strip = (tag: string) => tag.trim().replace(/^W\//, '');

/** If-None-Match against an ETag, compared weakly as RFC 9110 says. */
export function matchesNone(header: string | null, etag: string) {
	if (header === null) return false;
	if (header.trim() === '*') return true;
	return header.split(',').some((t) => strip(t) === strip(etag));
}

/** One byte range of `size`, null when there is none to honour, or 'unsatisfiable'. */
export function parseRange(
	header: string | null,
	size: number
): { offset: number; length: number } | null | 'unsatisfiable' {
	if (header === null) return null;
	const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
	// Several ranges, or a form we do not read: the whole file is a correct answer to either.
	if (!m || (m[1] === '' && m[2] === '')) return null;
	if (m[1] === '') {
		const suffix = Number(m[2]);
		if (suffix === 0 || size === 0) return 'unsatisfiable';
		const length = Math.min(suffix, size);
		return { offset: size - length, length };
	}
	const start = Number(m[1]);
	const end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
	if (m[2] !== '' && Number(m[2]) < start) return null;
	if (start >= size) return 'unsatisfiable';
	return { offset: start, length: end - start + 1 };
}

/**
 * An R2 object as an HTTP response: ETag and If-None-Match, Cache-Control, CORS for GET and HEAD,
 * and for downloads Content-Disposition and one byte range.
 */
async function serve(
	bucket: R2Bucket,
	key: string,
	path: string,
	request: Request,
	snapshot: boolean,
	tries = 3
): Promise<Response> {
	const kind = kindOf(path, snapshot);
	const meta = await bucket.head(key);
	if (!meta) return notFound();

	const headers = new Headers({
		...CORS,
		'content-type': kind.type,
		'cache-control': kind.cache,
		etag: meta.httpEtag,
		'last-modified': meta.uploaded.toUTCString(),
		'x-content-type-options': 'nosniff'
	});
	if (kind.download) {
		headers.set('content-disposition', `attachment; filename="${path.split('/').pop()}"`);
		headers.set('accept-ranges', 'bytes');
	}
	if (matchesNone(request.headers.get('if-none-match'), meta.httpEtag)) {
		headers.delete('content-type');
		return new Response(null, { status: 304, headers });
	}

	let range = kind.download ? parseRange(request.headers.get('range'), meta.size) : null;
	const ifRange = request.headers.get('if-range');
	if (range && ifRange !== null && ifRange.trim() !== meta.httpEtag) range = null;
	if (range === 'unsatisfiable') {
		headers.set('content-range', `bytes */${meta.size}`);
		headers.set('content-type', 'text/plain; charset=utf-8');
		return new Response('Range not satisfiable\n', { status: 416, headers });
	}

	const length = range ? range.length : meta.size;
	headers.set('content-length', String(length));
	if (range) {
		headers.set('content-range', `bytes ${range.offset}-${range.offset + length - 1}/${meta.size}`);
	}
	const status = range ? 206 : 200;
	if (request.method === 'HEAD') return new Response(null, { status, headers });

	// Only the version the headers describe: one replaced in between is asked for again.
	const object = await bucket.get(key, {
		onlyIf: { etagMatches: meta.etag },
		...(range ? { range } : {})
	});
	if (!object || !('body' in object)) {
		if (tries > 1) return serve(bucket, key, path, request, snapshot, tries - 1);
		return new Response('Busy; try again\n', {
			status: 503,
			headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8', 'retry-after': '5' }
		});
	}
	return new Response(object.body, { status, headers });
}

export const preflight = () =>
	new Response(null, {
		status: 204,
		headers: {
			...CORS,
			'access-control-allow-methods': 'GET, HEAD, OPTIONS',
			'access-control-allow-headers': 'If-None-Match, If-Range, Range',
			'access-control-max-age': '86400'
		}
	});

export function serveData(bucket: R2Bucket, path: string, request: Request) {
	if (!DATA_PATH.test(path)) return Promise.resolve(notFound());
	return serve(bucket, EXPORT_PREFIX + path, path, request, false);
}

export function serveDownload(bucket: R2Bucket, path: string, request: Request) {
	if (!DL_PATH.test(path)) return Promise.resolve(notFound());
	return serve(bucket, SNAPSHOT_PREFIX + path, path, request, true);
}
