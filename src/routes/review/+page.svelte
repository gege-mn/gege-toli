<script lang="ts">
	// What waits for the reviewer: the suggestions by state, each with its next step, and the
	// entries that hold two words, in one panel as titem lists them.
	import { m } from '#lib/paraglide/messages.js';
	import PageHead from '#lib/editorial/PageHead.svelte';
	import { listPath } from '#lib/editorial/paths.ts';
	import SuggestionItem from '#lib/editorial/SuggestionItem.svelte';
	import { seoText, STATE_LABEL } from '#lib/editorial/words.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();

	const path = (tab: string, before?: number | null) => listPath('/review', { tab, before });

	const tabs = $derived(
		(
			[
				['open', STATE_LABEL.open, data.counts.open],
				['proposed', STATE_LABEL.proposed, data.counts.proposed],
				['pending', m.ed_tabPending, data.counts.pending],
				['split', m.ed_tabSplit, data.counts.split]
			] as const
		).map(([tab, label, count]) => ({
			href: localize(path(tab)),
			label,
			count,
			current: data.tab === tab
		}))
	);

	// What the one reviewing does next with each: a reviewer checks; an editor decides.
	const action = $derived(
		!data.editor
			? m.ed_actCheck
			: data.tab === 'proposed'
				? m.ed_actDecide
				: data.tab === 'pending'
					? m.ed_agree
					: m.ed_actCheck
	);
	const empty = $derived(data.items.length === 0 && data.entries.length === 0);
</script>

<Seo
	title={seoText(m.review)}
	description={seoText(m.ed_reviewDescription)}
	path={path(data.tab, data.before)}
	index={false}
/>

<div class={['page', vertical ? 'v' : 'h']}>
	<PageHead title={m.review} lead={m.ed_reviewLead} />

	<TabLinks label={m.ed_tabs} {tabs} />

	{#if data.tab === 'split' && !empty}<p class="hint"><Text of={m.ed_splitHint} /></p>{/if}

	{#if empty}
		<EmptyState title={m.ed_queueEmpty} text={m.ed_queueEmptyHint} />
	{:else if data.tab === 'split'}
		<ul class="list panel">
			{#each data.entries as e (e.id)}
				<li class="entry">
					<a class="word" href={localize(`/w/${e.id}`)}>
						<Bichig text={e.bichig} twin={e.cyrillic[0]} size="lg" />
						<span class="cyrillic" lang="mn-Cyrl">{e.cyrillic.join(', ')}</span>
					</a>
					<StatusBadge status={e.status} />
					{#if data.editor}
						<Button
							label={m.ed_splitTitle}
							href={localize(`/w/${e.id}/split`)}
							size="sm"
							variant="primary"
						/>
					{:else}
						<Button label={m.ed_suggestTitle} href={localize(`/w/${e.id}/suggest`)} size="sm" />
					{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<ul class="list panel">
			{#each data.items as item (item.id)}
				<SuggestionItem {item} people={data.people} {action} />
			{/each}
		</ul>
	{/if}

	{#if data.next !== null || data.before !== null}
		<nav class="more" aria-label={spoken(m.pages)}>
			{#if data.before !== null}
				<Button
					label={m.ed_newest}
					href={localize(path(data.tab))}
					icon={vertical ? 'chevron-up' : 'chevron-left'}
					variant="quiet"
				/>
			{/if}
			{#if data.next !== null}
				<Button
					label={m.ed_older}
					href={localize(path(data.tab, data.next))}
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

	.hint {
		margin: 0;
		color: var(--color-dim);
	}

	.list,
	.more {
		display: flex;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.panel {
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
	}

	.entry {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	.word {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		color: inherit;
		text-decoration: none;
	}

	.word:hover .cyrillic {
		color: var(--color-acc);
	}

	.cyrillic {
		font-weight: 600;
	}

	.h {
		flex-direction: column;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h .list {
		flex-direction: column;
		gap: 0;
		padding: 0.25rem 1rem;
	}

	.h .entry {
		min-height: 3.75rem;
		padding: 0.625rem 0.25rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .list > :global(li:last-child) {
		border-bottom: 0;
	}

	.h .word {
		flex: 1 1 14rem;
	}

	.h .word :global(.mongol) {
		max-height: 3rem;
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

	.v .list,
	.v .more {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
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

	.v .entry {
		flex: none;
		flex-direction: column;
		flex-wrap: nowrap;
		width: 5.5rem;
		max-height: 100%;
		padding: 0.25rem 0.5rem;
		border-right: 1px solid var(--color-hairline);
	}

	.v .word {
		flex-direction: column;
		flex: 1 1 auto;
		min-height: 0;
	}

	.v .word :global(.mongol) {
		max-height: calc(var(--room) * 0.45);
	}

	.v .cyrillic {
		max-height: 10rem;
		overflow: hidden;
		writing-mode: vertical-lr;
	}

	.v .hint :global(.mongol) {
		max-height: var(--room);
	}
</style>
