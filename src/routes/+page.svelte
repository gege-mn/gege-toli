<script lang="ts">
	// The home page, for now: the site's name and what it is. Search comes here.
	import { m } from '#lib/paraglide/messages.js';
	import { baseLocale, getLocale, isBichig, isVertical, SPOKEN } from '#lib/shell/locale.ts';
	import { ORIGIN } from '#lib/shell/site.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';

	const locale = getLocale();
	const vertical = isVertical(locale);
	const name = m.siteName({}, { locale: baseLocale });
</script>

<Seo
	title={m.seoHomeTitle()}
	description={m.seoHomeDescription()}
	path="/"
	bare
	data={{
		'@type': 'WebSite',
		name: m.siteName({}, { locale: SPOKEN }),
		alternateName: ['Gege Toli', name],
		url: ORIGIN + '/',
		// The bichig site's titles are Cyrillic.
		inLanguage: isBichig(locale) ? ['mn-Mong', 'mn-Cyrl'] : locale
	}}
/>

<section class={['home', vertical ? 'v' : 'h']}>
	{#if vertical}
		<h1><Text of={m.siteName} /></h1>
		<p class="lead"><Text of={m.siteDescription} /></p>
		<!-- Most readers of the bichig site read Cyrillic faster: here, where a
		     first visitor decides, the words stand beside the script too. -->
		<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
			{m.siteDescription({}, { locale: SPOKEN })}
		</p>
	{:else}
		<div class="words">
			<h1>{m.siteName()}</h1>
			<p class="lead">{m.siteDescription()}</p>
		</div>
		<Bichig text={name} size="display" class="art" />
	{/if}
</section>

<style>
	.home {
		display: flex;
	}

	/* In columns, from the left: the name, what it is, its Cyrillic. */
	.v {
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v h1 {
		margin: 0;
		font-size: clamp(2.75rem, min(8vw, 10vh), 5.5rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.1;
	}

	.v .lead {
		margin: 0;
		font-size: clamp(1.25rem, min(2.4vw, 3.2vh), 1.75rem);
	}

	.v .lead :global(.mongol) {
		--leading: 1.6;
		max-height: calc(100dvh - 6rem);
	}

	.gloss {
		max-height: 100%;
		margin: 0;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.3;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	/* Across: the name and what it is, and the name in the script beside them. */
	.h {
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
		min-height: min(60dvh, 32rem);
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 36rem;
	}

	.h h1 {
		margin: 0;
		font-size: var(--text-display);
		font-weight: 300;
		letter-spacing: -0.035em;
		line-height: var(--text-display--line-height);
	}

	.h .lead {
		margin: 0;
		color: var(--color-dim);
		font-size: var(--text-xl);
		line-height: var(--text-xl--line-height);
	}

	.h :global(.art) {
		color: var(--color-acc);
		font-size: clamp(4rem, 14vw, 9rem) !important;
		line-height: 1;
	}

	@media (width < 34rem) {
		.h {
			flex-direction: column-reverse;
			align-items: flex-start;
			justify-content: center;
			gap: 1.5rem;
		}

		.h :global(.art) {
			font-size: 4.5rem !important;
		}
	}
</style>
