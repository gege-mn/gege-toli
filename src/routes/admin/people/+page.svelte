<script lang="ts">
	// People, found by number or by name in any script, filtered by role and
	// by block, newest first. The form is a plain GET, so every search has its
	// own address.
	import PersonName from '#lib/admin/PersonName.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { ROLES } from '#lib/session.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { roleLabel } from '#lib/ui/format.ts';
	import Panel from '#lib/ui/Panel.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import When from '#lib/ui/When.svelte';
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

<section class={['people', vertical ? 'v' : 'h']} aria-labelledby="people-title">
	<h2 id="people-title" class="vh"><Text of={m.admin_peopleTitle} /></h2>

	<Panel>
		<form method="GET" action={localize('/admin/people')} role="search">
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
			<Button label={m.admin_search} type="submit" variant="primary" />
		</form>
	</Panel>

	{#if data.people.length === 0}
		<EmptyState
			title={filtered ? m.admin_peopleNone : m.admin_peopleEmpty}
			text={filtered ? m.admin_peopleNoneHint : undefined}
		/>
	{:else}
		<div>
			{#if !vertical}
				<p class="over" aria-hidden="true"><Text of={m.admin_joined} /></p>
			{/if}
			<ul class="list">
				{#each data.people as p (p.id)}
					<li>
						<PersonName id={p.id} name={p.name} />
						<span class="facts">
							<span class="role"><Text of={roleLabel(p.role)} /></span>
							{#if p.blockedAt}<span><Text of={m.admin_blocked} /></span>{/if}
							{#if p.deleted}<span><Text of={m.admin_deleted} /></span>{/if}
							{#if p.display === 'numbered'}<span><Text of={m.admin_shownByNumber} /></span>{/if}
						</span>
						<span class="joined">
							<span class={[!vertical && 'vh']}><Text of={m.admin_joined} /></span>
							<When at={p.createdAt} />
						</span>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if data.next !== null || data.paged}
		<nav aria-label={spoken(m.pages)}>
			{#if data.next !== null}<Button label={m.admin_older} href={query(data.next)} />{/if}
			{#if data.paged}<Button label={m.admin_newest} href={query()} variant="quiet" />{/if}
		</nav>
	{/if}
</section>

<style>
	.people {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2.25rem;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		border-top: 1px solid var(--color-hairline);
	}

	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1rem;
		color: var(--color-dim);
	}

	.role {
		color: var(--color-ink);
	}

	.over,
	.joined {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	/* Said once, over the dates. */
	.over {
		margin: 0 0 0.5rem;
		text-align: end;
	}

	.h form {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) auto;
		gap: 1rem;
	}

	/* Level with the fields, under their labels. */
	.h form > :global(.button) {
		align-self: start;
		margin-top: calc(0.9375rem * 1.45 + 0.375rem);
	}

	.h li {
		display: grid;
		grid-template-columns: minmax(0, 26rem) minmax(0, 1fr) auto;
		gap: 0.125rem 1.5rem;
		align-items: baseline;
		padding-block: 0.75rem;
	}

	.h li > :global(.person) {
		justify-self: start;
		padding-block: 0.125rem;
	}

	@media (width < 48rem) {
		.h form {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.h form > :global(.field:first-child) {
			grid-column: 1 / -1;
		}

		.h form > :global(.button) {
			grid-column: 1 / -1;
			justify-self: start;
			margin-top: 0;
		}

		.h li {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		.h li > :global(.person) {
			grid-column: 1 / -1;
		}
	}

	/* In columns: each person stands under the hairline, the name first. */
	.v form,
	.v .list {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 2rem;
	}

	.v form {
		align-items: flex-start;
	}

	.v form > :global(.field:first-child) {
		width: min(100%, 22rem);
	}

	.v .list {
		gap: 1.5rem 0;
	}

	.v li {
		display: flex;
		flex: 1 0 auto;
		gap: 0.625rem;
		padding: 0.875rem 1.75rem 0 0;
		font-size: 1.1875rem;
	}

	.v .facts {
		flex-wrap: nowrap;
		gap: 0.625rem;
	}

	.v .joined {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
	}

	.v li :global(.mongol) {
		--leading: 1.3;
	}
</style>
