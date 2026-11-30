<script lang="ts">
	// The home page is the search, as titem's home leads with its tools: the
	// name, what it is, the field and words to try, with the name selected on
	// titem's dotted canvas beside them; then how many words the dictionary
	// holds and how far they are reviewed, the words ruled last (and the latest
	// changes, once there are any), and the ways to the rest of the site. On the
	// bichig site it is the same page turned: the same parts in the same order
	// are columns read from the left, all of one height, the field among them.
	import { m } from '#lib/paraglide/messages.js';
	import { PLACEHOLDER, SHORT_PLACEHOLDER } from '#lib/search/examples.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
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
	import EntryList from '#lib/ui/EntryList.svelte';
	import { EVENT_LABEL } from '#lib/ui/events.ts';
	import Examples from '#lib/ui/Examples.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumber } from '#lib/ui/format.ts';
	import type { IconName } from '#lib/ui/icons.ts';
	import LinkCards from '#lib/ui/LinkCards.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Selected from '#lib/ui/Selected.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);
	const name = m.siteName({}, { locale: baseLocale });

	// The name's tab says it in the page's own language; the bichig site's is the Cyrillic.
	const tagLocale = locale === 'en' ? 'en' : 'mn-MN';

	const REVIEW = ['ruled', 'proposed', 'unreviewed'] as const;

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

