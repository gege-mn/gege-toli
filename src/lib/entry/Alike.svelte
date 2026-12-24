<script lang="ts">
	// Other words written as this one is, in either script. Those spelled otherwise in bichig
	// stand as small columns; those spelled the same are told by their Cyrillic alone, since the
	// word itself stands beside them.
	import Row from '#lib/shelf/Row.svelte';
	import type { RowWord } from '#lib/shelf/row.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { langOf } from '#lib/ui/html.ts';

	type Props = {
		words: readonly RowWord[];
		/** The spelling of the word the page is about. */
		bichig: string;
	};

	let { words, bichig }: Props = $props();

	const vertical = isVertical();
	const otherwise = $derived(words.filter((word) => word.bichig !== bichig));
	const same = $derived(words.filter((word) => word.bichig === bichig));
</script>

<div class="alike">
	{#if otherwise.length > 0}<Row words={otherwise} />{/if}
	{#if same.length > 0}
		<ul class={{ vertical }}>
			{#each same as word (word.id)}
				<li>
					<a href={localize(`/w/${word.id}`)} lang="mn-Cyrl">{word.caption}</a>
					{#if word.under}<span lang={langOf(word.under)}>{word.under}</span>{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.alike {
		display: grid;
		gap: 1rem;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.vertical {
		flex-direction: column;
	}

	li {
		line-height: 1.5;
	}

	a {
		margin-right: 0.375rem;
		color: var(--color-ink);
		font-size: 1.125rem;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	a:hover {
		color: var(--color-acc);
	}

	span {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}
</style>
