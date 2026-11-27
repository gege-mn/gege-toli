<script lang="ts">
	// People, found by number or by name in any script, filtered by role and
	// by block, newest first. The form is a plain GET, so every search has its
	// own address.
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate } from '#lib/ui/format.ts';
	import { ROLE } from '#lib/admin/labels.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import RoleBadge from '#lib/admin/RoleBadge.svelte';
	import Section from '#lib/admin/Section.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { ROLES } from '#lib/session.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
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
		...ROLES.map((role) => ({ value: role, label: ROLE[role] }))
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
		/>
		<Select label={m.admin_filterRole} name="role" options={roles} value={data.filter.role} />
		<Select
			label={m.admin_filterBlock}
			name="blocked"
			options={blocks}
			value={data.filter.blocked}
		/>
		<Button label={m.admin_search} type="submit" icon="search" variant="primary" />
	</form>

	<Section id="results" title={m.admin_resultsTitle} count={data.people.length}>
		{#if data.people.length === 0}
			<EmptyState
				title={filtered ? m.admin_peopleNone : m.admin_peopleEmpty}
				text={filtered ? m.admin_peopleNoneHint : undefined}
				icon="user"
			/>
		{:else}
			<ul class="list">
				{#each data.people as p (p.id)}
					<li class="row">
						<PersonName id={p.id} name={p.name} />
						<span class="badges">
							<RoleBadge role={p.role} />
							{#if p.blockedAt}<Badge label={m.admin_blocked} tone="danger" look="outline" />{/if}
							{#if p.deleted}<Badge label={m.admin_deleted} tone="neutral" look="dashed" />{/if}
							{#if p.display === 'numbered'}<Badge label={m.admin_shownByNumber} />{/if}
						</span>
						<span class="joined">
							<Text of={m.admin_joined} />
							<span class="upright-number"><Figure of={sayDate(p.createdAt)} /></span>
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
		align-items: flex-end;
		gap: 1rem;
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
		margin-left: auto;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.more {
		display: flex;
		gap: 0.5rem;
	}

	.h {
		flex-direction: column;
	}

	.h h1 {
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
		max-height: calc(100dvh - 4rem);
	}

	.v .search {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .list,
	.v .more {
		flex-direction: row;
		max-height: 100%;
	}

	.v .row,
	.v .badges,
	.v .joined {
		flex-direction: column;
		flex-wrap: nowrap;
		max-height: 100%;
	}

	.v .row {
		padding: 0 0.875rem;
		border-top: 0;
		border-left: 1px solid var(--color-hairline);
	}

	.v .row:first-child {
		border-left: 0;
		padding-left: 0;
	}

	.v .joined {
		margin: 0;
		margin-top: auto;
	}

	.v .joined :global(.mongol) {
		--leading: 1.3;
		max-height: 8rem;
	}
</style>
