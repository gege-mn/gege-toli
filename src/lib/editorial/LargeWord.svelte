<script lang="ts">
	// A word at work: standing large at the left, as an entry's own page shows it, or what its
	// spelling was and what it becomes, and beside it its Cyrillic and all there is to decide it
	// by; in bichig that goes on from the left in rows. What can be done with it stands at the
	// right where the window is wide enough (`aside`), else after the rest. The word and what is
	// done with it stay in sight while the rest is read.
	import type { Snippet } from 'svelte';
	import type { Definition } from '#lib/definitions.ts';
	import type { Fact } from '#lib/entry/facts.ts';
	import Meanings from '#lib/entry/Meanings.svelte';
	import { groupsOf } from '#lib/entry/senses.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import { hyphenated } from '#lib/ui/hyphen.ts';
	import { inSight } from '#lib/ui/in-sight.ts';
	import Compared from './Compared.svelte';
	import type { Proposal } from './diff.ts';

	type Props = {
		word: Pick<Proposal, 'bichig' | 'roman' | 'cyrillic'>;
		/** Its spelling as it was, where that changes. */
		was?: { bichig: string; roman: string };
		/** What is said of it on the line under its Cyrillic. */
		facts: readonly Fact[];
		/** Of its heading. */
		level?: 1 | 2;
		definitions?: readonly Definition[];
		/** A spelling found wrong. */
		wrong?: boolean;
		/** The word small, over a form that shows it large again. */
		compact?: boolean;
		/** Over the headword: what the word is doing here. */
		over?: Snippet;
		aside?: Snippet;
		children?: Snippet;
		/** What comes of it after that, and after what can be done with it: what people say. */
		more?: Snippet;
	};

	let {
		word,
		was,
		facts,
		level = 1,
		definitions = [],
		wrong = false,
		compact = false,
		over,
		aside,
		children,
		more
	}: Props = $props();

	const vertical = isVertical();
	const headword = $derived(word.cyrillic[0] ?? '');
	const others = $derived(word.cyrillic.slice(1));
	const size = $derived(
		headword.length <= 13 ? 'short' : headword.length <= 26 ? 'long' : 'phrase'
	);
</script>

