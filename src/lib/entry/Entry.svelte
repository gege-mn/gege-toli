<script lang="ts">
	// A word as the whole page shows it: the word itself standing large at the left, nothing drawn
	// round it, and beside it what it is in Cyrillic and what it means. On the bichig site the
	// block about the word stays upright, as the meanings are written in Cyrillic, and the page's
	// own words stand at its right. On a phone the word and its Cyrillic share the first lines and
	// the meanings go on under both.
	import type { Snippet } from 'svelte';
	import type { Definition } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import type { Names, Word } from '#lib/words.ts';
	import { badge, facts } from './facts.ts';
	import Meanings from './Meanings.svelte';

	type Props = {
		word: Word;
		definitions: readonly Definition[];
		/** The entries of the places it lies in, by what it is there. */
		places?: Partial<Record<Names, readonly { id: number; cyrillic: string[] }[]>>;
		/** Over the headword: what the word is doing here. */
		over?: Label;
		/** The level of the headword's heading; a page about something else has its own first one. */
		level?: 1 | 2;
		/** The senses alone, a few of them. */
		brief?: boolean;
		/** What can be done with the word. */
		acts: Snippet;
		/** After the meanings. */
		more?: Snippet;
		/** Beside it all, where the window is wide enough; else after it. */
		aside?: Snippet;
	};

	let {
		word,
		definitions,
		places = {},
		over,
		level = 1,
		brief = false,
		acts,
		more,
		aside
	}: Props = $props();

	const vertical = isVertical();
	const headword = $derived(word.cyrillic[0]);
	const others = $derived(word.cyrillic.slice(1));
	const line = $derived(facts(word, places));
	const confirmed = $derived(badge(word));
	const size = $derived(
		headword.length <= 13 ? 'short' : headword.length <= 26 ? 'long' : 'phrase'
	);
</script>

