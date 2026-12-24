<script lang="ts">
	// The letters a list can be opened at. They are Cyrillic, so they run across; beside the title
	// of a page of the bichig site they stand in two columns, in reach however far the list goes.
	import { isVertical } from '#lib/shell/locale.ts';
	import { spoken, type Label } from '#lib/ui/words.ts';

	type Props = {
		label: Label;
		letters: readonly { letter: string; href: string; current?: boolean }[];
	};

	let { label, letters }: Props = $props();

	const vertical = isVertical();
</script>

<nav
	class={['index', vertical ? 'v' : 'h']}
	aria-label={spoken(label)}
	lang="mn-Cyrl"
	style:--rows={Math.ceil(letters.length / 2)}
>
	{#each letters as one (one.letter)}
		<a href={one.href} aria-current={one.current ? 'page' : undefined}>{one.letter}</a>
	{/each}
</nav>

<style>
	.index {
		display: flex;
		flex-wrap: wrap;
	}

	.h {
		margin-left: -0.625rem;
	}

	a {
		display: grid;
		place-items: center;
		min-width: 2.2rem;
		min-height: 2.5rem;
		color: var(--color-dim);
		font-size: 1.125rem;
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	a[aria-current] {
		color: var(--color-acc);
		box-shadow: inset 0 -2px var(--color-acc);
	}

	@media (width >= 48rem) {
		.v {
			display: grid;
			grid-template-rows: repeat(
				var(--rows),
				minmax(1.5rem, min(2.25rem, (100dvh - 3rem) / var(--rows)))
			);
			grid-auto-flow: column;
		}

		.v a {
			min-height: 0;
		}
	}
</style>
