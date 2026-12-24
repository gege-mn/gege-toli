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

<svelte:element
	this={link ? 'a' : 'span'}
	class={['person', vertical && 'v', className]}
	href={link ? localize(`/admin/people/${id}`) : undefined}
>
	{#if name}<Name person={{ id, name }} />{/if}
	{#if !name || number}
		<span class={['number', name && 'beside']}><Figure of={sayNumbered(id)} /></span>
	{/if}
</svelte:element>

<style>
	.person {
		display: inline-flex;
		align-items: baseline;
		gap: 0.375em;
		color: var(--color-ink);
		text-decoration: none;
	}

	a.person {
		font-weight: 500;
	}

	a.person:hover {
		color: var(--color-acc);
	}

	.number {
		white-space: nowrap;
	}

	.beside {
		color: var(--color-dim);
		font-size: 0.75em;
		font-weight: 400;
	}

	/* In a column: the name down, the number on its side under it. */
	.v {
		flex-direction: column;
		align-items: center;
	}

	.v :global(.mongol) {
		--leading: 1.3;
		max-height: var(--down);
	}
</style>
