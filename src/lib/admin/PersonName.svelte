<script lang="ts">
	// A person on the admin pages: their name in the page's script and their
	// number, linked to their admin page unless `link` is false. A name in
	// bichig stands in its own column in either mode.
	import type { Contributor } from '#lib/contributors.ts';
	import { numbered } from '#lib/shell/account.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import { formatNumber } from './format.ts';
	import { nameOf } from './names.ts';

	type Props = {
		id: number;
		name: Contributor['name'] | null | undefined;
		link?: boolean;
		class?: string;
	};

	let { id, name, link = true, class: className }: Props = $props();

	const vertical = isVertical();
	const n = $derived(nameOf(name, id));
	const number = $derived(vertical ? `№ ${formatNumber(id)}` : numbered(id));
</script>

{#snippet inside()}
	{#if n.bichig}<Bichig text={n.bichig} twin={n.spoken} size="1em" class="script" />{/if}
	{#if n.across}<span class="across">{n.across}</span>{/if}
	<span
		class={['number', vertical && 'upright-number']}
		aria-hidden={vertical ? 'true' : undefined}
	>
		{number}
	</span>{#if vertical}<span class="vh">{numbered(id)}</span>{/if}
{/snippet}

{#if link}
	<a class={['person', vertical && 'v', className]} href={localize(`/admin/people/${id}`)}>
		{@render inside()}
	</a>
{:else}
	<span class={['person', vertical && 'v', className]}>{@render inside()}</span>
{/if}

<style>
	.person {
		display: inline-flex;
		align-items: baseline;
		gap: 0.375rem;
		color: inherit;
	}

	a.person {
		text-decoration: none;
	}

	a.person:hover .across,
	a.person:hover :global(.script) {
		color: var(--color-acc);
	}

	.number {
		color: var(--color-dim);
		font-size: 0.875em;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	/* In a column: the name down, the number standing under it. */
	.v {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
	}

	.v :global(.script) {
		max-height: 12rem;
	}
</style>
