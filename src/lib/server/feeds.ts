import { STATUS_TERMS } from '../content/glossary.ts';
import { fullName, type Contributor } from '../contributors.ts';
import { m } from '../paraglide/messages.js';
import { numbered } from '../people.ts';
import { EVENT_LABEL } from '../ui/events.ts';
import type { Message } from '../ui/words.ts';
import type { Status, Word } from '../words.ts';
import { all } from './db.ts';
import { getEntries } from './entries.ts';
import { head, recentWordChanges, type StoredEvent } from './events.ts';

export const FEED_SIZE = 50;
/** Entries per sitemap; each is three addresses, well under the 50,000 a sitemap may hold. */
export const SITEMAP_ENTRIES = 2000;

/** The three languages of a page and where each lives; bichig, at the root, is the default. */
const LANGUAGES = [
	{ hreflang: 'mn-Mong', prefix: '' },
	{ hreflang: 'mn-MN', prefix: '/mn' },
	{ hreflang: 'en', prefix: '/en' }
] as const;

// Characters XML 1.0 cannot hold at all, even escaped.
const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

export const xml = (text: string) =>
	text
		.replace(NOT_XML, '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');

const both = (message: Message) =>
	[message({}, { locale: 'mn-MN' }), message({}, { locale: 'en' })] as [string, string];
const joined = (pair: [string, string]) => pair.join(' · ');
/** Its Cyrillic forms, a semicolon between two: a form may have a comma of its own. */
const forms = (w: Word) => w.cyrillic.join('; ');
const [siteMn, siteEn] = both(m.siteName);
const [changesMn, changesEn] = both(m.changes_title);

const FEED_TEXT = {
	title: `${siteMn}: ${changesMn.toLowerCase()} · ${siteEn}: ${changesEn.toLowerCase()}`,
	subtitle: joined(both(m.feed_subtitle)),
	site: `${siteMn} · ${siteEn}`,
	rights: 'CC BY 4.0',
	reason: joined(both(m.history_reason)),
	into: joined(both(m.history_splitInto))
};

const STATUS = Object.fromEntries(
	Object.entries(STATUS_TERMS).map(([status, term]) => [
		status,
		[term.label['mn-MN'], term.label.en]
	])
) as Record<Status, [string, string]>;

interface UserRow extends Record<string, unknown> {
	id: number;
	name: string | null;
	display: string;
}

/** How the feed names a contributor: their Cyrillic (or bichig) and Latin names, or their number. */
export function authorName(row: UserRow | undefined, id: number): string {
	if (!row || row.display !== 'named' || !row.name) return numbered(id);
	const name = JSON.parse(row.name) as NonNullable<Contributor['name']>;
	const first = fullName(name.cyrillic ?? name.bichig);
	return name.latin ? `${first} · ${fullName(name.latin)}` : first;
}

export interface FeedItem {
	event: StoredEvent;
	/** The entry as the event left it, or, as a change to a definition does not say, as it stands. */
	word: Word;
	author: string;
}

/**
 * The Atom feed of the latest changes to entries, in Cyrillic and English. It is all under CC BY
 * 4.0, which not every definition is: of a change to one it says that there was one, and not what.
 */
function atomFeed(origin: string, items: readonly FeedItem[], updated: string): string {
	const entries = items.map(({ event, word: w, author }) => {
		const data = event.data as { into?: number };
		const [mn, en] = both(EVENT_LABEL[event.type]);
		const [statusMn, statusEn] = STATUS[w.status] ?? [w.status, w.status];
		const lines = [w.bichig, `${forms(w)} · ${w.roman}`, `${statusMn} · ${statusEn}`];
		if (event.reason) lines.push(`${FEED_TEXT.reason}: ${event.reason}`);
		if (data.into !== undefined) lines.push(`${FEED_TEXT.into}: ${origin}/w/${data.into}`);
		const links = [LANGUAGES[1], LANGUAGES[2], LANGUAGES[0]]
			.map(
				(l) =>
					`<link rel="alternate" type="text/html" hreflang="${l.hreflang}" href="${xml(`${origin}${l.prefix}/w/${w.id}`)}"/>`
			)
			.join('');
		return [
			'<entry>',
			`<id>${xml(`${origin}/log/${event.id}`)}</id>`,
			`<title>${xml(`${mn}: ${forms(w)} · ${en}: ${w.roman}`)}</title>`,
			links,
			`<updated>${xml(event.at)}</updated>`,
			`<author><name>${xml(author)}</name><uri>${xml(`${origin}/u/${event.actor}`)}</uri></author>`,
			`<content type="text">${xml(lines.join('\n'))}</content>`,
			'</entry>'
		].join('');
	});
	return [
		'<?xml version="1.0" encoding="utf-8"?>',
		'<feed xmlns="http://www.w3.org/2005/Atom">',
		`<id>${xml(`${origin}/changes.atom`)}</id>`,
		`<title>${xml(FEED_TEXT.title)}</title>`,
		`<subtitle>${xml(FEED_TEXT.subtitle)}</subtitle>`,
		`<link rel="self" type="application/atom+xml" href="${xml(`${origin}/changes.atom`)}"/>`,
		`<link rel="alternate" type="text/html" hreflang="mn-MN" href="${xml(`${origin}/mn/changes`)}"/>`,
		`<link rel="alternate" type="text/html" hreflang="en" href="${xml(`${origin}/en/changes`)}"/>`,
		`<updated>${xml(updated)}</updated>`,
		`<author><name>${xml(FEED_TEXT.site)}</name><uri>${xml(origin)}</uri></author>`,
		`<rights>${xml(FEED_TEXT.rights)}</rights>`,
		...entries,
		'</feed>',
		''
	].join('\n');
}