<!-- eslint-disable svelte/no-useless-mustaches -- Svelte trims the spaces at an element's ends -->
<article class={['entry', vertical ? 'v' : 'h', aside && 'beside']} aria-labelledby="headword">
	<div class={['word', word.status === 'rejected' && 'wrong']}>
		<Spelling text={word.bichig} columns={4} />
	</div>

	<header class="top">
		{#if over}<p class="over"><Text of={over} /></p>{/if}
		<svelte:element this={`h${level}`} id="headword" class={['headword', size]} lang="mn-Cyrl">
			{headword}
		</svelte:element>
		{#if others.length > 0}
			<p class="others" lang="mn-Cyrl">{others.join('; ')}</p>
		{/if}
		{#if line.length > 0}
			<p class="line">
				{#each line as fact, i (i)}{#if i > 0}<span aria-hidden="true">
							{' · '}
						</span>{/if}<span lang={fact.lang}>{fact.text}</span>{#if fact.places}{' ('}<span
							lang="mn-Cyrl"
						>
							{#each fact.places as { text, id }, j (j)}{#if j > 0}{', '}{/if}{#if id}<a
										href={localize(`/w/${id}`)}
									>
										{text}
									</a>{:else}{text}{/if}{/each}
						</span>{')'}{/if}{/each}
			</p>
		{/if}
		{#if confirmed}<p class="badge"><Icon name="done" size={18} />{confirmed}</p>{/if}
	</header>

	{#if definitions.length > 0}
		<div class="means"><Meanings {definitions} {brief} open={brief ? 3 : undefined} /></div>
	{/if}
	<div class="acts">{@render acts()}</div>
	{#if more}<div class="more">{@render more()}</div>{/if}
	{#if aside}<aside aria-label={spoken(m.part_all)}>{@render aside()}</aside>{/if}
</article>

<style>
	.entry {
		--between: clamp(1.5rem, 4vw, 3.5rem);
		display: grid;
		flex: 1;
		grid-template-areas:
			'word .'
			'word top'
			'word means'
			'word acts'
			'word more'
			'word .';
		grid-template-columns: minmax(16rem, 29.4rem) minmax(0, 1fr);
		grid-template-rows: 1fr auto auto auto auto 1fr;
		align-content: center;
		column-gap: var(--between);
		padding: 2rem var(--gutter) 2.5rem;
	}

	h1,
	h2,
	p {
		margin: 0;
	}

	/* Beside a long entry the word stays in sight. The face hangs its spine left of a column's
	   middle; the spine is what stands in the middle here. */
	.word {
		--max: 10rem;
		--room: clamp(16rem, calc(100dvh - var(--head) - var(--shelf) - 4.5rem), 32.5rem);
		--across: 25rem;
		position: sticky;
		top: 1.5rem;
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

	.wrong {
		color: var(--color-danger);
	}

	.top {
		grid-area: top;
	}

	.over {
		margin-bottom: 0.75rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.headword {
		font-size: 3.75rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	.headword.long {
		font-size: 2.75rem;
	}

	.headword.phrase {
		font-size: 2rem;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}

	.others {
		margin-top: 0.375rem;
		font-size: 1.375rem;
		line-height: 1.35;
	}

	.line {
		margin-top: 0.375rem;
		color: var(--color-dim);
		font-size: 1.1875rem;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	.badge {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin-top: 0.5rem;
		color: var(--color-acc);
		font-size: 1rem;
		font-weight: 600;
	}

	.line a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	.line a:hover {
		color: var(--color-acc);
	}

	.means {
		grid-area: means;
		padding-top: 2rem;
	}

	.more {
		grid-area: more;
		display: grid;
		gap: 1.75rem;
		padding-top: 1.75rem;
	}

	.acts {
		grid-area: acts;
		display: flex;
		padding-top: 1.75rem;
		flex-wrap: wrap;
		gap: 0.75rem 1.75rem;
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

	.beside {
		grid-template-areas:
			'word . aside'
			'word top aside'
			'word means aside'
			'word acts aside'
			'word more aside'
			'word . aside';
		grid-template-columns: minmax(16rem, 29.4rem) minmax(0, 1fr) auto;
	}

	aside {
		grid-area: aside;
		align-self: center;
	}

	/* The page's own words stand at the right of the block about the word. */
	.v {
		grid-template-areas:
			'word top acts .'
			'word means acts .'
			'word more acts .';
		grid-template-columns: minmax(16rem, 29.4rem) minmax(0, 32rem) auto minmax(0, 1fr);
		grid-template-rows: auto auto 1fr;
	}

	.v.beside {
		--between: clamp(1.5rem, 2.8vw, 2.75rem);
		grid-template-areas:
			'word top acts aside'
			'word means acts aside'
			'word more acts aside';
		grid-template-columns: minmax(14rem, 25rem) minmax(0, 1fr) auto auto;
	}

	.v .top {
		position: relative;
		padding-top: 2.25rem;
	}

	/* A column of its own at the left, so the headword stands where every headword does. */
	.v .over {
		position: absolute;
		top: 2.5rem;
		right: calc(100% + 0.5rem);
		margin: 0;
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

	/* With little to say of the word, what can be done with it stands close by. */
	@media (width >= 75rem) {
		.v:not(.beside, :has(:global(.means, .more > .part))) {
			grid-template-columns: minmax(16rem, 29.4rem) minmax(0, 21rem) auto minmax(0, 1fr);
		}
	}

	@media (width < 75rem) {
		.word {
			--max: 8rem;
			--across: 15rem;
		}

		.entry {
			grid-template-columns: minmax(12rem, 18rem) minmax(0, 1fr);
		}

		.beside {
			grid-template-areas:
				'word .'
				'word top'
				'word means'
				'word acts'
				'word more'
				'word .'
				'aside aside';
			grid-template-rows: 1fr auto auto auto auto 1fr auto;
		}

		.v,
		.v.beside {
			grid-template-areas:
				'word top acts'
				'word means acts'
				'word more acts'
				'aside aside aside';
			grid-template-columns: minmax(12rem, 18rem) minmax(0, 1fr) auto;
			grid-template-rows: auto auto 1fr auto;
		}

		aside,
		.v aside {
			justify-self: start;
			padding-top: 2.5rem;
		}
	}

	/* A phone: the word and its Cyrillic side by side, the rest under both. */
	@media (width < 48rem) {
		.entry,
		.beside {
			grid-template-areas: 'word top' 'means means' 'acts acts' 'more more' 'aside aside';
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
			position: static;
			align-self: center;
			min-width: 7rem;
			min-height: 0;
		}

		.top,
		.v .top {
			align-self: center;
			padding-top: 0;
		}

		.over,
		.v .over {
			position: static;
			margin-bottom: 0.375rem;
		}

		.headword,
		.v .headword {
			font-size: 2.125rem;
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
			font-size: 1.125rem;
		}

		.line {
			font-size: 1rem;
		}

		.means,
		.acts,
		.more {
			padding-top: 1.5rem;
		}

		aside {
			justify-self: stretch;
		}

		/* In bichig what can be done with the word stands beside it, under its Cyrillic. */
		.v,
		.v.beside {
			grid-template-areas: 'word top' 'word acts' 'means means' 'more more' 'aside aside';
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
