<script lang="ts">
	// The home page is the search: the field, words to try, how many words the
	// dictionary holds and how far each is reviewed, the latest changes, and the
	// ways to the rest of the site. On the bichig site the same parts stand as
	// columns on the canvas, read from the left.
	import { m } from '#lib/paraglide/messages.js';
	import { PLACEHOLDER } from '#lib/search/examples.ts';
	import {
		baseLocale,
		getLocale,
		isBichig,
		isVertical,
		localize,
		SPOKEN
	} from '#lib/shell/locale.ts';
	import { siteOrigin } from '#lib/shell/site.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EntryItem from '#lib/ui/EntryItem.svelte';
	import Examples from '#lib/ui/Examples.svelte';
	import { formatDate, formatNumber } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);
	const name = m.siteName({}, { locale: baseLocale });

	const STATUSES = ['ruled', 'proposed', 'unreviewed', 'rejected'] as const;

	const CHANGE: Record<string, Message> = {
		'word.create': m.search_changeCreate,
		'word.edit': m.search_changeEdit,
		'word.split': m.search_changeSplit
	};

	const PATHS: { path: string; icon: IconName; title: Message; text: Message }[] = [
		{
			path: '/suggestions',
			icon: 'suggest',
			title: m.navSuggestions,
			text: m.search_pathSuggestions
		},
		{ path: '/download', icon: 'download', title: m.navDownload, text: m.search_pathDownload },
		{ path: '/about', icon: 'about', title: m.navAbout, text: m.search_pathAbout }
	];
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
		inLanguage: isBichig(locale) ? ['mn-Mong', 'mn-Cyrl'] : locale,
		potentialAction: {
			'@type': 'SearchAction',
			target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}${localize('/search')}?q={q}` },
			'query-input': 'required name=q'
		}
	}}
/>

<div class={['home', vertical ? 'v' : 'h']}>
	<section class="hero" aria-labelledby="home-title">
		<div class="titles">
			{#if vertical}
				<h1 id="home-title"><Text of={m.siteName} /></h1>
				<p class="lead"><Text of={m.siteDescription} /></p>
				<!-- Most readers of the bichig site read Cyrillic faster: here, where a
				     first visitor decides, the words stand beside the script too. -->
				<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
					{m.siteDescription({}, { locale: SPOKEN })}
				</p>
			{:else}
				<div class="words">
					<h1 id="home-title">{m.siteName()}</h1>
					<p class="lead">{m.siteDescription()}</p>
				</div>
				<Bichig text={name} size="display" class="art" />
			{/if}
		</div>
		<div class="find">
			{#if vertical}
				<p class="ask"><Text of={m.search_scripts} /></p>
			{/if}
			<div class="field">
				<SearchBox size="lg" placeholder={PLACEHOLDER} />
				{#if !vertical}<p class="ask">{m.search_scripts()}</p>{/if}
				<Examples />
			</div>
		</div>
	</section>

	<section class="counts" aria-labelledby="home-counts">
		<h2 id="home-counts"><Text of={m.search_counts} /></h2>
		<div class="total">
			<span class="number upright-number">{formatNumber(data.counts.total)}</span>
			<span class="label"><Text of={m.search_countTotal} /></span>
		</div>
		<ul class="statuses">
			{#each STATUSES as status (status)}
				<li>
					<StatusBadge {status} />
					<span class="number upright-number">{formatNumber(data.counts[status])}</span>
				</li>
			{/each}
		</ul>
	</section>

	<section class="recent" aria-labelledby="home-recent">
		<h2 id="home-recent"><Text of={m.search_recent} /></h2>
		{#if data.recent.length === 0}
			<p class="empty"><Text of={m.search_recentEmpty} /></p>
		{:else}
			<ol class="changes">
				{#each data.recent as change (change.event)}
					<li>
						<EntryItem entry={change.entry} size="sm">
							{#snippet note()}
								<span class="change">
									<Text of={CHANGE[change.type] ?? m.search_changeEdit} />
									<time class="upright-number" datetime={change.at}>{formatDate(change.at)}</time>
								</span>
							{/snippet}
						</EntryItem>
					</li>
				{/each}
			</ol>
		{/if}
		<Button label={m.search_recentAll} href={localize('/changes')} icon="changes" variant="quiet" />
	</section>

	<nav class="paths" aria-labelledby="home-paths">
		<h2 id="home-paths" class="vh">{spoken(m.search_paths)}</h2>
		<ul>
			{#each PATHS as p (p.path)}
				<li>
					<a class="path" href={localize(p.path)}>
						<span class="icon"><Icon name={p.icon} size={22} /></span>
						<span class="title"><Text of={p.title} /></span>
						<span class="text"><Text of={p.text} /></span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</div>

<style>
	h1,
	h2,
	p {
		margin: 0;
	}

	ul,
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.number {
		font-variant-numeric: tabular-nums;
		font-weight: 300;
		letter-spacing: -0.02em;
	}

	.path {
		display: flex;
		color: inherit;
		text-decoration: none;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		transition: border-color 0.18s;
	}

	.path:hover {
		border-color: var(--color-acc);
	}

	.path .icon {
		display: flex;
		color: var(--color-acc);
	}

	.path .text,
	.ask,
	.empty {
		color: var(--color-dim);
	}

	.change {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	/* Across: the name and the field first, then the numbers and the latest
	   changes side by side, then the ways on. */
	.h {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
		gap: clamp(2rem, 5vw, 3.5rem) clamp(1.5rem, 4vw, 3rem);
	}

	.h .hero {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		gap: 2rem;
		padding-top: clamp(0rem, 4vh, 2.5rem);
	}

	.h .titles {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
	}

	.h .words {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 36rem;
	}

	.h h1 {
		font-size: var(--text-display);
		font-weight: 300;
		letter-spacing: -0.035em;
		line-height: var(--text-display--line-height);
	}

	.h .lead {
		color: var(--color-dim);
		font-size: var(--text-xl);
		line-height: var(--text-xl--line-height);
	}

	.h :global(.art) {
		color: var(--color-acc);
		font-size: clamp(3.5rem, 11vw, 7.5rem) !important;
		line-height: 1;
	}

	.h .field {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		max-width: 40rem;
	}

	.h .ask {
		font-size: 0.9375rem;
	}

	.h h2 {
		margin-bottom: 1rem;
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.h .total {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		margin-bottom: 1.25rem;
	}

	.h .total .number {
		font-size: clamp(2.5rem, 6vw, 3.5rem);
		line-height: 1;
	}

	.h .total .label {
		color: var(--color-dim);
	}

	.h .statuses {
		display: grid;
		gap: 0.625rem;
	}

	.h .statuses li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		max-width: 18rem;
		padding-bottom: 0.625rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .statuses .number {
		font-size: var(--text-lg);
		font-weight: 500;
	}

	.h .recent {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.h .recent h2 {
		margin-bottom: 0.25rem;
	}

	.h .changes {
		display: grid;
		gap: 0.625rem;
		width: 100%;
	}

	.h .paths {
		grid-column: 1 / -1;
	}

	.h .paths ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 1rem;
	}

	.h .path {
		flex-direction: column;
		gap: 0.375rem;
		height: 100%;
		padding: 1.25rem;
	}

	.h .path .icon {
		margin-bottom: 0.375rem;
	}

	.h .path .title {
		font-weight: 600;
	}

	.h .path .text {
		font-size: 0.9375rem;
	}

	@media (width < 48rem) {
		.h {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (width < 34rem) {
		.h .titles {
			flex-direction: column-reverse;
			align-items: flex-start;
			gap: 1rem;
		}

		.h :global(.art) {
			font-size: 4rem !important;
		}
	}

	/* In columns, from the left: the name and what it is, the field, the
	   numbers, the latest changes, the ways on. Every block is as tall as the
	   canvas lets it be, and no taller. */
	.v {
		display: flex;
		align-items: stretch;
		gap: clamp(2.5rem, 6vw, 5rem);
		height: 100%;
	}

	.v section,
	.v nav,
	.v .titles,
	.v .find {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: clamp(1rem, 2.5vw, 1.75rem);
		max-height: 100%;
	}

	.v .hero {
		gap: clamp(2rem, 5vw, 4rem);
	}

	.v h1 {
		font-size: clamp(2.75rem, min(8vw, 10vh), 5.5rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.1;
		max-height: calc(100dvh - 4rem);
	}

	.v .lead {
		font-size: clamp(1.25rem, min(2.4vw, 3.2vh), 1.75rem);
	}

	.v .lead :global(.mongol),
	.v .ask :global(.mongol),
	.v .empty :global(.mongol) {
		--leading: 1.6;
		max-height: calc(100dvh - 6rem);
	}

	.gloss {
		max-height: 100%;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.3;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	/* The field lies flat, standing at the height a hand reaches first. */
	.v .find {
		align-self: center;
	}

	.v .find .ask {
		font-size: 1.125rem;
	}

	.v .field {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.v h2 {
		font-size: 1.375rem;
		font-weight: 400;
	}

	.v h2 :global(.mongol) {
		--leading: 1.3;
		max-height: calc(100dvh - 4rem);
	}

	/* The numbers stand upright: the total large, each status under its badge. */
	.v .total {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
	}

	.v .total .number {
		font-size: clamp(2rem, min(5vw, 7vh), 3.25rem);
		line-height: 1;
	}

	.v .total .label {
		font-size: 1.125rem;
	}

	.v .total .label :global(.mongol) {
		--leading: 1.3;
	}

	.v .statuses {
		display: flex;
		gap: 0.75rem;
	}

	.v .statuses li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.625rem;
	}

	.v .statuses .number {
		font-size: 1.125rem;
		font-weight: 500;
	}

	/* The latest changes: rows that flow down a column, then into the next. */
	.v .changes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		height: 100%;
		writing-mode: vertical-lr;
	}

	.v .changes li {
		width: 17rem;
		writing-mode: horizontal-tb;
	}

	.v .recent :global(.button) {
		align-self: flex-end;
	}

	.v .paths ul {
		display: flex;
		gap: 0.75rem;
		height: 100%;
	}

	.v .path {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.875rem;
		height: 100%;
		max-height: 26rem;
		padding: 1.25rem 1rem;
	}

	.v .path .title {
		font-size: 1.25rem;
	}

	.v .path .text {
		font-size: 1rem;
	}

	.v .path :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}
</style>
