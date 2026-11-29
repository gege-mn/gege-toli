<script lang="ts">
	// The admin overview: how many people hold each role, then what waits for
	// this editor (requests another editor started), their own requests, the
	// people who could be promoted, and the latest role changes.
	import PersonName from '#lib/admin/PersonName.svelte';
	import RequestItem from '#lib/admin/RequestItem.svelte';
	import RoleBadge from '#lib/admin/RoleBadge.svelte';
	import RoleChangeItem from '#lib/admin/RoleChangeItem.svelte';
	import Section from '#lib/admin/Section.svelte';
	import { THRESHOLD } from '#lib/admin/labels.ts';
	import type { Eligibility } from '#lib/server/policy.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Stats from '#lib/ui/Stats.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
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
	const counts = $derived([
		{ value: o.people.total, label: m.admin_statPeople, href: localize('/admin/people') },
		{
			value: o.people.contributor,
			label: roleLabel('contributor'),
			href: localize('/admin/people?role=contributor')
		},
		{
			value: o.people.reviewer,
			label: roleLabel('reviewer'),
			href: localize('/admin/people?role=reviewer')
		},
		{
			value: o.people.editor,
			label: roleLabel('editor'),
			href: localize('/admin/people?role=editor')
		},
		{
			value: o.people.blocked,
			label: m.admin_statBlocked,
			href: localize('/admin/people?blocked=1'),
			tone: o.people.blocked > 0 ? ('warn' as const) : ('plain' as const)
		},
		{
			value: open,
			label: m.admin_statRequests,
			tone: open > 0 ? ('warn' as const) : ('plain' as const)
		}
	]);
</script>

<Seo title={m.seo_adminTitle()} path="/admin" index={false} />

<div class={['page', vertical ? 'v' : 'h']}>
	<header class="intro">
		<h1><Text of={m.admin} /></h1>
		<p class="lead"><Text of={m.admin_overviewLead} /></p>
	</header>

	<section class="people" aria-labelledby="people-title">
		<h2 id="people-title" class="vh"><Text of={m.admin_peopleTitle} /></h2>
		<Stats items={counts} />
	</section>

	<div class="main">
		<Section
			id="awaiting"
			title={m.admin_awaitingTitle}
			hint={o.awaiting.length > 0 ? m.admin_awaitingHint : undefined}
			count={o.awaiting.length}
			tone={o.awaiting.length > 0 ? 'accent' : 'plain'}
		>
			{#if o.awaiting.length === 0}
				<EmptyState quiet title={m.admin_awaitingEmpty} icon="done" />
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
				<EmptyState quiet title={m.admin_candidatesEmpty} icon="user" />
			{:else}
				<ul class="list">
					{#each o.candidates as c (c.id)}
						<li class="row candidate">
							<span class="who">
								<PersonName id={c.id} name={c.name} />
								<span class="step">
									<RoleBadge role={c.role} />
									{#if c.eligibility.next}
										<Icon name={vertical ? 'chevron-down' : 'arrow-right'} size={14} />
										<RoleBadge role={c.eligibility.next} />
									{/if}
								</span>
							</span>
							{#if c.eligibility.next}
								{#if c.eligibility.eligible}
									<Badge label={m.admin_eligible} tone="ok" icon="done" />
								{:else}
									<span class="unmet">
										<Text of={m.admin_notYet} class="lack" />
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
	</div>

	<Section id="recent" title={m.admin_recentTitle} class="recent">
		{#if o.recent.length === 0}
			<EmptyState quiet title={m.admin_recentEmpty} icon="changes" />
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
		gap: clamp(1.5rem, 3vw, 2.25rem);
		min-width: 0;
	}

	.intro {
		display: flex;
		gap: 0.375rem;
	}

	h1 {
		margin: 0;
		font-weight: 400;
	}

	.lead {
		margin: 0;
		color: var(--color-dim);
	}

	.main {
		display: flex;
		gap: clamp(1.5rem, 3vw, 2.25rem);
		min-width: 0;
	}

	.list {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.625rem 1rem;
	}

	.who,
	.step,
	.unmet {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
	}

	.step {
		gap: 0.25rem;
		color: var(--color-dim);
	}

	.unmet {
		gap: 0.375rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	/* Across: the heading, the counts, then the work on the left and the
	   history beside it, where there is room. */
	.h {
		flex-direction: column;
	}

	.h .intro {
		flex-direction: column;
	}

	.h h1 {
		font-weight: 600;
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .main {
		flex-direction: column;
	}

	.h .list {
		flex-direction: column;
	}

	.h .row {
		flex-wrap: wrap;
		justify-content: space-between;
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-hairline);
	}

	.h .row:first-child {
		padding-top: 0.25rem;
		border-top: 0;
	}

	@media (width >= 64rem) {
		.h {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
			column-gap: clamp(2rem, 4vw, 3.5rem);
			align-items: start;
		}

		.h .intro,
		.h .people {
			grid-column: 1 / -1;
		}
	}

	/* In columns: the heading, the counts, then each part along the canvas. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .intro {
		flex: none;
		flex-direction: row;
		gap: 0.75rem;
		max-height: var(--room);
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
	}

	.v .intro :global(.mongol) {
		--leading: 1.3;
		max-height: var(--room);
	}

	.v .lead {
		font-size: 1.125rem;
	}

	.v .people {
		flex: none;
		max-height: var(--room);
	}

	.v .main {
		flex: none;
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .list {
		flex-direction: row;
		gap: 1rem;
		max-height: 100%;
	}

	.v .row,
	.v .who,
	.v .step,
	.v .unmet {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v .row {
		padding-left: 1rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .row:first-child {
		padding-left: 0;
		border-left: 0;
	}

	/* The row's height is only a cap, so the badges take theirs from the
	   room and go on in the next column. */
	.v .unmet {
		flex-wrap: wrap;
		align-content: flex-start;
		max-height: calc(var(--room) - 9rem);
	}

	.v :global(.mongol) {
		--leading: 1.4;
	}

	.v .unmet :global(.lack) {
		max-height: 8rem;
	}
</style>
