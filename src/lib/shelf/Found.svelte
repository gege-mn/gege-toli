<script lang="ts">
	// The words a query named, large enough to tell apart: each its script standing beside its
	// Cyrillic, with the start of what it means or what it names. The whole of each is a link.
	import { getLocale, isBichig, localize } from '#lib/shell/locale.ts';
	import { langOf } from '#lib/ui/html.ts';
	import type { RowWord } from './row.ts';
	import Spelling from './Spelling.svelte';

	type Props = {
		words: readonly (RowWord & { roman: string })[];
		/** The heading the list is named by. */
		labelledby?: string;
	};

	let { words, labelledby }: Props = $props();

	const bichig = isBichig(getLocale());
</script>

<ul class="found" aria-labelledby={labelledby}>
	{#each words as word (word.id)}
		<li>
			<a href={localize(`/w/${word.id}`)}>
				<span class="script" aria-hidden="true"><Spelling text={word.bichig} columns={3} /></span>
				<span class="words">
					<span class="caption" lang="mn-Cyrl">{word.caption}</span>
					{#if !bichig}<span class="roman" lang="mn-Latn">{word.roman}</span>{/if}
					{#if word.under}<span class="under" lang={langOf(word.under)}>{word.under}</span>{/if}
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.found {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		padding-right: 2.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	li:only-child {
		grid-column: 1 / -1;
	}

	a {
		display: grid;
		grid-template-columns: 7rem minmax(0, 1fr);
		gap: 1.25rem;
		align-items: center;
		height: 100%;
		padding-block: 1.25rem;
		color: inherit;
		text-decoration: none;
	}

	.script {
		--max: 3.5rem;
		--room: 10.5rem;
		--across: 7rem;
		display: grid;
		place-items: center;
		min-height: var(--room);
	}

	.words {
		display: grid;
		gap: 0.125rem;
	}

	.caption {
		font-size: 1.75rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.roman {
		color: var(--color-dim);
	}

	.under {
		display: -webkit-box;
		margin-top: 0.375rem;
		overflow: hidden;
		line-height: 1.45;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	a:hover .caption,
	a:hover .script {
		color: var(--color-acc);
	}
</style>
