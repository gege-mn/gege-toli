<script lang="ts">
	// A person on the admin pages: their name as the site shows names, and
	// always their number, linked to their admin page unless `link` is false.
	// Editors see the name even of someone shown by number elsewhere.
	import { numbered, type FullName } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Name from '#lib/ui/PersonName.svelte';
	import { numeral } from '#lib/ui/format.ts';

	type Props = {
		id: number;
		name: FullName | null | undefined;
		link?: boolean;
		class?: string;
	};

	let { id, name, link = true, class: className }: Props = $props();

	const vertical = isVertical();
</script>

{#snippet inside()}
	{#if name}<Name person={{ id, name }} class="script" />{/if}
	<span
		class={['number', vertical && 'upright-number']}
		aria-hidden={vertical ? 'true' : undefined}
	>
		{vertical ? `№ ${numeral(id)}` : numbered(id)}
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
