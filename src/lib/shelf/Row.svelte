<script lang="ts">
	// A few words beside one another, each a link to its entry: another way to write a word, others
	// written alike, the soums of an aimag. Small columns that go on into the next line.
	import { localize } from '#lib/shell/locale.ts';
	import Column from './Column.svelte';
	import type { RowWord } from './row.ts';

	type Props = { words: readonly RowWord[]; columns?: number };

	let { words, columns = 2 }: Props = $props();
</script>

<ul class={['row', columns > 2 && 'wide']}>
	{#each words as word (word.id)}
		<li>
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
	.row {
		--column: 5.5rem;
		--hung: 6.5rem;
		--script: 1.5rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 0;
		margin: 0 0 0 -0.75rem;
		padding: 0;
		list-style: none;
	}

	/* Names and phrases of several words fill their columns, and need no moving to the left. */
	.wide {
		margin-left: 0;
	}

	li {
		flex: none;
		width: var(--column);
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

	.row :global(.column) {
		padding-top: 0.25rem;
	}

	.row :global(:is(.caption, .under)) {
		display: block;
		text-wrap: balance;
	}
</style>
