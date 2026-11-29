<script lang="ts">
	// Spellings people write by mistake, each a small card: a red cross, the
	// wrong spelling with the letters where it parts from the right one in
	// red, and under it its romanization, marked the same way, so what is
	// wrong is seen without comparing two drawings. The right spelling is the
	// entry's own, standing large beside the list. Across, the cards fill rows;
	// on the bichig site each is a column, its romanization lying beside it.
	// Screen readers hear each as "wrong: …" in romanization.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import { differs, widen, type Parts } from './differ.ts';
	import Icon from './Icon.svelte';
	import { scriptHtml } from './html.ts';
	import { letterLength } from './length.ts';
	import { spoken } from './words.ts';

	type Spelling = { bichig: string; roman: string };

	type Props = {
		wrong: readonly Spelling[];
		right: Spelling;
		/** The heading the list is named by. */
		labelledby?: string;
	};

	let { wrong, right, labelledby }: Props = $props();

	const vertical = isVertical();
	const JOIN = '&#x200D;';
	const drawn = (text: string) => scriptHtml(text.replaceAll('-', '᠆'));

	/** About how long a letter of romanization is in a card, in rem. */
	const LATIN = 0.5;

	// The cut part keeps its joins where it is shaped apart from the rest (a
	// joiner on each side of the cut), so the word looks as it does whole.
	function marked([before, part, after]: Parts): string {
		if (part === '') return drawn(before + after);
		return (
			drawn(before) +
			(before ? JOIN : '') +
			'<span class="differs">' +
			(before ? JOIN : '') +
			drawn(part) +
			(after ? JOIN : '') +
			'</span>' +
			(after ? JOIN : '') +
			drawn(after)
		);
	}

	const cards = $derived(
		wrong.map((w) => ({
			...w,
			length: letterLength(w.bichig),
			script: marked(widen(differs(w.bichig, right.bichig))),
			latin: differs(w.roman, right.roman)
		}))
	);
	// Across, as wide as the longest romanization, so that none is broken mid-word.
	const wide = $derived(Math.max(...cards.map((c) => c.roman.length)) * LATIN + 1.5);
	// How tall the tallest card stands in columns, in rem, its words at their largest.
	const tall = $derived(
		Math.max(...cards.map((c) => Math.max(c.length * 1.625, c.roman.length * LATIN))) + 2.75
	);
</script>

<ul
	class={['cards', vertical ? 'v' : 'h']}
	aria-labelledby={labelledby}
	style:--tall="{tall}rem"
	style:--wide="{wide}rem"
	style:--count={cards.length}
>
	{#each cards as card (card.bichig)}
		<li class="card" style:--length={card.length}>
			<span class="mark" aria-hidden="true"><Icon name="close" size={12} /></span>
			<span class="vh">{spoken(m.word_wrong)}: {card.roman}</span>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
			<span class="spelling mongol" lang="mn-Mong" aria-hidden="true">{@html card.script}</span>
			<span class="latin" lang="mn-Latn" aria-hidden="true">
				{card.latin[0]}{#if card.latin[1]}<mark>{card.latin[1]}</mark>{:else}<span class="gap"
					></span>{/if}{card.latin[2]}
			</span>
		</li>
	{/each}
</ul>

<style>
	.cards {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.card {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 0.625rem 0.625rem;
		border: 1px solid var(--color-hairline);
		border-radius: 0.875rem;
		background: var(--color-paper);
	}

	.mark {
		position: absolute;
		top: 0.5rem;
		left: 0.5rem;
		display: grid;
		place-items: center;
		width: 1.125rem;
		height: 1.125rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-danger) 14%, var(--color-paper));
		color: var(--color-danger);
	}

	/* The word in a solid dim ink (never a translucent one, which shows the
	   seams of the joins), the letters that are wrong in red. */
	.spelling {
		--leading: 1.5;
		display: inline-block;
		color: var(--color-dim);
		white-space: nowrap;
	}

	.spelling :global(.differs) {
		color: var(--color-danger);
	}

	/* Romanization stands upright: in italic γ reads as y. */
	.latin {
		color: var(--color-dim);
		font-size: 0.8125rem;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	mark {
		background: none;
		color: var(--color-danger);
		font-weight: 600;
		text-decoration: underline dotted;
		text-underline-offset: 0.2em;
	}

	/* Where a letter is missing, a red bar shows where it belongs. */
	.gap {
		display: inline-block;
		width: 2px;
		height: 1em;
		margin-inline: 1px;
		background: var(--color-danger);
		vertical-align: -0.15em;
	}

	/* ---------- across ---------- */

	.h {
		grid-template-columns: repeat(auto-fill, minmax(min(100%, max(5.75rem, var(--wide))), 1fr));
	}

	.h .card {
		flex-direction: column;
		justify-content: flex-start;
	}

	.h .spelling {
		font-size: clamp(1.25rem, calc(6rem / var(--length)), 1.875rem);
	}

	.h .latin {
		text-align: center;
	}

	/* ---------- in columns ---------- */

	/* The cards stand one under another as far as the column goes, then in the
	   next, left to right; in each, the mark on top, the word and its
	   romanization side by side, the card no taller than the room. A grid, since
	   a wrapping column of flex items does not widen to the columns it makes. */
	.v {
		--height: min(
			var(--cards-room, var(--room)),
			calc(var(--count) * (var(--tall) + 0.5rem) - 0.5rem)
		);
		grid-template-rows: repeat(auto-fill, min(var(--height), var(--tall)));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		align-content: start;
		height: var(--height);
	}

	.v .card {
		flex-direction: row;
		align-items: flex-start;
		padding: 2rem 0.5rem 0.625rem;
	}

	.v .mark {
		left: 50%;
		translate: -50% 0;
	}

	.v .spelling {
		font-size: clamp(1rem, calc((var(--height) - 3rem) / var(--length)), 1.625rem);
	}

	.v .latin {
		writing-mode: vertical-lr;
		white-space: nowrap;
		font-size: 0.875rem;
	}

	.v .gap {
		width: 1em;
		height: 2px;
		margin-inline: 0;
		margin-block: 1px;
		vertical-align: middle;
	}
</style>
