<script lang="ts">
	// One role change from the event log: whose, from what to what, by whom
	// (and who asked, when a second editor carried it out), when and why.
	import type { Contributor } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { RoleChange } from '#lib/server/admin/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { sayDate } from '#lib/ui/format.ts';
	import FreeText from './FreeText.svelte';
	import PersonName from './PersonName.svelte';
	import RoleBadge from './RoleBadge.svelte';

	type Props = {
		change: RoleChange;
		names: Record<number, Contributor['name'] | null>;
		subject?: boolean;
	};

	let { change, names, subject = true }: Props = $props();

	const vertical = isVertical();
</script>

<div class={['item', vertical && 'v']}>
	<a class="figure date" href={localize(`/log/${change.event}`)}>
		<Figure of={sayDate(change.at)} />
	</a>
	{#if subject}<PersonName id={change.subject} name={names[change.subject]} />{/if}
	<span class="roles">
		<RoleBadge role={change.from} />
		<Icon name={vertical ? 'chevron-down' : 'arrow-right'} size={16} />
		<RoleBadge role={change.to} />
	</span>
	<span class="meta">
		<Text of={m.admin_by} />
		<PersonName id={change.actor} name={names[change.actor]} />
		{#if change.first !== null}
			<Text of={m.admin_askedBy} />
			<PersonName id={change.first} name={names[change.first]} />
		{/if}
	</span>
	{#if change.reason}<FreeText text={change.reason} />{/if}
</div>

<style>
	.item {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.875rem;
	}

	.date {
		color: var(--color-dim);
		font-size: 0.875rem;
		text-decoration: none;
	}

	.date:hover {
		color: var(--color-acc);
	}

	.roles,
	.meta {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.meta {
		flex-wrap: wrap;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.v {
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	.v .roles,
	.v .meta {
		flex-direction: column;
		flex-wrap: nowrap;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 12rem;
	}
</style>
