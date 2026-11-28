<script lang="ts">
	// Results for a query in any script, grouped by how each entry matched: a
	// misspelling first, as "did you mean", then headwords, other spellings,
	// bichig, romanization, similar spellings and words that hold the query,
	// with entries of one spelling side by side, and rejected entries last.
	// With no query it is the home page's prompt. Never indexed: every query
	// would be a page.
	import { m } from '#lib/paraglide/messages.js';
	import { groupHits, type Group } from '#lib/search/results.ts';
	import { PLACEHOLDER } from '#lib/search/examples.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EntryItem from '#lib/ui/EntryItem.svelte';
	import Examples from '#lib/ui/Examples.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();

	const TITLE: Record<Group, Message> = {
		headword: m.search_groupHeadword,
		spelling: m.search_groupSpelling,
		bichig: m.search_groupBichig,
		roman: m.search_groupRoman,
		loose: m.search_groupLoose,
		substring: m.search_groupSubstring
	};

	const results = $derived(data.results);
	const grouped = $derived(results ? groupHits(results.hits) : null);
	const address = (q: string, offset: number) =>
		localize(`/search?q=${encodeURIComponent(q)}${offset > 0 ? `&offset=${offset}` : ''}`);
	const previous = $derived(
		results && results.offset > 0 ? Math.max(0, results.offset - results.limit) : null
	);
</script>

<Seo
	title={data.q ? `${data.q} · ${m.seoSearchTitle()}` : m.seoSearchTitle()}
	path={data.q ? `/search?q=${encodeURIComponent(data.q)}` : '/search'}
	index={false}
/>

<div class={['search-page', vertical ? 'v' : 'h']}>
	<header class="head">
		<h1><Text of={m.search_title} /></h1>
		<div class="field">
			<SearchBox q={data.q} placeholder={PLACEHOLDER} autofocus={!data.q} />
			{#if !results}
				<p class="prompt"><Text of={m.search_prompt} /></p>
				<Examples />
			{/if}
		</div>
	</header>

	{#if results && grouped}
		{#if results.hits.length === 0}
			<EmptyState title={m.search_noneTitle} text={m.search_noneHint} icon="search" class="none">
				{#snippet action()}
					<Button label={m.search_noneNew} href={localize('/new')} icon="plus" variant="primary" />
				{/snippet}
			</EmptyState>
		{/if}

		{#if grouped.didYouMean.length > 0}
			<section class="group mean" aria-labelledby="group-mean">
				<h2 id="group-mean"><Text of={m.search_didYouMean} /></h2>
				<ul class="entries">
					{#each grouped.didYouMean as hit (hit.id)}
						<li>
							<EntryItem entry={hit} size="lg">
								{#snippet note()}
									{#if hit.match.misspelling}
										<span class="typed">
											<Text of={m.search_misspelling} class="what" />
											<span class="wrong" aria-hidden="true">
												<Bichig text={hit.match.misspelling.bichig} size="sm" />
											</span>
											<s lang="mn-Latn">{hit.match.misspelling.roman}</s>
										</span>
									{/if}
								{/snippet}
							</EntryItem>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#each grouped.groups as group (group.kind)}
			<section class="group" aria-labelledby="group-{group.kind}">
				<h2 id="group-{group.kind}"><Text of={TITLE[group.kind]} /></h2>
				<ul class="entries">
					{#each group.rows as row (row[0].id)}
						<li class={['row', row.length > 1 && 'homographs']}>
							{#each row as hit (hit.id)}
								<EntryItem entry={hit} />
							{/each}
						</li>
					{/each}
				</ul>
			</section>
		{/each}

		{#if grouped.rejected.length > 0}
			<section class="group rejected" aria-labelledby="group-rejected">
				<h2 id="group-rejected"><Text of={m.search_groupRejected} /></h2>
				<ul class="entries">
					{#each grouped.rejected as hit (hit.id)}
						<li class="row"><EntryItem entry={hit} size="sm" /></li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if previous !== null || results.nextOffset !== null}
			<nav class="paging" aria-label={spoken(m.pages)}>
				{#if previous !== null}
					<Button
						label={m.previous}
						href={address(data.q, previous)}
						icon={vertical ? 'chevron-up' : 'chevron-left'}
						rel="prev"
					/>
				{/if}
				{#if results.nextOffset !== null}
					<Button
						label={m.next}
						href={address(data.q, results.nextOffset)}
						icon={vertical ? 'chevron-down' : 'chevron-right'}
						rel="next"
					/>
				{/if}
			</nav>
		{/if}
	{/if}
</div>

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

	.prompt {
		color: var(--color-dim);
	}

	.typed {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.wrong {
		display: inline-flex;
		color: var(--color-danger);
	}

	s {
		color: var(--color-danger);
	}

	/* Across: the field, then each group down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: clamp(1.75rem, 4vw, 2.5rem);
		max-width: 52rem;
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
	}

	.h .field {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	.h h2 {
		margin-bottom: 0.75rem;
		color: var(--color-dim);
		font-size: var(--text-sm);
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	.h .entries {
		display: grid;
		gap: 0.625rem;
	}

	/* Entries of one spelling stand side by side. */
	.h .row {
		display: grid;
		gap: 0.625rem;
	}

	.h .homographs {
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
	}

	.h .mean {
		padding: 1rem;
		border-radius: var(--radius-lg);
		background: color-mix(in srgb, var(--color-acc) 7%, transparent);
	}

	.h .mean h2 {
		color: var(--color-acc);
		font-size: var(--text-base);
	}

	.h .paging {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}

	.h .paging :global([rel='next']) {
		margin-left: auto;
	}

	/* In columns, from the left: the field, then each group, its title a
	   column and its entries rows that flow down and on into the next column. */
	.v {
		display: flex;
		align-items: stretch;
		gap: clamp(2rem, 5vw, 3.5rem);
		height: 100%;
	}

	.v .head,
	.v .group,
	.v .paging {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1.25rem;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v h2 {
		font-size: 1.375rem;
		font-weight: 400;
	}

	.v h1 :global(.mongol),
	.v h2 :global(.mongol),
	.v .prompt :global(.mongol) {
		--leading: 1.3;
		max-height: var(--room);
	}

	/* At the top of the page, level with the heading, as titem's fields are. */
	.v .field {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.v .prompt {
		font-size: 1.125rem;
	}

	.v .entries {
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		gap: 0.75rem;
		height: 100%;
		writing-mode: vertical-lr;
	}

	.v .row {
		display: flex;
		gap: 0.75rem;
		writing-mode: horizontal-tb;
	}

	.v .row > :global(*) {
		width: 17rem;
	}

	.v .mean {
		padding: 1rem;
		border-radius: var(--radius-lg);
		background: color-mix(in srgb, var(--color-acc) 7%, transparent);
	}

	.v .mean .entries > li {
		width: 19rem;
		writing-mode: horizontal-tb;
	}

	.v .paging {
		flex-direction: column;
		justify-content: center;
		align-self: center;
	}

	.v :global(.none) {
		align-self: center;
	}
</style>
