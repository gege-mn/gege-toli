<script lang="ts">
	// People, found by number or by name in any script, filtered by role and
	// by block, newest first. The form is a plain GET, so every search has its
	// own address.
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { roleLabel, sayDate } from '#lib/ui/format.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import RoleBadge from '#lib/admin/RoleBadge.svelte';
	import Section from '#lib/admin/Section.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { ROLES } from '#lib/session.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const roles = [
		{ value: '', label: m.admin_filterAll },
		...ROLES.map((role) => ({ value: role, label: roleLabel(role) }))
	];
	const blocks = [
		{ value: '', label: m.admin_filterAll },
		{ value: '1', label: m.admin_filterBlocked },
		{ value: '0', label: m.admin_filterNotBlocked }
	];

	const query = (before?: number) => {
		const pairs: [string, string][] = [
			['q', data.filter.q],
			['role', data.filter.role],
			['blocked', data.filter.blocked],
			['before', before === undefined ? '' : String(before)]
		];
		const s = pairs
			.filter(([, v]) => v !== '')
			.map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
			.join('&');
		return localize('/admin/people' + (s ? `?${s}` : ''));
	};
	const filtered = $derived(
		data.filter.q !== '' || data.filter.role !== '' || data.filter.blocked !== ''
	);
</script>

<Seo title={m.seo_adminPeopleTitle()} path="/admin/people" index={false} />

<div class={['page', vertical ? 'v' : 'h']}>
	<h1><Text of={m.admin_peopleTitle} /></h1>

	<form method="GET" action={localize('/admin/people')} class="search" role="search">
		<TextField
			label={m.admin_searchLabel}
			hint={m.admin_searchHint}
			name="q"
			type="search"
			value={data.filter.q}
			lang="mn-Cyrl"
			autocomplete="off"
			class="q"
		/>
		<Select label={m.admin_filterRole} name="role" options={roles} value={data.filter.role} quiet />
		<Select
			label={m.admin_filterBlock}
			name="blocked"
			options={blocks}
			value={data.filter.blocked}
			quiet
		/>
		<Button label={m.admin_search} type="submit" icon="search" variant="primary" />
	</form>

	<Section id="results" title={m.admin_resultsTitle} count={data.people.length}>
		{#if data.people.length === 0}
			<EmptyState
				quiet
				title={filtered ? m.admin_peopleNone : m.admin_peopleEmpty}
				text={filtered ? m.admin_peopleNoneHint : undefined}
				icon="user"
			/>
		{:else}
			<ul class="list">
				{#each data.people as p (p.id)}
					<li class="row">
						<PersonName id={p.id} name={p.name} class="name" />
						<span class="badges">
							<RoleBadge role={p.role} />
							{#if p.blockedAt}<Badge label={m.admin_blocked} tone="danger" look="outline" />{/if}
							{#if p.deleted}<Badge label={m.admin_deleted} tone="neutral" look="dashed" />{/if}
							{#if p.display === 'numbered'}<Badge label={m.admin_shownByNumber} />{/if}
						</span>
						<span class="joined">
							<Text of={m.admin_joined} />
							<span class="figure"><Figure of={sayDate(p.createdAt)} /></span>
						</span>
					</li>
				{/each}
			</ul>
		{/if}
		{#if data.next !== null || data.paged}
			<nav class="more" aria-label={spoken(m.pages)}>
				{#if data.paged}<Button
						label={m.admin_newest}
						href={query()}
						size="sm"
						variant="quiet"
					/>{/if}
				{#if data.next !== null}<Button
						label={m.admin_older}
						href={query(data.next)}
						size="sm"
					/>{/if}
			</nav>
		{/if}
	</Section>
</div>

<style>
	.page {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2rem);
	}

	h1 {
		margin: 0;
		font-weight: 400;
	}

	.search {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0.75rem 1rem;
	}

	/* The button stands level with the fields, under their labels. */
	.search > :global(.button) {
		margin-top: 1.8125rem;
	}

	.list {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-hairline);
	}

	.row:first-child {
		border-top: 0;
	}

	.badges,
	.joined {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem;
	}

	.joined {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.more {
		display: flex;
		gap: 0.5rem;
	}

	.h {
		flex-direction: column;
		width: 100%;
	}

	.h .search :global(.q) {
		flex: 1 1 18rem;
	}

	.h .list {
		width: 100%;
	}

	/* A row: the name, its badges, the day they joined at the far end. */
	.h .row {
		display: grid;
		grid-template-columns: minmax(10rem, 1.2fr) minmax(0, 2fr) auto;
		gap: 0.5rem 1rem;
	}

	.h .row :global(.name) {
		font-size: 1.0625rem;
		font-weight: 500;
	}

	@media (width < 40rem) {
		.h .row {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		.h .badges {
			grid-row: 2;
			grid-column: 1 / -1;
		}

		.search > :global(.button) {
			margin-top: 0;
		}
	}

	.h h1 {
		font-weight: 600;
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	/* In columns: the heading, the search standing as columns, then the people, one column each. */
	.v {
		flex-direction: row;
		align-items: stretch;
		height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
	}

	.v h1 :global(.mongol) {
		--leading: 1.3;
		max-height: var(--room);
	}

	.v .search {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .more {
		flex-direction: row;
		max-height: 100%;
	}

	/* The people stack down a column until the room is full, then go on in
	   the next, as titem's lists do, so a page of them fills the screen. */
	.v .list {
		display: grid;
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		grid-template-rows: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 0 1.75rem;
		height: calc(var(--room) - 1rem);
	}

	.v .badges,
	.v .joined {
		flex-direction: column;
		flex-wrap: nowrap;
		max-height: 100%;
	}

	/* Two badges go on in a column of their own rather than run past the row. */
	.v .badges {
		flex-wrap: wrap;
		align-content: flex-start;
		max-height: 10rem;
	}

	/* A person: their name, badges and day in columns side by side. */
	.v .row {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 0.5rem;
		padding: 0.75rem 0;
		border-top: 0;
		border-bottom: 1px solid var(--color-hairline);
	}

	.v .joined :global(.mongol) {
		--leading: 1.3;
		max-height: 8rem;
	}

	/* On a phone the search starts whole on the next screen. */
	@media (width < 40rem) {
		.v h1 {
			min-width: calc(100vw - var(--rail) - var(--space) - 14rem);
		}
	}
</style>
