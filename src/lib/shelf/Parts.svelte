<script lang="ts">
	// The parts of a long page as links to each: in a row under its title, and on the bichig site
	// in the columns beside it.
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';

	type Props = { label: Label; parts: readonly { id: string; title: Label }[] };

	let { label, parts }: Props = $props();

	const vertical = isVertical();
</script>

<nav class={['parts', vertical ? 'v' : 'h']} aria-label={spoken(label)}>
	{#each parts as part (part.id)}
		<a href="#{part.id}"><Text of={part.title} /></a>
	{/each}
</nav>

<style>
	.parts {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
	}

	a {
		display: block;
		padding-block: 0.5rem;
		color: var(--color-dim);
		font-size: 1.0625rem;
		font-weight: 500;
		text-decoration: none;
	}

	a::first-letter {
		text-transform: uppercase;
	}

	a:hover {
		color: var(--color-acc);
	}

	.v {
		writing-mode: vertical-lr;
		max-height: min(32rem, calc(100dvh - 3rem));
	}

	.v a {
		padding: 0 0.375rem;
		font-size: 1.1875rem;
	}

	.v a :global(.mongol) {
		--leading: 1.3;
	}

	@media (width < 48rem) {
		.v {
			max-height: 11rem;
		}
	}
</style>
