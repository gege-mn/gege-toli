<script lang="ts">
	// One role change from the event log: whose, from what to what, by whom
	// (and who asked, when a second editor carried it out), when and why.
	import type { Contributor } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { RoleChange } from '#lib/server/admin/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import FreeText from './FreeText.svelte';
	import PersonName from './PersonName.svelte';
	import RoleStep from './RoleStep.svelte';

	type Props = {
		change: RoleChange;
		names: Record<number, Contributor['name'] | null>;
		subject?: boolean;
	};

	let { change, names, subject = true }: Props = $props();

	const vertical = isVertical();
</script>

{#snippet by(label: typeof m.admin_by, id: number)}
	<span class="by">
		<Text of={label} />
		<PersonName {id} name={names[id]} />
	</span>
{/snippet}

<div class={['change', vertical && 'v']}>
	{#if subject}<PersonName id={change.subject} name={names[change.subject]} />{/if}
	<RoleStep from={change.from} to={change.to} />
	<a class="when" href={localize(`/log/${change.event}`)}><When at={change.at} /></a>
	{@render by(m.admin_by, change.actor)}
	{#if change.first !== null}{@render by(m.admin_askedBy, change.first)}{/if}
	{#if change.reason}<p class="why"><FreeText text={change.reason} /></p>{/if}
</div>

<style>
	.change {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
	}

	.when,
	.by {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.when {
		text-decoration: none;
	}

	.when:hover {
		color: var(--color-acc);
	}

	.by {
		display: inline-flex;
		align-items: baseline;
		gap: 0.375rem;
	}

	.why {
		max-width: 40rem;
		margin: 0;
		line-height: 1.5;
	}

	.v {
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
		font-size: 1.1875rem;
	}

	.v .by {
		flex-direction: column;
		align-items: center;
	}

	.v .why {
		font-size: 1rem;
	}

	.v :global(.mongol) {
		--leading: 1.3;
	}
</style>
