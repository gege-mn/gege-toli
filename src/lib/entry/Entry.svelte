<script lang="ts">
	// A word as the home page shows it: the word itself standing large at the left, nothing drawn
	// round it, and beside it what it is in Cyrillic and the first of what it means. On the bichig
	// site the block about the word stays upright, as the meanings are written in Cyrillic, and the
	// page's own words stand at its right. On a phone the word and its Cyrillic share the first
	// lines and the meanings go on under both. A word's own page is `WordPage`.
	import type { Snippet } from 'svelte';
	import type { Definition } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import type { Word } from '#lib/words.ts';
	import Meanings from './Meanings.svelte';
	import { groupsOf } from './senses.ts';
	import Title from './Title.svelte';

	type Props = {
		word: Word;
		definitions: readonly Definition[];
		/** Over the headword: what the word is doing here. */
		over: Label;
		/** What can be done with the word. */
		acts: Snippet;
		/** Beside it all, where the window is wide enough; else after it. */
		aside: Snippet;
	};

	let { word, definitions, over, acts, aside }: Props = $props();

	/** How many of its senses it shows. */
	const SENSES = 3;

	const vertical = isVertical();
</script>

<article class={['entry', vertical ? 'v' : 'h']} aria-labelledby="headword">
	<div class="word"><Spelling text={word.bichig} columns={4} /></div>
	<div class="top"><Title {word} {over} level={2} /></div>
	{#if definitions.length > 0}
		<div class="means">
			<Meanings groups={groupsOf(definitions)} headword={word.cyrillic[0]} brief open={SENSES} />
		</div>
	{/if}
	<div class="acts">{@render acts()}</div>
	<aside aria-label={spoken(m.part_all)}>{@render aside()}</aside>
</article>

<style>
	.entry {
		display: grid;
		flex: 1;
		grid-template-areas:
			'word . aside'
			'word top aside'
			'word means aside'
			'word acts aside'
			'word . aside';
		grid-template-columns: minmax(16rem, 29.4rem) minmax(0, 1fr) auto;
		grid-template-rows: 1fr auto auto auto 1fr;
		align-content: center;
		column-gap: clamp(1.5rem, 4vw, 3.5rem);
		padding: 2rem var(--gutter) 2.5rem;
	}

	/* The face hangs its spine left of a column's middle; the spine is what stands in the middle
	   here. */
	.word {
		--max: 10rem;
		--room: clamp(16rem, calc(100dvh - var(--head) - var(--shelf) - 4.5rem), 32.5rem);
		--across: 25rem;
		grid-area: word;
		align-self: start;
		display: grid;
		place-items: center;
		min-height: var(--room);
		color: var(--color-ink);
	}

	.word :global(.spelling) {
		translate: calc(-1 * var(--vui-spine)) 0;
	}

	.top {
		grid-area: top;
		min-width: 0;
	}

	.means {
		grid-area: means;
		padding-top: 2rem;
	}

	.acts {
		grid-area: acts;
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.75rem;
		padding-top: 1.75rem;
		font-size: 1rem;
		font-weight: 550;
	}

	.acts :global(a) {
		color: var(--color-dim);
		text-decoration: none;
	}

	.acts :global(a:hover) {
		color: var(--color-acc);
	}

	aside {
		grid-area: aside;
		align-self: center;
	}

	/* The page's own words stand at the right of the block about the word. */
	.v {
		grid-template-areas: 'word top acts aside' 'word means acts aside';
		grid-template-columns: minmax(14rem, 25rem) minmax(0, 1fr) auto auto;
		grid-template-rows: auto 1fr;
		column-gap: clamp(1.5rem, 2.8vw, 2.75rem);
	}

	.v .top {
		position: relative;
		padding-top: 2.25rem;
	}

	/* A column of its own at the left, so the headword stands where every headword does. */
	.v .top :global(.over) {
		position: absolute;
		top: 0.25rem;
		right: calc(100% + 0.5rem);
		margin: 0;
	}

	.v .acts {
		flex-wrap: nowrap;
		align-self: start;
		gap: 1.25rem;
		padding-top: 1.25rem;
		font-size: 1.4375rem;
		font-weight: 400;
	}

	.v .acts :global(.mongol),
	.v aside :global(.mongol) {
		--leading: 1.3;
		max-height: 24rem;
	}

	.v aside {
		justify-self: end;
		align-self: start;
		padding-top: 1.25rem;
	}

	@media (width < 75rem) {
		.word {
			--max: 8rem;
			--across: 15rem;
		}

		.entry {
			grid-template-areas:
				'word .'
				'word top'
				'word means'
				'word acts'
				'word .'
				'aside aside';
			grid-template-columns: minmax(12rem, 18rem) minmax(0, 1fr);
			grid-template-rows: 1fr auto auto auto 1fr auto;
		}

		.v {
			grid-template-areas: 'word top acts' 'word means acts' 'aside aside aside';
			grid-template-columns: minmax(12rem, 18rem) minmax(0, 1fr) auto;
			grid-template-rows: auto 1fr auto;
		}

		aside,
		.v aside {
			justify-self: start;
			padding-top: 2.5rem;
		}
	}

	/* A phone: the word and its Cyrillic side by side, the rest under both. */
	@media (width < 48rem) {
		.entry {
			grid-template-areas: 'word top' 'means means' 'acts acts' 'aside aside';
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-rows: auto;
			align-content: start;
			column-gap: 1.25rem;
			padding: 0.75rem var(--gutter) 2rem;
		}

		.word {
			--max: 6rem;
			--room: 17.5rem;
			--across: 9rem;
			align-self: center;
			min-width: 7rem;
			min-height: 0;
		}

		.top,
		.v .top {
			align-self: center;
			padding-top: 0;
		}

		.top :global(.over),
		.v .top :global(.over) {
			position: static;
			margin-bottom: 0.375rem;
		}

		.means,
		.acts {
			padding-top: 1.5rem;
		}

		aside {
			justify-self: stretch;
		}

		/* In bichig what can be done with the word stands beside it, under its Cyrillic. */
		.v {
			grid-template-areas: 'word top' 'word acts' 'means means' 'aside aside';
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-rows: auto;
		}

		.v .top {
			align-self: end;
		}

		.v .acts {
			gap: 0.875rem;
			padding-top: 1rem;
			font-size: 1.1875rem;
		}

		.v .acts :global(.mongol) {
			max-height: 8rem;
		}
	}
</style>
