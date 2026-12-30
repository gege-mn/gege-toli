<script lang="ts">
	// The suggestions, by state, newest first. The address may narrow them to one word's or one
	// person's; the page names which, with a way back to all.
	import { m } from '#lib/paraglide/messages.js';
	import Older from '#lib/editorial/Older.svelte';
	import { listPath } from '#lib/editorial/paths.ts';
	import Person from '#lib/editorial/Person.svelte';
	import SuggestionItem from '#lib/editorial/SuggestionItem.svelte';
	import { seoText, STATE_LABEL } from '#lib/editorial/words.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import Text from '#lib/ui/Text.svelte';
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
	bgTitle={m.navSuggestions}
	bgDescription={m.ed_listLead}
	path={path({ tab: data.tab, ...filter, before: data.before })}
	index={!filtered && data.before === null}
/>

<Page title={m.navSuggestions} lead={m.ed_listLead}>
	{#snippet head()}
		<Act label={m.ed_newTitle} href={localize('/new')} />
	{/snippet}

	<div class={['list', vertical ? 'v' : 'h']}>
		<TabLinks label={m.ed_tabs} {tabs} />
		{#if filtered}
			<p class="filter">
				<Text of={data.wordId !== null ? m.ed_forWord : m.ed_byPerson} />
				{#if data.filterWord && data.wordId !== null}
					<a class="word" href={localize(`/w/${data.wordId}`)}>
						{#if vertical}
							<Bichig text={data.filterWord.bichig} twin={data.filterWord.cyrillic} size="1em" />
						{:else}<span lang="mn-Cyrl">{data.filterWord.cyrillic}</span>{/if}
					</a>
				{/if}
				{#if data.actor !== null}<Person id={data.actor} people={data.people} />{/if}
				<Act label={m.ed_filterClear} href={localize(path({ tab: data.tab }))} />
			</p>
		{/if}

		{#if data.items.length === 0}
			<EmptyState title={m.ed_listEmpty} text={m.ed_listEmptyHint} />
		{:else}
			<ul>
				{#each data.items as item (item.id)}
					<SuggestionItem
						{item}
						changes={data.changes[item.id]}
						people={data.people}
						entry={data.defined[item.wordId ?? 0]}
						state={data.tab === 'decided'}
					/>
				{/each}
			</ul>
		{/if}

		<Older
			newest={data.before === null ? undefined : localize(path({ tab: data.tab, ...filter }))}
			older={data.next === null
				? undefined
				: localize(path({ tab: data.tab, ...filter, before: data.next }))}
		/>
	</div>
</Page>

<style>
	.list {
		display: grid;
		gap: 1.5rem;
	}

	.h {
		max-width: 60rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.h ul {
		border-bottom: 1px solid var(--color-hairline);
	}

	/* Side by side, as many as the window has room for. */
	.v ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 30rem), 1fr));
		column-gap: clamp(1.5rem, 3vw, 3rem);
	}

	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.75rem;
		margin: 0;
		color: var(--color-dim);
	}

	.word,
	.filter :global(.person) {
		margin-right: 1rem;
		color: var(--color-ink);
		font-size: 1.0625rem;
		font-weight: 600;
		text-decoration: none;
	}

	.word:hover {
		color: var(--color-acc);
	}

	.v .filter {
		align-items: flex-start;
		font-size: 1.1875rem;
	}
</style>
