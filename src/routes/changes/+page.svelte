<script lang="ts">
	// What changed in the dictionary lately, newest first: entries, suggestions
	// and roles, a page at a time, each linking what it is about.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { siteOrigin } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventCard from '#lib/ui/EventCard.svelte';
	import Segments from '#lib/ui/Segments.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const vertical = isVertical();

	type Filter = typeof data.filter;
	/** The address of a view, as bichig has it. */
	const route = (filter: Filter, before?: number | null) => {
		const query = [filter !== 'all' && `type=${filter}`, before && `before=${before}`].filter(
			Boolean
		);
		return query.length > 0 ? `/changes?${query.join('&')}` : '/changes';
	};
	const address = (filter: Filter, before?: number | null) => localize(route(filter, before));

	const FILTERS = [
		{ value: 'all', label: m.changes_all },
		{ value: 'entries', label: m.changes_entries },
		{ value: 'suggestions', label: m.changes_suggestions },
		{ value: 'roles', label: m.changes_roles }
	] as const;
	const items = $derived(FILTERS.map((f) => ({ ...f, href: address(f.value) })));
	// Only the first page of all changes is one to find; the others are views of it.
	const indexed = $derived(data.filter === 'all' && !data.before);
</script>

<Seo
	title={m.seo_changesTitle()}
	description={m.seo_changesDescription()}
	path={route(data.filter, data.before)}
	index={indexed}
/>

<svelte:head>
	<link
		rel="alternate"
		type="application/atom+xml"
		title={m.seo_changesTitle()}
		href="{ORIGIN}/changes.atom"
	/>
</svelte:head>

<div class={['changes', vertical ? 'v' : 'h']}>
	<header class="top">
		<h1><Text of={m.changes_title} /></h1>
		<p class="lead"><Text of={m.changes_lead} /></p>
		<Segments label={m.changes_filter} {items} value={data.filter} />
		<p class="links">
			<a href={localize('/log')}><Text of={m.changes_log} /></a>
			<a href="/changes.atom" type="application/atom+xml"><Text of={m.changes_feed} /></a>
		</p>
	</header>

	{#if data.events.length === 0}
		<EmptyState title={m.changes_emptyTitle} text={m.changes_emptyText} icon="changes" />
	{:else}
		<ol class="events">
			{#each data.events as event (event.id)}
				<EventCard {event} people={data.people} entries={data.entries} detail="summary" />
			{/each}
		</ol>
	{/if}

	{#if data.before || data.next}
		<nav class="pager" aria-label={spoken(m.pages)}>
			{#if data.before}
				<Button
					href={address(data.filter)}
					label={m.changes_newest}
					icon={vertical ? 'chevron-up' : 'chevron-left'}
					variant="quiet"
				/>
			{/if}
			{#if data.next}
				<Button
					href={address(data.filter, data.next)}
					label={m.changes_older}
					icon={vertical ? 'chevron-down' : 'chevron-right'}
					rel="next"
				/>
			{/if}
		</nav>
	{/if}
</div>

<style>
	h1,
	p,
	ol {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.lead {
		color: var(--color-dim);
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		font-size: 0.9375rem;
	}

	.links a {
		color: var(--color-acc);
		text-decoration: none;
	}

	.links a:hover {
		text-decoration: underline;
	}

	.pager {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	/* Across: the title and the choice, then the changes down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
		max-width: 52rem;
	}

	.h .top {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.875rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .events {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	/* In columns: the title and the choice, then each change a card. */
	.v {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .top,
	.v .links,
	.v .pager {
		display: flex;
		flex: none;
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 1rem;
		height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .lead,
	.v .links a {
		max-height: 100%;
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}

	.v .events {
		display: flex;
		gap: 1rem;
		height: 100%;
	}

	.v .pager {
		flex-direction: column;
	}
</style>
