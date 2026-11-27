<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import PageHead from '#lib/editorial/PageHead.svelte';
	import SuggestionItem from '#lib/editorial/SuggestionItem.svelte';
	import { seoText, STATE_LABEL } from '#lib/editorial/words.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import TextField from '#lib/ui/TextField.svelte';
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
	function path(q: Query): string {
		const params = new URLSearchParams();
		if (q.tab && q.tab !== 'open') params.set('tab', q.tab);
		if (q.entry) params.set('entry', String(q.entry));
		if (q.person) params.set('person', String(q.person));
		if (q.before) params.set('before', String(q.before));
		const query = params.toString();
		return '/suggestions' + (query ? `?${query}` : '');
	}

	const filter = $derived({ entry: data.wordId, person: data.actor });
	const tabs = $derived(
		(
			[
				['open', STATE_LABEL.open],
				['proposed', STATE_LABEL.proposed],
				['pending', STATE_LABEL.pending],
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
		<form method="GET" action={localize('/suggestions')} class="filter">
			{#if data.tab !== 'open'}<input type="hidden" name="tab" value={data.tab} />{/if}
			<TextField
				label={m.ed_filterEntry}
				name="entry"
				type="number"
				min="1"
				inputmode="numeric"
				value={data.wordId === null ? '' : String(data.wordId)}
			/>
			<TextField
				label={m.ed_filterPerson}
				name="person"
				type="number"
				min="1"
				inputmode="numeric"
				value={data.actor === null ? '' : String(data.actor)}
			/>
			<Button label={m.ed_filter} type="submit" icon="search" />
			{#if filtered}
				<Button
					label={m.ed_filterClear}
					href={localize(path({ tab: data.tab }))}
					variant="quiet"
					icon="close"
				/>
			{/if}
		</form>
	</div>

	{#if data.items.length === 0}
		<EmptyState title={m.ed_listEmpty} text={m.ed_listEmptyHint}>
			{#snippet action()}
				<Button label={m.ed_newTitle} href={localize('/new')} icon="plus" />
			{/snippet}
		</EmptyState>
	{:else}
		<ul class="list">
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
	.filter,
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

	.h {
		flex-direction: column;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h .controls {
		flex-direction: column;
	}

	.h .filter {
		flex-wrap: wrap;
		align-items: flex-end;
	}

	.h .filter :global(.field) {
		flex: 0 1 12rem;
	}

	.h .list {
		flex-direction: column;
	}

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2rem;
		height: 100%;
	}

	.v .controls,
	.v .filter,
	.v .list,
	.v .more {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .filter :global(.input) {
		min-width: 8rem;
		width: 8rem;
	}

	.v .more {
		flex-direction: column;
	}
</style>
