<script lang="ts">
	// What search engines and shared links are told about a page: its title and
	// description (Cyrillic and Latin on the bichig site, since that is what
	// people search with, from the `seo...` messages), its one proper address
	// in its own language, and the same page in the others, with bichig, the
	// site as it first opens, for everyone else. Every page renders one, and no other file has
	// a `<svelte:head>`: next to a snippet named `head`, as pages have, the bundler of Workers
	// takes the one for the other, and the page answers 500 in production alone.
	import { m } from '#lib/paraglide/messages.js';
	import {
		baseLocale,
		getLocale,
		isBichig,
		locales,
		localize,
		OG_LOCALE,
		SPOKEN
	} from '#lib/shell/locale.ts';
	import { siteOrigin } from '#lib/shell/site.ts';
	import { CARD } from './card.ts';
	import { scriptHtml } from './html.ts';
	import { shown, type Label } from './words.ts';

	const ORIGIN = $derived(siteOrigin());

	type Props = {
		/** The page's own title; the site's name is put after it unless `bare`. */
		title: string;
		description?: string;
		/**
		 * The page's title and description in bichig, said by the bichig site only, for link cards
		 * that set the script (gege-pub reads `bg:title` and `bg:description` before OpenGraph).
		 * Without one, the site's own.
		 */
		bgTitle?: Label;
		bgDescription?: Label;
		/** The page's own share card, 1200 x 630: its path and what it shows. The site's, without one. */
		image?: { path: string; alt: string };
		/** The page's address as bichig has it, from the root, perhaps with a query. */
		path: string;
		/** False keeps the page out of search results: searches, errors, private pages. */
		index?: boolean;
		bare?: boolean;
		type?: 'website' | 'article' | 'profile';
		/** The path of the Atom feed of what the page lists. */
		feed?: string;
		/** Structured data (schema.org), written into the page as JSON-LD. */
		data?: Record<string, unknown>;
	};

	let {
		title,
		description,
		bgTitle = m.siteName,
		bgDescription = m.siteDescription,
		image,
		path,
		index = true,
		bare = false,
		type = 'website',
		feed,
		data
	}: Props = $props();

	const locale = getLocale();
	// The card's words are Cyrillic; its description is the bichig site's in Cyrillic too.
	const said = isBichig(locale) ? SPOKEN : locale;
	const card = $derived(
		image ?? {
			path: CARD,
			alt: `${m.siteName({}, { locale: said })}: ${m.siteDescription({}, { locale: said })}`
		}
	);
	const site = m.seoSite();
	const full = $derived(bare ? title : `${title} · ${site}`);
	const address = (to = locale) => ORIGIN + localize(path, to);
	// `<` is escaped so that no string can close the tag it is written in.
	const json = $derived(
		data && JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c')
	);
</script>

<svelte:head>
	<title>{full}</title>
	{#if description}<meta name="description" content={description} />{/if}
	{#if !index}
		<meta name="robots" content="noindex" />
	{:else}
		<link rel="canonical" href={address()} />
		{#each locales as other (other)}
			<link rel="alternate" hreflang={other} href={address(other)} />
		{/each}
		<link rel="alternate" hreflang="x-default" href={address(baseLocale)} />
	{/if}
	{#if feed}
		<link rel="alternate" type="application/atom+xml" {title} href={ORIGIN + feed} />
	{/if}
	{#if isBichig(locale)}
		<!-- eslint-disable svelte/no-at-html-tags -- escaped by scriptHtml -->
		{@html `<meta property="bg:title" content="${scriptHtml(shown(bgTitle))}"/>`}
		{@html `<meta property="bg:description" content="${scriptHtml(shown(bgDescription))}"/>`}
		<!-- eslint-enable svelte/no-at-html-tags -->
	{/if}
	<meta property="og:title" content={full} />
	{#if description}<meta property="og:description" content={description} />{/if}
	<meta property="og:type" content={type} />
	<meta property="og:url" content={address()} />
	<meta property="og:site_name" content={site} />
	<meta property="og:locale" content={OG_LOCALE[locale]} />
	{#each locales.filter((other) => other !== locale && OG_LOCALE[other] !== OG_LOCALE[locale]) as other (other)}
		<meta property="og:locale:alternate" content={OG_LOCALE[other]} />
	{/each}
	<meta property="og:image" content={ORIGIN + card.path} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={card.alt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image:alt" content={card.alt} />
	{#if json}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- built from data, `<` escaped -->
		{@html `<script type="application/ld+json">${json}</` + 'script>'}
	{/if}
</svelte:head>
