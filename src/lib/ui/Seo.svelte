<script lang="ts">
	// What search engines and shared links are told about a page: its title and
	// description (Cyrillic and Latin on the bichig site, since that is what
	// people search with, from the `seo...` messages), its one proper address
	// in its own language, and the same page in the others, with bichig, the
	// site as it first opens, for everyone else. Every page renders one.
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

	const ORIGIN = $derived(siteOrigin());

	type Props = {
		/** The page's own title; the site's name is put after it unless `bare`. */
		title: string;
		description?: string;
		/** The page's address as bichig has it, from the root, perhaps with a query. */
		path: string;
		/** False keeps the page out of search results: searches, errors, private pages. */
		index?: boolean;
		bare?: boolean;
		/** A picture for shared links, 1200 x 630 PNG, from the root of the site; the site's card by default. */
		image?: string;
		/** What the picture shows, read out where it cannot be seen. */
		imageAlt?: string;
		type?: 'website' | 'article' | 'profile';
		/** Structured data (schema.org), written into the page as JSON-LD. */
		data?: Record<string, unknown>;
	};

	let {
		title,
		description,
		path,
		index = true,
		bare = false,
		image = CARD,
		imageAlt,
		type = 'website',
		data
	}: Props = $props();

	const locale = getLocale();
	// The card's words are Cyrillic; its description is the bichig site's in Cyrillic too.
	const said = isBichig(locale) ? SPOKEN : locale;
	const alt = $derived(
		imageAlt ?? `${m.siteName({}, { locale: said })}: ${m.siteDescription({}, { locale: said })}`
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
	<meta property="og:title" content={full} />
	{#if description}<meta property="og:description" content={description} />{/if}
	<meta property="og:type" content={type} />
	<meta property="og:url" content={address()} />
	<meta property="og:site_name" content={site} />
	<meta property="og:locale" content={OG_LOCALE[locale]} />
	{#each locales.filter((other) => other !== locale && OG_LOCALE[other] !== OG_LOCALE[locale]) as other (other)}
		<meta property="og:locale:alternate" content={OG_LOCALE[other]} />
	{/each}
	<meta property="og:image" content={ORIGIN + image} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={alt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image:alt" content={alt} />
	{#if json}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- built from data, `<` escaped -->
		{@html `<script type="application/ld+json">${json}</` + 'script>'}
	{/if}
</svelte:head>
