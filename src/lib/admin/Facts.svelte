<script lang="ts">
	// Counts said plainly: what is counted, then how many, one after another in a line. On the
	// bichig site each is a column, its number on its side under it.
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Fact = {
		label: Label;
		count: number;
		/** To the list of them. */
		href?: string;
	};

	type Props = { facts: readonly Fact[] };

	let { facts }: Props = $props();

	const vertical = isVertical();
</script>

<ul class={['facts', vertical && 'v']}>
	{#each facts as fact (fact.label)}
		<li>
			<svelte:element this={fact.href ? 'a' : 'span'} class="fact" href={fact.href}>
				<span class="of"><Text of={fact.label} /></span>
				<Figure of={sayNumber(fact.count)} />
			</svelte:element>
		</li>
	{/each}
</ul>

<style>
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.fact {
		display: inline-flex;
		align-items: baseline;
		gap: 0.5rem;
		padding-block: 0.375rem;
		color: var(--color-ink);
		text-decoration: none;
	}

	a.fact {
		align-items: center;
		min-height: 2.75rem;
	}

	.of {
		color: var(--color-dim);
	}

	a:hover,
	a:hover .of {
		color: var(--color-acc);
	}

	.v {
		gap: 1rem 1.25rem;
	}

	.v .fact {
		flex-direction: column;
		align-items: center;
		min-width: 1.75rem;
		padding: 0;
		font-size: 1.1875rem;
	}

	.v .fact :global(.mongol) {
		--leading: 1.3;
	}
</style>