<!-- eslint-disable svelte/no-useless-mustaches -- Svelte trims the spaces at an element's ends -->
<div class={['large', vertical ? 'v' : 'h', aside && 'beside', was && 'two', compact && 'compact']}>
	<div class={['word', wrong && 'wrong']}>
		{#if was}
			<Compared before={was} after={word} columns={3} />
		{:else}
			<Spelling text={word.bichig} columns={4} />
		{/if}
	</div>

	<header class="top">
		{#if over}<div class="over">{@render over()}</div>{/if}
		<div class="name">
			<svelte:element this={`h${level}`} class={['headword', size]} lang="mn-Cyrl">
				{hyphenated(headword)}
			</svelte:element>
			{#if others.length > 0}<p class="others" lang="mn-Cyrl">{others.join('; ')}</p>{/if}
			{#if facts.length > 0}
				<p class="line">
					{#each facts as fact, i (i)}{#if i > 0}<span aria-hidden="true">
								{' · '}
							</span>{/if}<span lang={fact.lang}>{fact.text}</span>{/each}
				</p>
			{/if}
		</div>
	</header>

	{#if definitions.length > 0}
		<div class="means"><Meanings groups={groupsOf(definitions)} open={3} /></div>
	{/if}
	{#if children}<div class="body">{@render children()}</div>{/if}
	{#if aside}<div class="aside" {@attach inSight}>{@render aside()}</div>{/if}
	{#if more}<div class="more">{@render more()}</div>{/if}
</div>

<style>
	.large {
		display: grid;
		grid-template-areas: 'word top' 'word means' 'word body' 'word more';
		grid-template-columns: minmax(12rem, 25rem) minmax(0, 44rem);
		grid-template-rows: auto auto auto 1fr;
		column-gap: clamp(1.5rem, 4vw, 3.5rem);
	}

	.beside {
		grid-template-areas: 'word top aside' 'word means aside' 'word body aside' 'word more aside';
		grid-template-columns: minmax(11rem, 1fr) minmax(0, 2fr) minmax(14rem, 1fr);
	}

	h1,
	h2,
	p {
		margin: 0;
	}

	/* As wide as its column lets it be, which is what `cqw` is a part of. */
	.word {
		--max: 9rem;
		--room: clamp(14rem, calc(100dvh - var(--head) - 5rem), 30rem);
		--across: 100cqw;
		container-type: inline-size;
		position: sticky;
		top: 1.5rem;
		grid-area: word;
		align-self: start;
		display: grid;
		justify-items: center;
		color: var(--color-ink);
	}

	.compact .word {
		--max: 4.5rem;
		--room: 13rem;
		--across: 9rem;
		container-type: normal;
		position: static;
		min-width: 5rem;
	}

	.wrong {
		color: var(--color-danger);
	}

	.top {
		grid-area: top;
	}

	.over {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1rem;
		margin-bottom: 0.75rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.headword {
		font-size: 3.25rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	.headword.long {
		font-size: 2.5rem;
	}

	.headword.phrase {
		font-size: 1.875rem;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}

	.others {
		margin-top: 0.375rem;
		font-size: 1.25rem;
		line-height: 1.4;
	}

	.line {
		margin-top: 0.375rem;
		color: var(--color-dim);
		font-size: 1.125rem;
		line-height: 1.45;
	}

	.means {
		grid-area: means;
		padding-top: 1.75rem;
	}

	.body {
		grid-area: body;
		display: grid;
		gap: 2.25rem;
		align-content: start;
		min-width: 0;
		padding-top: 2rem;
	}

	.more {
		grid-area: more;
		display: grid;
		gap: 3rem;
		align-content: start;
		min-width: 0;
		padding-top: 3rem;
	}

	.aside {
		position: sticky;
		top: min(1.5rem, calc(100dvh - 1.5rem - var(--tall, 0px)));
		grid-area: aside;
		align-self: start;
		min-width: 0;
	}

	/* What the word is doing here stands in the column the labels under it have. */
	.v .top {
		display: grid;
		grid-template-columns: minmax(1.75rem, auto) minmax(0, 1fr);
		gap: 0.75rem;
	}

	.v .over {
		--down: 15rem;
		flex-flow: column nowrap;
		align-items: center;
		gap: 0.625rem;
		margin: 0;
		font-size: 1.125rem;
	}

	.v .over :global(.mongol) {
		--leading: 1.35;
	}

	.v .name {
		grid-column: 2;
	}

	.v .headword {
		font-size: 2.75rem;
	}

	.v .headword.long {
		font-size: 2.25rem;
	}

	.v .headword.phrase {
		font-size: 1.625rem;
	}

	.v .means {
		padding-left: 2.5rem;
	}

	.v .body {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.75rem 2.25rem;
	}

	/* A part of the page, and what is said, take a row; what changes takes its own width. */
	.v .body > :global(:is(.part, .lines, .notice)) {
		flex: 1 0 100%;
		min-width: 0;
	}

	.v.compact .body > :global(.notice) {
		flex: 0 1 auto;
	}

	@media (width >= 75rem) {
		.v {
			column-gap: 2.5rem;
			grid-template-columns: 12rem minmax(0, 1fr);
		}

		.v.two {
			grid-template-columns: 19rem minmax(0, 1fr);
		}

		.v.beside {
			grid-template-columns: 12rem minmax(0, 1fr) 17rem;
		}

		.v.two.beside {
			grid-template-columns: 17rem minmax(0, 1fr) 17rem;
		}
	}

	@media (width < 75rem) {
		.word {
			--max: 7rem;
		}

		.large {
			grid-template-columns: minmax(11rem, 17rem) minmax(0, 1fr);
		}

		.beside {
			grid-template-areas: 'word top' 'word means' 'word body' 'word aside' 'word more';
			grid-template-rows: auto auto auto auto 1fr;
		}

		.aside {
			position: static;
			padding-top: 2.25rem;
		}
	}

	/* A phone on its side: what is done with the word needs the width more than the word does. */
	@media (48rem <= width < 60rem) {
		.v.large:not(.two, .compact) {
			grid-template-columns: minmax(8rem, 11rem) minmax(0, 1fr);
		}
	}

	@media (width >= 48rem) {
		.large.compact {
			grid-template-columns: auto minmax(0, 1fr);
		}
	}

	/* Across, what is done with it is as wide as the last panel of the form under it. */
	@media (width >= 75rem) {
		.beside.compact {
			grid-template-columns: auto minmax(0, 1fr) calc((100% - 1.25rem) / 2.7);
		}

		.v.beside.compact {
			grid-template-columns: auto minmax(0, 1fr) minmax(17rem, 19rem);
		}

		/* What is unfolded there goes to the right, beside the rest, and not far down past it. */
		.v.beside.compact:has(> .aside :global([open])) {
			grid-template-columns: auto minmax(0, 1fr) minmax(17rem, 37rem);
		}
	}

	/* A phone: the word and its Cyrillic side by side, two spellings over it, the rest under. */
	@media (width < 48rem) {
		.large {
			grid-template-areas: 'word top' 'means means' 'body body' 'aside aside' 'more more';
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-rows: auto;
			column-gap: 1.25rem;
		}

		.two {
			grid-template-areas: 'word' 'top' 'means' 'body' 'aside' 'more';
			grid-template-columns: minmax(0, 1fr);
		}

		.word {
			--max: 5.5rem;
			--room: 16rem;
			--across: 9rem;
			container-type: normal;
			position: static;
			align-self: center;
			min-width: 5rem;
		}

		.two .word {
			--across: 17rem;
			justify-items: start;
			margin-bottom: 1.5rem;
		}

		.top {
			align-self: center;
		}

		.headword,
		.v .headword {
			font-size: 2rem;
		}

		.headword.long,
		.v .headword.long {
			font-size: 1.5rem;
		}

		.headword.phrase,
		.v .headword.phrase {
			font-size: 1.25rem;
		}

		.others {
			font-size: 1.0625rem;
		}

		.line {
			font-size: 1rem;
		}

		.v .means {
			padding-left: 0;
		}
	}
</style>
