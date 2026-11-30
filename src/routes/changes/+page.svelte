<script lang="ts">
	// What changed in the dictionary lately, newest first: entries, suggestions
	// and roles, a page at a time, each linking what it is about. The import the
	// dictionary began with closes the list, as one line, and after it the
	// reviews its entries came with, by day, which home lists as ruled lately.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { siteOrigin } from '#lib/shell/site.ts';
	import Beginning from '#lib/ui/Beginning.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventCard from '#lib/ui/EventCard.svelte';
	import Segments from '#lib/ui/Segments.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { sayFormatted } from '#lib/ui/format.ts';
	import PersonName from '#lib/ui/PersonName.svelte';
	import When from '#lib/ui/When.svelte';
	import Text from '#lib/ui/Text.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const id = $props.id();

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
		{ value: 'suggestions', label: m.changes_suggestions }
	] as const;
	const items = $derived(FILTERS.map((f) => ({ ...f, href: address(f.value) })));
	// Only the first page of all changes is one to find; the others are views of it.
	const indexed = $derived(data.filter === 'all' && !data.before);
</script>

<Seo
	title={m.seo_changesTitle()}
	description={m.seo_changesDescription()}
	bgTitle={m.changes_title}
	bgDescription={m.changes_lead}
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
	<ToolHead heading={m.changes_title} about={m.changes_lead}>
		<div class="tools">
			<Segments label={m.changes_filter} {items} value={data.filter} />
			<p class="links">
				<a href={localize('/log')}>
					<Icon name="changes" size={16} />
					<Text of={m.changes_log} />
				</a>
				<a href="/changes.atom" type="application/atom+xml">
					<Icon name="external" size={16} />
					<Text of={m.changes_feed} />
				</a>
			</p>
		</div>
	</ToolHead>

	{#if data.events.length === 0 && !data.foundation}
		<EmptyState title={m.changes_emptyTitle} text={m.changes_emptyText} icon="changes" />
	{:else}
		<ol class="events">
			{#each data.events as event (event.id)}
				<EventCard {event} people={data.people} entries={data.entries} detail="summary" />
			{/each}
			{#if data.foundation}
				<Beginning of={data.foundation} as="li" />
			{/if}
		</ol>
		{#if data.events.length === 0}
			<p class="since"><Text of={m.changes_since} /></p>
		{/if}
	{/if}

	{#if data.reviews.length > 0}
		<section class="reviews" aria-labelledby="{id}-reviews">
			<h2 id="{id}-reviews"><Text of={m.changes_reviewsTitle} /></h2>
			<ol class="days">
				{#each data.reviews as day (`${day.date}-${day.by.id}`)}
					<li>
						<span class="icon" aria-hidden="true"><Icon name="review" size={16} /></span>
						<span class="text">
							<Text
								of={sayFormatted(day.count === 1 ? m.info_reviewedOne : m.info_reviewedCount, {
									count: { number: day.count }
								})}
							/>
						</span>
						<PersonName person={day.by} link class="who" />
						<When at={day.date} class="date" />
					</li>
				{/each}
			</ol>
		</section>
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
	p,
	ol {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		font-size: 0.9375rem;
	}

	.links a {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		text-decoration: none;
	}

	.links a:hover {
		text-decoration: underline;
	}

	.since {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.reviews h2 {
		margin: 0;
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.days {
		display: flex;
	}

	.days li {
		display: flex;
		align-items: center;
		gap: 0.5rem 0.875rem;
	}

	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-acc) 12%, transparent);
		color: var(--color-acc);
	}

	.days :global(.who) {
		color: var(--color-ink);
	}

	.days :global(.date) {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.pager {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	/* Across: the heading and the choice, then the changes down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .tools {
		margin-top: 0.75rem;
	}

	.h .events {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	.h .reviews {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.h .days {
		flex-direction: column;
	}

	/* A day: what was reviewed, then who, then the day at the far end. */
	.h .days li {
		flex-wrap: wrap;
		min-height: 3.25rem;
		padding: 0.5rem 0.25rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .days li:first-child {
		border-top: 1px solid var(--color-hairline);
	}

	.h .days .text {
		flex: 1 1 12rem;
	}

	.h .days :global(.date) {
		font-variant-numeric: tabular-nums;
	}

	/* In columns: the heading and the choice, then each change a card. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .tools,
	.v .links {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 0.75rem;
		max-height: 100%;
	}

	.v .links a {
		flex-direction: column;
		min-width: 2.75rem;
		font-size: 1.0625rem;
	}

	.v .since {
		flex: none;
		max-height: 100%;
		font-size: 1.0625rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	/* As many cards under one another as the column holds, filling it; the
	   import that closes them has the column to itself. */
	.v .events {
		display: grid;
		flex: none;
		grid-template-rows: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		gap: 1rem;
		height: 100%;
		max-height: var(--room);
	}

	.v .events > :global(.beginning) {
		grid-row: 1 / -1;
		align-self: stretch;
	}

	/* In columns: the heading, then a day a column, each after a hairline. */
	.v .reviews,
	.v .days {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 0.75rem;
		height: 100%;
	}

	.v .reviews {
		padding-left: clamp(1rem, 2vw, 1.75rem);
		border-left: 1px solid var(--color-hairline);
	}

	.v .reviews h2 {
		font-size: 1.375rem;
		font-weight: 400;
	}

	/* Days under one another where the column holds more than one. */
	.v .days {
		display: grid;
		grid-template-rows: repeat(auto-fit, minmax(min(19rem, 100%), 1fr));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		align-items: stretch;
		gap: 0;
		max-height: var(--room);
	}

	.v .days li {
		align-items: flex-start;
		gap: 0.625rem;
		min-height: 0;
		padding: 0 0.875rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .pager {
		flex: none;
		flex-direction: column;
	}

	/* A phone on its side: the newer's button beside the older's. */
	@media (height < 34rem) {
		.v .pager {
			flex-direction: row;
			align-items: flex-start;
		}
	}
</style>
