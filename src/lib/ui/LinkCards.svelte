<script lang="ts">
	// Places to go, as titem's home shows its tools: a card each with a filled
	// icon tile, a name and a line about it. Across, a grid that turns into a
	// list of rows on a phone; in the bichig site, columns of cards two high
	// that run on sideways and fill the height, or three high (`rows`), each
	// card's words beside its tile.
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		/** What the list is, read out. */
		label: Label;
		items: { href: string; icon: IconName; title: Label; line?: Label }[];
		/** Rows of cards in the bichig site: 1 for a short list, 3 for three cards in one column. */
		rows?: 1 | 2 | 3;
	};

	let { label, items, rows = 2 }: Props = $props();

	const vertical = isVertical();
</script>

<ul
	class={['cards', vertical ? 'v' : 'h', rows === 3 && 'thirds']}
	style:--rows={rows}
	aria-label={spoken(label)}
>
	{#each items as item (item.href)}
		<li>
			<a class="card" href={item.href}>
				<span class="tile"><Icon name={item.icon} size={28} /></span>
				<span class="text">
					<strong><Text of={item.title} /></strong>
					{#if item.line}<span class="line"><Text of={item.line} /></span>{/if}
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.cards {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.card {
		display: flex;
		height: 100%;
		border-radius: 1.25rem;
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-ink);
		text-decoration: none;
		transition: background-color 0.15s;
	}

	.card:hover {
		background: var(--color-wash);
	}

	.card:focus-visible {
		border-radius: 1.25rem;
	}

	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.75rem;
		height: 3.75rem;
		border-radius: 1.125rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.text {
		display: flex;
		min-width: 0;
	}

	strong {
		font-weight: 600;
	}

	.line {
		color: var(--color-dim);
	}

	/* As many tracks as there are cards: three never leave a fourth one empty. */
	.h {
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
	}

	.h .card {
		flex-direction: column;
		gap: 1rem;
		padding: 1.25rem;
	}

	.h .text {
		flex-direction: column;
		gap: 0.25rem;
	}

	.h strong {
		font-size: 1.125rem;
	}

	.h .line {
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	@media (width < 48rem) {
		.h {
			grid-template-columns: minmax(0, 1fr);
		}

		.h .card {
			flex-direction: row;
			align-items: center;
			gap: 1rem;
			padding: 0.875rem;
		}

		.h .tile {
			align-self: flex-start;
		}
	}

	.v {
		grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
		grid-auto-columns: 13.5rem;
		grid-auto-flow: column;
		flex: none;
		height: 100%;
	}

	.v .card {
		flex-direction: column;
		gap: 1rem;
		padding: 1rem;
	}

	.v .text {
		flex: 1;
		gap: 0.5rem;
		min-height: 0;
	}

	.v strong {
		--leading: 1.2;
		font-size: 1.5rem;
		font-weight: 400;
	}

	.v .line {
		--leading: 1.5;
		font-size: 1rem;
	}

	.v :global(.mongol) {
		max-height: 100%;
	}

	@media (width < 40rem) {
		.v {
			grid-auto-columns: 11rem;
		}
	}

	.v.thirds {
		grid-auto-columns: 15.5rem;
	}

	.v.thirds .card {
		flex-direction: row;
	}

	@media (width < 40rem) {
		.v.thirds {
			grid-auto-columns: 14rem;
		}

		.v.thirds .card {
			gap: 0.75rem;
			padding: 0.875rem;
		}
	}

	/* Too short to stand two cards in: one row, the tile beside the words, the
	   card as wide as they are. */
	@media (height < 34rem) {
		.v,
		.v.thirds {
			grid-template-rows: minmax(0, 1fr);
			grid-auto-columns: max-content;
		}

		.v .card {
			flex-direction: row;
		}
	}
</style>
