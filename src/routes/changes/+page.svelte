<script lang="ts">
	// What changed in the dictionary lately, the newest first: its entries, suggestions and roles.
	// The import it began with closes the list, and after it the reviews its entries came with.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList from '#lib/ui/EventList.svelte';
	import { listed, type ListedEvent } from '#lib/ui/events.ts';
	import { sayFormatted } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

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
	// Few ask for the changes of roles: only who comes by their address is shown their name.
	const tabs = $derived(
		FILTERS.filter(({ value }) => value !== 'roles' || data.filter === 'roles').map(
			({ value, label }) => ({ href: address(value), label, current: value === data.filter })
		)
	);

	/** The import, tens of thousands of events, as the one line it is to a reader. */
	const beginning = $derived.by((): ListedEvent[] => {
		const start = data.foundation;
		if (!start) return [];
		return [
			{
				id: start.last,
				at: start.at,
				type: 'word.import',
				actor: start.actor,
				says: {
					text: sayFormatted(m.changes_began, { count: { number: start.words } }),
					href: localize(`/log?before=${start.last + 1}`)
				}
			}
		];
	});
	const events = $derived([
		...data.events.map((e) => listed(e, data.people, data.entries)),
		...beginning
	]);
</script>

<Seo
	title={m.seo_changesTitle()}
	description={m.seo_changesDescription()}
	bgTitle={m.changes_title}
	bgDescription={m.changes_lead}
	path={route(data.filter, data.before)}
	index={data.filter === 'all' && !data.before}
	feed="/changes.atom"
/>

<Page title={m.changes_title}>
	{#snippet head()}
		<div class={['tools', vertical ? 'v' : 'h']}>
			<TabLinks label={m.changes_filter} {tabs} />
			<p class="links">
				<a href={localize('/log')}><Text of={m.changes_log} /></a>
				<a href="/changes.atom" type="application/atom+xml"><Text of={m.changes_feed} /></a>
			</p>
		</div>
	{/snippet}

	{#if events.length === 0}
		<EmptyState title={m.changes_emptyTitle} text={m.changes_emptyText} />
	{/if}
	<EventList
		{events}
		label={m.changes_title}
		level={2}
		people={data.people}
		entries={data.entries}
		older={data.next ? address(data.filter, data.next) : undefined}
		newest={data.before ? address(data.filter) : undefined}
	/>
	{#if data.events.length === 0 && data.foundation}
		<p class="since"><Text of={m.changes_since} /></p>
	{/if}

	{#if data.reviews.length > 0}
		<Part title={m.changes_reviewsTitle} small>
			<ol class={[vertical ? 'v' : 'h']}>
				{#each data.reviews as day (`${day.date}-${day.by.id}`)}
					<li>
						<Text
							of={sayFormatted(day.count === 1 ? m.info_reviewedOne : m.info_reviewedCount, {
								count: { number: day.count }
							})}
						/>
						<Byline person={day.by} at={day.date} />
					</li>
				{/each}
			</ol>
		</Part>
	{/if}
</Page>

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 2.5rem;
	}

	.tools.h {
		width: 100%;
		align-items: baseline;
		justify-content: space-between;
	}

	p,
	ol {
		margin: 0;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
	}

	.links a {
		padding-block: 0.375rem;
		color: var(--color-dim);
		font-weight: 550;
		text-decoration: none;
	}

	.links a:hover {
		color: var(--color-acc);
	}

	.tools.v {
		align-items: flex-start;
	}

	.v .links {
		gap: 0.75rem;
	}

	.v .links a {
		padding: 0 0.25rem;
		font-size: 1.1875rem;
	}

	.since {
		color: var(--color-dim);
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.h li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 1.25rem;
		padding-block: 0.875rem;
		border-top: 1px solid var(--color-hairline);
	}

	ol.v {
		display: flex;
		flex-wrap: wrap;
		row-gap: 2rem;
	}

	.v li {
		--down: 11rem;
		display: flex;
		flex: 1 1 8rem;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 0.75rem 1rem 0 0.375rem;
		border-top: 1px solid var(--color-hairline);
	}
</style>