/** The feed's items: the latest changes, each with its author's name. */
export async function changesFeed(db: D1Database, origin: string): Promise<string> {
	const { items } = await recentWordChanges(db, { limit: FEED_SIZE });
	const ids = [...new Set(items.map((e) => e.actor))];
	const users =
		ids.length === 0
			? []
			: await all<UserRow>(
					db,
					`SELECT id, name, display FROM users WHERE id IN (${ids.map(() => '?').join(', ')})`,
					...ids
				);
	const byId = new Map(users.map((u) => [u.id, u]));
	const docOf = (e: StoredEvent) => (e.data as { doc?: Word }).doc;
	const standing = await getEntries(
		db,
		items.flatMap((e) => (docOf(e) || e.wordId === null ? [] : [e.wordId]))
	);
	const updated = items[0]?.at ?? (await head(db)).at ?? new Date(0).toISOString();
	return atomFeed(
		origin,
		items.flatMap((event) => {
			const word = docOf(event) ?? standing.get(event.wordId ?? 0)?.word;
			return word ? [{ event, word, author: authorName(byId.get(event.actor), event.actor) }] : [];
		}),
		updated
	);
}

const sitemapUrl = (origin: string, page: number) => `${origin}/sitemap.xml?page=${page}`;

/** The sitemap index: one sitemap for every SITEMAP_ENTRIES entry numbers that hold a live entry. */
export async function sitemapIndex(db: D1Database, origin: string): Promise<string> {
	const pages = await all<{ page: number; lastmod: string }>(
		db,
		`SELECT (id - 1) / ${SITEMAP_ENTRIES} + 1 AS page, MAX(updated_at) AS lastmod
		FROM words WHERE status <> 'rejected' GROUP BY page ORDER BY page`
	);
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...pages.map(
			(p) =>
				`<sitemap><loc>${xml(sitemapUrl(origin, p.page))}</loc><lastmod>${xml(p.lastmod)}</lastmod></sitemap>`
		),
		'</sitemapindex>',
		''
	].join('\n');
}

/**
 * One sitemap: the live entries numbered from `(page - 1) * SITEMAP_ENTRIES + 1`, each in its
 * three languages, each address listing all three and bichig as the default. Null when the
 * page holds no live entry.
 */
export async function sitemapPage(
	db: D1Database,
	origin: string,
	page: number
): Promise<string | null> {
	const rows = await all<{ id: number; updated_at: string }>(
		db,
		`SELECT id, updated_at FROM words WHERE id > ? AND id <= ? AND status <> 'rejected' ORDER BY id`,
		(page - 1) * SITEMAP_ENTRIES,
		page * SITEMAP_ENTRIES
	);
	if (rows.length === 0) return null;
	const urls = rows.flatMap((r) => {
		const href = (prefix: string) => xml(`${origin}${prefix}/w/${r.id}`);
		const links =
			LANGUAGES.map(
				(l) => `<xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${href(l.prefix)}"/>`
			).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${href('')}"/>`;
		return LANGUAGES.map(
			(l) =>
				`<url><loc>${href(l.prefix)}</loc><lastmod>${xml(r.updated_at)}</lastmod>${links}</url>`
		);
	});
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...urls,
		'</urlset>',
		''
	].join('\n');
}

// The API and admin hold nothing for a crawler, in any language. Every other
// private or endless page (search, accounts, sign-in, review, the suggest and
// split forms) says `noindex` instead: a page blocked here is never fetched,
// so its `noindex` is never read, and a link to it can still be listed.
const PRIVATE = ['/api/', '/admin'];
// Big files for people to download, not pages to index.
const FILES = ['/data/', '/dl/'];

export function robots(origin: string): string {
	const paths = [...LANGUAGES.flatMap((l) => PRIVATE.map((p) => l.prefix + p)), ...FILES];
	return [
		'User-agent: *',
		...paths.map((p) => `Disallow: ${p}`),
		'',
		`Sitemap: ${origin}/sitemap.xml`,
		''
	].join('\n');
}
