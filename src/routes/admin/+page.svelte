<script lang="ts">
	// The admin overview: what waits for this editor (requests another editor started), their own
	// requests, the people who could be promoted, how many people hold each role, and the latest
	// role changes.
	import Facts from '#lib/admin/Facts.svelte';
	import { THRESHOLD } from '#lib/admin/labels.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import RequestItem from '#lib/admin/RequestItem.svelte';
	import RoleChangeItem from '#lib/admin/RoleChangeItem.svelte';
	import RoleStep from '#lib/admin/RoleStep.svelte';
	import Rows from '#lib/admin/Rows.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { RoleRequest } from '#lib/server/editorial/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { roleLabel } from '#lib/ui/format.ts';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const o = $derived(data.overview);
	const people = $derived([
		{ label: m.admin_filterAll, count: o.people.total, href: localize('/admin/people') },
		...[
			...(['contributor', 'reviewer', 'editor'] as const).map((role) => ({
				label: roleLabel(role),
				count: o.people[role],
				href: localize(`/admin/people?role=${role}`)
			})),
			{
				label: m.admin_statBlocked,
				count: o.people.blocked,
				href: localize('/admin/people?blocked=1')
			}
		].filter((fact) => fact.count > 0)
	]);
</script>

<Seo title={m.seo_adminTitle()} path="/admin" index={false} />

{#snippet requests(list: RoleRequest[])}
	<Rows>
		{#each list as request (request.id)}
			<li>
				<RequestItem {request} names={o.names}>
					<a class="open" href={localize(`/admin/people/${request.subject}`)}>
						<Text of={m.admin_open} />
					</a>
				</RequestItem>
			</li>
		{/each}
	</Rows>
{/snippet}

{#if o.awaiting.length === 0}
	<EmptyState title={m.admin_awaitingEmpty} />
{:else}
	<Part title={m.admin_awaitingTitle}>
		<p class={['hint', vertical && 'v']}><Text of={m.admin_awaitingHint} /></p>
		{@render requests(o.awaiting)}
	</Part>
{/if}

{#if o.mine.length > 0}
	<Part title={m.admin_mineTitle}>
		<p class={['hint', vertical && 'v']}><Text of={m.admin_mineHint} /></p>
		{@render requests(o.mine)}
	</Part>
{/if}

{#if o.candidates.length === 0}
	<EmptyState quiet title={m.admin_candidatesEmpty} />
{:else}
	<Part title={m.admin_candidatesTitle}>
		<p class={['hint', vertical && 'v']}><Text of={m.admin_candidatesHint} /></p>
		<Rows>
			{#each o.candidates as c (c.id)}
				<li class={['candidate', vertical && 'v']}>
					<PersonName id={c.id} name={c.name} />
					{#if c.eligibility.next}
						<RoleStep from={c.role} to={c.eligibility.next} />
						{#if c.eligibility.eligible}
							<span class="ready"><Text of={m.admin_eligible} /></span>
						{:else}
							<span class="lack">
								<Text of={m.admin_notYet} />
								{#each c.eligibility.unmet as threshold, i (threshold)}
									<span class="unmet">
										<Text
											of={THRESHOLD[threshold]}
										/>{#if !vertical && i < c.eligibility.unmet.length - 1},{/if}
									</span>
								{/each}
							</span>
						{/if}
					{/if}
				</li>
			{/each}
		</Rows>
	</Part>
{/if}

<Part title={m.admin_peopleTitle}><Facts facts={people} /></Part>

<Part title={m.admin_recentTitle}>
	{#if o.recent.length === 0}
		<EmptyState quiet title={m.admin_recentEmpty} />
	{:else}
		<Rows>
			{#each o.recent as change (change.event)}
				<li><RoleChangeItem {change} names={o.names} /></li>
			{/each}
		</Rows>
	{/if}
</Part>

<style>
	.hint {
		max-width: 40rem;
		margin: 0 0 1rem;
		color: var(--color-dim);
		line-height: 1.5;
	}

	.open {
		color: var(--color-acc);
		font-weight: 550;
		text-decoration: none;
	}

	.open:hover {
		color: var(--color-ink);
	}

	.candidate,
	.lack {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
	}

	.lack {
		gap: 0.25rem 0.375rem;
		color: var(--color-dim);
	}

	.ready {
		color: var(--color-ok);
	}

	.v {
		font-size: 1.1875rem;
	}

	.hint.v {
		--down: 14rem;
	}

	.v :global(.mongol) {
		--leading: 1.35;
	}

	.candidate.v,
	.v .lack {
		align-items: flex-start;
	}

	.candidate.v {
		gap: 0.75rem 1.25rem;
	}
</style>
