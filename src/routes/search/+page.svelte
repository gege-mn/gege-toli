<script lang="ts">
	// Results for a query in any script, as titem's name finder lists names: the
	// heading and the field in one row, what was asked and how many were found,
	// then the entries on a panel. A misspelling the query was comes first, as
	// "did you mean"; then the entries by how they matched (labelled only when
	// there is more than one way), rejected entries last; then the pages. A
	// query that finds nothing says so in its own words and offers the words
	// that start as it does. With no query it is the home page's prompt. Never
	// indexed: every query would be a page.
	import { m } from '#lib/paraglide/messages.js';
	import { groupHits, type Group } from '#lib/search/results.ts';
	import { PLACEHOLDER, SHORT_PLACEHOLDER } from '#lib/search/examples.ts';
	import { MAX_COUNT, MAX_OFFSET } from '#lib/search/sql.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EntryItem from '#lib/ui/EntryItem.svelte';
	import EntryList from '#lib/ui/EntryList.svelte';
	import Examples from '#lib/ui/Examples.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Pagination from '#lib/ui/Pagination.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say, type Message } from '#lib/ui/words.ts';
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
	// Labels say how the entries matched, which is worth saying only when they differ.
	const labelled = $derived(
		grouped
			? grouped.groups.length + (grouped.rejected.length > 0 ? 1 : 0) > 1 ||
					grouped.didYouMean.length > 0
			: false
	);
	const found = $derived(
		results
			? results.total >= MAX_COUNT
				? `${formatCount(MAX_COUNT)}+`
				: formatCount(results.total)
			: ''
	);
	const page = $derived(results && results.limit > 0 ? results.offset / results.limit + 1 : 1);
	const pages = $derived(
		results && results.limit > 0
			? Math.min(
					Math.ceil(results.total / results.limit),
					Math.floor(MAX_OFFSET / results.limit) + 1
				)
			: 1
	);
	const address = (q: string, offset: number) =>
		localize(`/search?q=${encodeURIComponent(q)}${offset > 0 ? `&offset=${offset}` : ''}`);
</script>

<Seo
	title={data.q ? `${data.q} · ${m.seoSearchTitle()}` : m.seoSearchTitle()}
	bgTitle={m.search_title}
	path={data.q ? `/search?q=${encodeURIComponent(data.q)}` : '/search'}
	index={false}
/>