{#snippet stage()}
	<!-- The name selected on titem's dotted canvas, the family's look. -->
	<div class="stage dotted" aria-hidden="true">
		<Selected>
			{#snippet tag()}<span lang={tagLocale}>
					{m.siteName({}, { locale: tagLocale })}
				</span>{/snippet}
			<Bichig text={name} size="var(--art)" class="art" />
		</Selected>
	</div>
{/snippet}

{#snippet counts()}
	<section class="counts" aria-labelledby="home-counts">
		<h2 id="home-counts">
			<Text of={say(m.search_wordCount, { count: formatCount(data.counts.words) })} />
		</h2>
		<ul class="statuses">
			{#each REVIEW as status (status)}
				<li>
					<StatusBadge {status} />
					<span class="number"><Figure of={sayNumber(data.counts[status])} /></span>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

{#snippet lists()}
	{#if data.recent.length > 0}
		<EntryList label={m.search_recent} down={3} class="recent">
			{#snippet head()}<span class="label"><Text of={m.search_recent} /></span>{/snippet}
			{#each data.recent as change (change.event)}
				<EntryItem entry={change.entry} status={false}>
					{#snippet aside()}
						<span class="when">
							<Text of={EVENT_LABEL[change.type]} />
							<time datetime={change.at}><Figure of={sayDate(change.at)} /></time>
						</span>
					{/snippet}
				</EntryItem>
			{/each}
		</EntryList>
	{/if}
	{#if data.ruled.length > 0}
		<section class="ruled" aria-labelledby="home-ruled">
			<EntryList label={m.search_ruled} down={3}>
				{#snippet head()}
					<h2 id="home-ruled" class="label"><Text of={m.search_ruled} /></h2>
					<a class="all" href={localize('/changes')}><Text of={m.search_recentAll} /></a>
				{/snippet}
				{#each data.ruled as row (row.entry.id)}
					<EntryItem entry={row.entry} status={false}>
						{#snippet aside()}
							<time datetime={row.date}><Figure of={sayDate(row.date)} /></time>
						{/snippet}
					</EntryItem>
				{/each}
			</EntryList>
		</section>
	{:else}
		<Button label={m.search_recentAll} href={localize('/changes')} icon="changes" variant="quiet" />
	{/if}
{/snippet}

{#snippet paths()}
	<nav class="paths">
		<LinkCards
			label={m.search_paths}
			rows={vertical ? 3 : 1}
			items={PATHS.map((p) => ({
				href: localize(p.path),
				icon: p.icon,
				title: p.title,
				line: p.text
			}))}
		/>
	</nav>
{/snippet}

{#if vertical}
	<div class="home v">
		<div class="hero">
			<section class="intro" aria-labelledby="home-title">
				<h1 id="home-title"><Text of={m.siteName} /></h1>
				<p class="lead"><Text of={m.siteDescription} /></p>
			</section>
			<div class="find">
				<SearchBox size="lg" placeholder={PLACEHOLDER} short={SHORT_PLACEHOLDER} />
				<p class="ask"><Text of={m.search_scripts} /></p>
				<Examples />
			</div>
		</div>
		<div class="glance">
			{@render stage()}
			{@render counts()}
		</div>
		{@render lists()}
		{@render paths()}
	</div>
{:else}
	<div class="home h">
		<section class="hero" aria-labelledby="home-title">
			<div class="words">
				<h1 id="home-title">{m.siteName()}</h1>
				<p class="lead">{m.siteDescription()}</p>
			</div>
			<div class="find">
				<SearchBox size="lg" placeholder={PLACEHOLDER} />
				<p class="ask">{m.search_scripts()}</p>
				<Examples />
			</div>
			{@render stage()}
		</section>
		<div class="band">
			{@render counts()}
			<div class="lists">{@render lists()}</div>
		</div>
		{@render paths()}
	</div>
{/if}

<style>
	h1,
	h2,
	p {
		margin: 0;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ask {
		color: var(--color-dim);
	}

	.number {
		font-variant-numeric: tabular-nums;
	}

	.label {
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.all {
		color: var(--color-acc);
		font-weight: 500;
		text-decoration: none;
	}

	.all:hover {
		text-decoration: underline;
	}

	.when {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.stage {
		display: grid;
		place-items: center;
	}

	.stage :global(.art) {
		color: var(--color-ink);
		line-height: 1;
	}

	/* Air round the name as titem leaves it: the final e's tail sweeps left of
	   the column, past the line's own box. The tab stands over the middle. */
	.stage :global(.frame) {
		padding-inline: calc(var(--art) * 0.42) calc(var(--art) * 0.28);
	}

	.stage :global(.caption) {
		text-align: center;
	}

	/* ---------- across ---------- */

	.h {
		display: flex;
		flex-direction: column;
		gap: clamp(2.5rem, 5vw, 3.5rem);
		padding-top: clamp(0.5rem, 2vw, 1.5rem);
	}

	/* As titem's home: the words and the field on the left, the name selected
	   on its canvas beside them. */
	.h .hero {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(15rem, 20rem);
		grid-template-areas: 'words stage' 'find stage';
		align-items: end;
		gap: 1.75rem clamp(2rem, 5vw, 4rem);
	}

	.h .words {
		grid-area: words;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.h h1 {
		font-size: clamp(2.5rem, 5.5vw, 4.5rem);
		font-weight: 300;
		letter-spacing: -0.035em;
		line-height: 1.02;
	}

	.h .lead {
		color: var(--color-dim);
		font-size: clamp(1.125rem, 1.8vw, 1.375rem);
		line-height: 1.35;
	}

	.h .find {
		grid-area: find;
		align-self: start;
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		max-width: 42rem;
	}

	.h .find :global(.search) {
		max-width: none;
	}

	.h .ask {
		font-size: 0.9375rem;
	}

	.h .stage {
		--art: clamp(3rem, 5.5vw, 4.5rem);
		grid-area: stage;
		align-self: stretch;
		min-height: 16rem;
		padding: 1.5rem;
	}

	/* The numbers beside the words ruled last. */
	.h .band {
		display: grid;
		grid-template-columns: minmax(14rem, 1fr) minmax(0, 2.4fr);
		align-items: start;
		gap: 2rem clamp(2rem, 5vw, 3.5rem);
	}

	.h .counts {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding-top: 0.5rem;
	}

	.h .counts h2 {
		font-size: clamp(2rem, 4vw, 2.75rem);
		font-weight: 300;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}

	.h .statuses li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.625rem 0;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .statuses li:first-child {
		border-top: 1px solid var(--color-hairline);
	}

	.h .statuses .number {
		font-size: 1.0625rem;
		font-weight: 500;
	}

	.h .lists {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.h .lists :global(.head) {
		align-items: center;
	}

	@media (width < 56rem) {
		.h .band {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* A phone, or a window too short for the canvas: the field comes first,
	   and the name's canvas, which only shows the family's look, goes. */
	@media (width < 48rem), (height < 34rem) {
		.h .hero {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'words' 'find';
			gap: 1.25rem;
		}

		.h .stage {
			display: none;
		}
	}

	@media (height < 34rem) {
		.h {
			padding-top: 0;
		}

		.h h1 {
			font-size: 2.25rem;
		}

		.h .words {
			flex-flow: row wrap;
			align-items: baseline;
			gap: 0 1rem;
		}

		/* The field's own hint names the scripts. */
		.h .ask {
			display: none;
		}
	}

	/* ---------- in columns ---------- */

	/* From the left: the name and what it is, the field and what to try in it;
	   the name's canvas over the numbers; the words ruled last; the ways on.
	   Each is as tall as the page. */
	.v {
		--field: 100%;
		display: flex;
		align-items: stretch;
		gap: clamp(1.5rem, 3vw, 2.75rem);
		height: 100%;
	}

	.v .hero,
	.v .intro,
	.v .find {
		display: flex;
		flex: none;
		gap: clamp(0.75rem, 1.5vw, 1.25rem);
		height: 100%;
	}

	.v .intro {
		align-items: flex-start;
	}

	.v h1 {
		font-size: clamp(2.25rem, min(6vw, 10vh), 5.5rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.15;
		max-height: var(--room);
	}

	.v .lead {
		font-size: clamp(1.125rem, 1.6vw, 1.375rem);
	}

	.v .ask {
		font-size: 1.0625rem;
	}

	.v .lead :global(.mongol),
	.v .ask :global(.mongol) {
		--leading: 1.5;
		max-height: var(--room);
	}

	.v .find {
		align-items: flex-start;
	}

	.v .glance {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 1.5rem;
		width: clamp(15rem, 20vw, 19rem);
		height: 100%;
	}

	.v .stage {
		flex: 1;
		min-height: 0;
		container-type: size;
	}

	/* The name stands about four of its sizes tall, under the frame's tag. */
	.v .stage :global(.art) {
		font-size: var(--art) !important;
	}

	.v .stage :global(*) {
		--art: clamp(2rem, calc((100cqh - 6.5rem) / 4.1), 5.5rem);
	}

	/* The rows of the numbers turned: a column each, the badge at its head and
	   the number at its foot, all the feet level. */
	.v .counts {
		display: flex;
		flex: none;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.v .counts h2 {
		font-size: 2.25rem;
		font-weight: 400;
	}

	.v .counts h2 :global(.mongol) {
		--leading: 1.15;
		max-height: var(--room);
	}

	.v .statuses {
		display: flex;
	}

	.v .statuses li {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding-inline: 0.75rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .statuses li:last-child {
		border-right: 1px solid var(--color-hairline);
	}

	.v .statuses .number {
		font-size: 1.0625rem;
		font-weight: 500;
	}

	.v .label :global(.mongol),
	.v .all :global(.mongol),
	.v .when :global(.mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	.v .all {
		margin-top: auto;
		padding-inline: 0.6875rem;
	}

	.v .ruled {
		display: flex;
		flex: none;
		height: 100%;
	}

	.v .when {
		flex-direction: column;
	}

	.v .paths {
		flex: none;
		height: 100%;
	}

	@media (height < 44rem) {
		.v .stage {
			display: none;
		}

		.v .glance {
			width: auto;
		}
	}
</style>
