<script lang="ts">
	// The home page is the dictionary open at a word: today's, as its own page shows it, with the
	// shelf it stands on at the foot of the window, and beside it the ways into the rest: proper
	// names, paired words, idioms, proverbs, abbreviations.
	import Entry from '#lib/entry/Entry.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Shelf from '#lib/shelf/Shelf.svelte';
	import {
		baseLocale,
		getLocale,
		isBichig,
		isVertical,
		localize,
		SPOKEN
	} from '#lib/shell/locale.ts';
	import { PARTS } from '#lib/shell/nav.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import { siteOrigin } from '#lib/shell/site.ts';
	import Copy from '#lib/ui/Copy.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);
	const ORIGIN = $derived(siteOrigin());
	const today = $derived(data.today);
</script>

<Seo
	title={m.seoHomeTitle()}
	description={m.seoHomeDescription()}
	path="/"
	bare
	data={{
		'@type': 'WebSite',
		name: m.siteName({}, { locale: SPOKEN }),
		alternateName: ['Gege Toli', m.siteName({}, { locale: baseLocale })],
		url: ORIGIN + '/',
		// The bichig site's titles are Cyrillic.
		inLanguage: isBichig(locale) ? ['mn-Mong', 'mn-Cyrl'] : locale,
		potentialAction: {
			'@type': 'SearchAction',
			target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}${localize('/search')}?q={q}` },
			'query-input': 'required name=q'
		}
	}}
/>

<h1 class="vh">{m.siteDescription({}, { locale: isBichig(locale) ? SPOKEN : locale })}</h1>

{#snippet parts()}
	<nav class={['parts', vertical ? 'v' : 'h']}>
		<p class="what"><Text of={m.siteDescription} /></p>
		<ul>
			{#each PARTS.filter(({ part }) => data.parts[part] > 0) as { part, path, label } (part)}
				<li>
					<a href={localize(path)}>
						<Text of={label} />
						<span class="figure">{formatCount(data.parts[part])}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/snippet}

{#if today}
	<Entry
		word={today.word}
		definitions={today.definitions}
		over={m.home_today}
		level={2}
		brief
		aside={parts}
	>
		{#snippet acts()}
			<Copy text={today.word.bichig} what={m.word_copyBichig} />
			<a href={localize(`/w/${today.word.id}`)}><Text of={m.entry_details} /></a>
		{/snippet}
	</Entry>
	<div class="standing"><Shelf shelf={today.shelf} current={today.word.id} /></div>
{:else}
	<div class="bare">{@render parts()}</div>
{/if}

<style>
	.parts {
		font-size: 1.1875rem;
	}

	p {
		margin: 0;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.what {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	a {
		color: var(--color-ink);
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.figure {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.h ul {
		margin-top: 0.75rem;
	}

	.h a {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 2.5rem;
		padding-block: 0.5rem;
	}

	.v,
	.v ul {
		display: flex;
		gap: 1.5rem 1.25rem;
	}

	.v ul {
		flex-wrap: wrap;
	}

	.v a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.625rem;
	}

	.v :global(.mongol) {
		--leading: 1.3;
		white-space: nowrap;
	}

	.v ul {
		font-size: 1.4375rem;
	}

	.v .what {
		font-size: 1.0625rem;
	}

	.bare {
		padding: 3rem var(--gutter);
	}

	.bare > .h {
		max-width: 26rem;
	}

	@media (width >= 75rem) {
		.v ul {
			flex-wrap: nowrap;
		}
	}

	@media (width >= 48rem) and (height >= 48rem) {
		.standing {
			position: sticky;
			bottom: 0;
			z-index: 10;
		}
	}
</style>
