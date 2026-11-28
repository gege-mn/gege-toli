<script lang="ts">
	// A person on the admin pages: their name as the site shows names, linked
	// to their admin page unless `link` is false. Editors see the name even of
	// someone shown by number elsewhere; the number stands in only for someone
	// with no name yet, or beside the name where `number` asks for it.
	import type { FullName } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import Name from '#lib/ui/PersonName.svelte';

	type Props = {
		id: number;
		name: FullName | null | undefined;
		link?: boolean;
		/** The number beside the name too. */
		number?: boolean;
		class?: string;
	};

	let { id, name, link = true, number = false, class: className }: Props = $props();

	const vertical = isVertical();
</script>

{#snippet inside()}
	{#if name}<Name person={{ id, name }} class="script" />{/if}
	{#if !name || number}<span class="number"><Figure of={sayNumbered(id)} /></span>{/if}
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
