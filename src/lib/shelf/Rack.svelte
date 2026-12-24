<script lang="ts">
	// Many words on shelves one under another, as many to a shelf as the page is wide: a list of
	// names or places, what a search found. Each is a link to its entry.
	import { localize } from '#lib/shell/locale.ts';
	import Column from './Column.svelte';
	import type { RowWord } from './row.ts';

	type Props = {
		words: readonly (RowWord & {
			/** What a link on the page opens the list at. */
			anchor?: string;
		})[];
		/** How many columns a phrase stands in; more take a wider place. */
		columns?: number;
		/** The heading the list is named by. */
		labelledby?: string;
	};

	let { words, columns = 2, labelledby }: Props = $props();
</script>

<ul class={['rack', columns > 2 && 'wide']} aria-labelledby={labelledby}>
	{#each words as word (`${word.id} ${word.caption}`)}
		<li id={word.anchor}>
			<a href={localize(`/w/${word.id}`)}>
				<Column
					bichig={word.bichig}
					caption={word.caption}
					under={word.under}
					wrong={word.wrong}
					{columns}
				/>
			</a>
		</li>
	{/each}
</ul>

<style>
	.rack {
		--hung: 8.5rem;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--column), 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.wide {
		--column: 9.5rem;
		--hung: 10rem;
	}

	li {
		padding-bottom: 1rem;
		border-top: 1px solid var(--color-hairline);
		scroll-margin-top: 1.5rem;
	}

	a {
		display: block;
		height: 100%;
		color: inherit;
		text-decoration: none;
	}

	a:hover :global(.column),
	a:hover :global(.caption) {
		color: var(--color-acc);
	}

	a:focus-visible {
		outline-offset: -4px;
	}

	/* There is room for the whole of a long name; a meaning is told by its beginning. */
	.rack :global(.caption),
	.wide :global(.under) {
		display: block;
		text-wrap: balance;
	}

	.rack:not(.wide) :global(.under) {
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
</style>
