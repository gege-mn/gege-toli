<script lang="ts">
	// The admin overview: how many people hold each role, and what waits for
	// this editor: requests another editor started, and people who could be
	// promoted.
	import PersonName from '#lib/admin/PersonName.svelte';
	import RequestItem from '#lib/admin/RequestItem.svelte';
	import RoleBadge from '#lib/admin/RoleBadge.svelte';
	import RoleChangeItem from '#lib/admin/RoleChangeItem.svelte';
	import Section from '#lib/admin/Section.svelte';
	import Stat from '#lib/admin/Stat.svelte';
	import { THRESHOLD } from '#lib/admin/labels.ts';
	import type { Eligibility } from '#lib/server/policy.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { roleLabel } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const o = $derived(data.overview);
	const open = $derived(o.awaiting.length + o.mine.length);
	const unmetOf = (e: Eligibility) => (e.next === null ? [] : e.unmet);
</script>

<Seo title={m.seo_adminTitle()} path="/admin" index={false} />

<div class={['page', vertical ? 'v' : 'h']}>
	<header class="intro">
		<h1><Text of={m.admin} /></h1>
		<p class="lead"><Text of={m.admin_overviewLead} /></p>
		{#if vertical}
			<p class="gloss" lang="mn-Cyrl" aria-hidden="true">{m.admin({}, { locale: SPOKEN })}</p>
		{/if}
	</header>

	<Section id="people" title={m.admin_peopleTitle}>
		<div class="stats">
			<Stat value={o.people.total} label={m.admin_statPeople} href={localize('/admin/people')} />
			<Stat
				value={o.people.contributor}
				label={roleLabel('contributor')}
				href={localize('/admin/people?role=contributor')}
			/>
			<Stat
				value={o.people.reviewer}
				label={roleLabel('reviewer')}
				href={localize('/admin/people?role=reviewer')}
			/>
			<Stat
				value={o.people.editor}
				label={roleLabel('editor')}
				href={localize('/admin/people?role=editor')}
			/>
			<Stat
				value={o.people.blocked}
				label={m.admin_statBlocked}
				href={localize('/admin/people?blocked=1')}
				tone={o.people.blocked > 0 ? 'warn' : 'plain'}
			/>
			<Stat value={open} label={m.admin_statRequests} tone={open > 0 ? 'warn' : 'plain'} />
		</div>
	</Section>

	<Section
		id="awaiting"
		title={m.admin_awaitingTitle}
		hint={m.admin_awaitingHint}
		count={o.awaiting.length}
		tone={o.awaiting.length > 0 ? 'accent' : 'plain'}
	>
		{#if o.awaiting.length === 0}
			<EmptyState title={m.admin_awaitingEmpty} icon="done" />
		{:else}
			<ul class="list">
				{#each o.awaiting as request (request.id)}
					<li class="row">
						<RequestItem {request} names={o.names} />
						<Button
							label={m.admin_open}
							href={localize(`/admin/people/${request.subject}`)}
							size="sm"
							variant="primary"
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</Section>

	{#if o.mine.length > 0}
		<Section id="mine" title={m.admin_mineTitle} hint={m.admin_mineHint} count={o.mine.length}>
			<ul class="list">
				{#each o.mine as request (request.id)}
					<li class="row">
						<RequestItem {request} names={o.names} />
						<Button
							label={m.admin_open}
							href={localize(`/admin/people/${request.subject}`)}
							size="sm"
						/>
					</li>
				{/each}
			</ul>
		</Section>
	{/if}

	<Section
		id="candidates"
		title={m.admin_candidatesTitle}
		hint={m.admin_candidatesHint}
		count={o.candidates.length}
	>
		{#if o.candidates.length === 0}
			<EmptyState title={m.admin_candidatesEmpty} />
		{:else}
			<ul class="list">
				{#each o.candidates as c (c.id)}
					<li class="row">
						<PersonName id={c.id} name={c.name} />
						<span class="step">
							<RoleBadge role={c.role} />
							{#if c.eligibility.next}
								<Icon name={vertical ? 'chevron-down' : 'arrow-right'} size={16} />
								<RoleBadge role={c.eligibility.next} />
							{/if}
						</span>
						{#if c.eligibility.next}
							{#if c.eligibility.eligible}
								<Badge label={m.admin_eligible} tone="ok" icon="done" />
							{:else}
								<span class="unmet">
									<Text of={m.admin_notYet} />
									{#each unmetOf(c.eligibility) as t (t)}
										<Badge label={THRESHOLD[t]} tone="neutral" look="dashed" />
									{/each}
								</span>
							{/if}
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</Section>

	<Section id="recent" title={m.admin_recentTitle}>
		{#if o.recent.length === 0}
			<EmptyState title={m.admin_recentEmpty} />
		{:else}
			<ul class="list">
				{#each o.recent as change (change.event)}
					<li class="row"><RoleChangeItem {change} names={o.names} /></li>
				{/each}
			</ul>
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

	.lead {
		margin: 0;
		color: var(--color-dim);
	}

	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.list {
		display: flex;
		flex-direction: column;
		gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-hairline);
	}

	.row:first-child {
		border-top: 0;
	}

	.step,
	.unmet {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	/* Across: down the page. */
	.h {
		flex-direction: column;
	}

	.h h1 {
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	/* In columns: the heading, then each part as tall as the canvas. */
	.v {
		flex-direction: row;
		align-items: stretch;
		height: 100%;
	}

	.v .intro {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
	}

	.v h1 :global(.mongol),
	.v .lead :global(.mongol) {
		--leading: 1.3;
		max-height: calc(100dvh - 4rem);
	}

	.v .lead {
		font-size: 1.125rem;
	}

	.gloss {
		max-height: 100%;
		margin: 0;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 500;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .stats,
	.v .list,
	.v .row,
	.v .step,
	.v .unmet {
		flex-direction: column;
		flex-wrap: nowrap;
		max-height: 100%;
	}

	.v .stats,
	.v .list {
		flex-direction: row;
	}

	.v .row {
		justify-content: flex-start;
		padding: 0 0.875rem;
		border-top: 0;
		border-left: 1px solid var(--color-hairline);
	}

	.v .row:first-child {
		border-left: 0;
		padding-left: 0;
	}
</style>
