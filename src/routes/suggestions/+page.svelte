<script lang="ts">
	// The suggestions, by state, newest first, in one panel as titem lists them. The address may
	// narrow it to one word's or one person's; the page names which, with a way back to all.
	import { m } from '#lib/paraglide/messages.js';
	import PageHead from '#lib/editorial/PageHead.svelte';
	import { listPath } from '#lib/editorial/paths.ts';
	import SuggestionItem from '#lib/editorial/SuggestionItem.svelte';
	import { seoText, STATE_LABEL } from '#lib/editorial/words.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Person from '#lib/editorial/Person.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();

	type Query = {
		tab?: string;
		entry?: number | null;
		person?: number | null;
		before?: number | null;
	};

	/** The list's address, as bichig has it, with what is not the default left out. */
	const path = (q: Query) => listPath('/suggestions', q);

	const filter = $derived({ entry: data.wordId, person: data.actor });
	const tabs = $derived(
		(
			[
				['open', STATE_LABEL.open],
				['proposed', STATE_LABEL.proposed],
				['pending', m.ed_tabPending],
				['decided', m.ed_tabDecided]
			] as const
		).map(([tab, label]) => ({
			href: localize(path({ tab, ...filter })),
			label,
			current: data.tab === tab
		}))
	);
	const filtered = $derived(data.wordId !== null || data.actor !== null);
</script>

<Seo
	title={seoText(m.navSuggestions)}
	description={seoText(m.ed_listDescription)}
	bgTitle={m.navSuggestions}
	bgDescription={m.ed_listLead}
	path={path({ tab: data.tab, ...filter, before: data.before })}
	index={!filtered && data.before === null}
/>

<div class={['page', vertical ? 'v' : 'h']}>
	<PageHead title={m.navSuggestions} lead={m.ed_listLead}>
		{#snippet after()}
			<Button label={m.ed_newTitle} href={localize('/new')} variant="primary" icon="plus" />
		{/snippet}
	</PageHead>

	<div class="controls">
		<TabLinks label={m.ed_tabs} {tabs} />
		{#if filtered}
			<p class="filter">
				<span class="filter-label">
					<Text of={data.wordId !== null ? m.ed_forWord : m.ed_byPerson} />
				</span>
				{#if data.wordId !== null}
					<a class="filter-word" href={localize(`/w/${data.wordId}`)}>
						{#if data.filterWord}
							<Bichig text={data.filterWord.bichig} twin={data.filterWord.cyrillic} size="md" />
							{#if !vertical}<span lang="mn-Cyrl">{data.filterWord.cyrillic}</span>{/if}
						{/if}
					</a>
				{/if}
				{#if data.actor !== null}<Person id={data.actor} people={data.people} />{/if}
				<a class="clear" href={localize(path({ tab: data.tab }))}>
					<Icon name="close" size={16} />
					<Text of={m.ed_filterClear} />
				</a>
			</p>
		{/if}
	</div>

	{#if data.items.length === 0}
		<EmptyState title={m.ed_listEmpty} text={m.ed_listEmptyHint}>
			{#snippet action()}
				<Button label={m.ed_newTitle} href={localize('/new')} icon="plus" />
			{/snippet}
		</EmptyState>
	{:else}
		<ul class="list panel">
			{#each data.items as item (item.id)}
				<SuggestionItem {item} people={data.people} />
			{/each}
		</ul>
	{/if}

	{#if data.next !== null || data.before !== null}
		<nav class="more" aria-label={spoken(m.pages)}>
			{#if data.before !== null}
				<Button
					label={m.ed_newest}
					href={localize(path({ tab: data.tab, ...filter }))}
					icon={vertical ? 'chevron-up' : 'chevron-left'}
					variant="quiet"
				/>
			{/if}
			{#if data.next !== null}
				<Button
					label={m.ed_older}
					href={localize(path({ tab: data.tab, ...filter, before: data.next }))}
					icon={vertical ? 'chevron-down' : 'chevron-right'}
					rel="next"
				/>
			{/if}
		</nav>
	{/if}
</div>

<style>
	.page {
		display: flex;
		gap: 1.5rem;
	}

	.controls,
	.list,
	.more {
		display: flex;
		gap: 0.75rem;
	}

	.list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.panel {
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
	}

	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
		margin: 0;
	}

	.filter-label {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.filter-word {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-ink);
		font-weight: 600;
		text-decoration: none;
	}

	.filter-word:hover {
		color: var(--color-acc);
	}

	.clear {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem 0.625rem;
		border: 1px solid var(--color-hairline);
		border-radius: 999px;
		color: var(--color-dim);
		font-size: 0.875rem;
		text-decoration: none;
	}

	.clear:hover {
		border-color: var(--color-acc);
		color: var(--color-ink);
	}

	.h {
		flex-direction: column;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h .controls {
		flex-direction: column;
	}

	.h .list {
		flex-direction: column;
		gap: 0;
		padding: 0.25rem 1rem;
	}

	.h .list > :global(li:last-child) {
		border-bottom: 0;
	}

	@media (width < 30rem) {
		.h .list {
			padding-inline: 0.75rem;
		}
	}

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2rem;
		height: 100%;
	}

	.v .controls,
	.v .list,
	.v .more {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .filter {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .filter-word,
	.v .clear {
		flex-direction: column;
	}

	.v .clear {
		padding: 0.625rem 0.25rem;
	}

	.v .list {
		gap: 0;
		padding: 0.75rem 0.25rem;
	}

	.v .list > :global(li:last-child) {
		border-right: 0;
	}

	.v .more {
		flex-direction: column;
	}
</style>