<div class={['search-page', vertical ? 'v' : 'h']}>
	<h1><Text of={m.search_title} /></h1>
	<div class="main">
		<div class="field">
			<SearchBox
				q={data.q}
				placeholder={PLACEHOLDER}
				short={SHORT_PLACEHOLDER}
				autofocus={!data.q}
			/>
			{#if !results}
				<div class="start">
					<p class="prompt"><Text of={m.search_scripts} /></p>
					<Examples />
				</div>
			{/if}
		</div>

		{#if results && grouped}
			<div class="body">
				{#if results.hits.length === 0}
					<section class="none" aria-labelledby="none-title">
						<span class="mark"><Icon name="search" size={22} /></span>
						<h2 id="none-title"><Text of={say(m.search_none, { q: data.q })} /></h2>
						<p class="hint"><Text of={m.search_noneHint} /></p>
						<div class="action">
							<Button
								label={m.search_noneNew}
								href={localize('/new')}
								icon="plus"
								variant="primary"
							/>
						</div>
					</section>

					{#if data.near}
						<EntryList label={m.search_near} class="list">
							{#snippet head()}
								<span class="label"><Text of={m.search_near} /></span>
								<span class="quiet">
									<Text of={say(m.search_nearHint, { q: data.near?.q ?? '' })} />
								</span>
							{/snippet}
							{#each data.near.hits as hit (hit.id)}
								<EntryItem entry={hit} />
							{/each}
						</EntryList>
					{:else}
						<Examples class="tries" />
					{/if}
				{:else}
					<p class="found">
						<span class="query" lang={vertical ? undefined : 'mn'}>«{data.q}»</span>
						<span class="count"><Text of={say(m.search_found, { count: found })} /></span>
					</p>
				{/if}

				{#if grouped.didYouMean.length > 0}
					<EntryList label={m.search_didYouMean} tone="accent" class="list">
						{#snippet head()}<span class="label"><Text of={m.search_didYouMean} /></span>{/snippet}
						{#each grouped.didYouMean as hit (hit.id)}
							{#snippet misspelt()}
								{#if hit.match.misspelling}
									<span class="typed">
										<Text of={m.search_misspelling} />
										<span class="wrong" aria-hidden="true">
											<Bichig text={hit.match.misspelling.bichig} size="1rem" />
										</span>
										<s lang="mn-Latn">{hit.match.misspelling.roman}</s>
									</span>
								{/if}
							{/snippet}
							<!-- In columns the panel's question says it: the misspelling, typed just
							     now, is not shown again. -->
							<EntryItem entry={hit} note={vertical ? undefined : misspelt} />
						{/each}
					</EntryList>
				{/if}

				{#each grouped.groups as group (group.kind)}
					{#snippet title()}<span class="label"><Text of={TITLE[group.kind]} /></span>{/snippet}
					<EntryList label={TITLE[group.kind]} head={labelled ? title : undefined} class="list">
						{#each group.rows.flat() as hit (hit.id)}
							<EntryItem entry={hit} />
						{/each}
					</EntryList>
				{/each}

				{#if grouped.rejected.length > 0}
					<EntryList label={m.search_groupRejected} class="list">
						{#snippet head()}<span class="label">
								<Text of={m.search_groupRejected} />
							</span>{/snippet}
						{#each grouped.rejected as hit (hit.id)}
							<EntryItem entry={hit} />
						{/each}
					</EntryList>
				{/if}

				<Pagination
					{page}
					{pages}
					href={(n) => address(data.q, (n - 1) * results.limit)}
					class="paging"
				/>
			</div>
		{/if}
	</div>
</div>

<style>
	h1,
	h2,
	p {
		margin: 0;
	}

	.prompt,
	.hint,
	.quiet {
		color: var(--color-dim);
	}

	.label {
		color: var(--color-ink);
		font-weight: 600;
	}

	.query {
		font-weight: 600;
	}

	.count {
		color: var(--color-dim);
	}

	.typed {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.wrong,
	s {
		display: inline-flex;
		color: var(--color-danger);
	}

	.mark {
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 1rem;
		background: var(--color-wash);
		color: var(--color-dim);
	}

	/* ---------- across ---------- */

	/* As titem's name finder: the heading and the field in one row, then the
	   lists under them, as wide as the page. */
	.h {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: start;
		gap: 1.25rem 2rem;
	}

	.h .main {
		display: contents;
	}

	.h h1 {
		padding-top: 0.375rem;
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		white-space: nowrap;
	}

	.h .field {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	.h .field :global(.search) {
		max-width: none;
	}

	.start {
		display: flex;
		gap: 0.875rem;
	}

	.h .start {
		flex-direction: column;
	}

	.h .prompt {
		font-size: 0.9375rem;
	}

	.h .body {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.h .found {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.625rem;
		font-size: 1.0625rem;
	}

	.h .none {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: start;
		gap: 0.375rem 1rem;
		max-width: 46rem;
		padding: 0.5rem 0;
	}

	.h .none .mark {
		grid-row: span 3;
	}

	.h .none h2 {
		padding-top: 0.25rem;
		font-size: var(--text-xl);
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.h .none .hint {
		font-size: 1rem;
		line-height: 1.5;
	}

	.h .none .action {
		padding-top: 0.5rem;
	}

	.h :global(.tries) {
		margin-top: 0.75rem;
	}

	.h :global(.paging) {
		padding-top: 0.5rem;
	}

	@media (width < 48rem) {
		.h {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
		}

		.h h1 {
			padding-top: 0;
		}
	}

	/* ---------- in columns ---------- */

	/* From the left: the heading; then the field lying flat at the top, level
	   with it, and under the field what was found, the lists and the pages,
	   so that even a phone shows results on its first screen, as titem's name
	   page shows its spelling under the field. */
	.v {
		--field: min(30rem, calc(100vw - var(--rail) - 2 * var(--space) - 5.25rem));
		--above: 4.75rem;
		display: flex;
		align-items: stretch;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v h1 {
		flex: none;
		padding-top: 0.25rem;
		font-size: clamp(1.875rem, min(3.4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
		max-height: var(--room);
	}

	.v .main {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 1rem;
		height: 100%;
	}

	.v .field {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 1rem;
		width: var(--field);
	}

	.v .prompt {
		font-size: 1.0625rem;
	}

	.v .prompt :global(.mongol) {
		--leading: 1.4;
		max-height: calc(var(--room) - var(--above));
	}

	/* The chips go down beside their label, so a phone has them on the canvas. */
	.v .start {
		width: max-content;
		align-items: flex-start;
		gap: 1.25rem;
	}

	.v .start :global(.examples ul) {
		flex-direction: column;
		align-items: flex-start;
	}

	/* The canvas's height less the field's above it. */
	.v .body {
		--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - var(--above));
		display: flex;
		flex: 1;
		align-items: stretch;
		gap: 1.25rem;
		min-height: 0;
	}

	.v .found,
	.v .none {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 0.375rem;
		max-height: 100%;
	}

	.v .count :global(.mongol),
	.v :global(.list .head .mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	.v .none :global(.mongol) {
		--leading: 1.4;
		max-height: calc(var(--room) - 0.75rem);
	}

	/* What was asked lies in its own column, as data does; how many beside it. */
	.v .found {
		padding-top: 0.25rem;
		font-size: 1.0625rem;
	}

	.v .query {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .none {
		gap: 0.875rem;
		padding-top: 0.25rem;
	}

	.v .none .mark {
		display: none;
	}

	.v .none h2 {
		font-size: 1.5rem;
		font-weight: 400;
	}

	.v .none .hint {
		font-size: 1.0625rem;
	}

	.v :global(.paging) {
		flex: none;
		align-self: flex-start;
	}

	.v :global(.tries) {
		flex: none;
	}

	/* A phone on its side: what to try beside how to search, not under it, and
	   what no results say beside the field. */
	@media (height < 34rem) {
		.v .field {
			flex-flow: row wrap;
			align-content: flex-start;
		}

		.v .prompt :global(.mongol) {
			max-height: calc(var(--room) - 5rem);
		}

		.v .field :global(.examples) {
			flex: 1;
			min-width: 0;
		}

		.v .main:has(.none) {
			--above: 0rem;
			flex-direction: row;
		}
	}
</style>
