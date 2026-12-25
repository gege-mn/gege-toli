<script lang="ts">
	// Spellings people write by mistake, each with the letters where it parts from the right one in
	// red, and under it its romanization, marked the same way, so what is wrong is seen without
	// comparing two drawings. The right spelling is the entry's own, standing large on the page.
	// Screen readers hear each as "wrong: …" in romanization.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import { differs, widen, type Parts } from './differ.ts';
	import { scriptHtml } from './html.ts';
	import { isRare } from '#lib/shell/faces.ts';
	import { lengthOf } from './length.ts';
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

	const list = $derived(
		wrong.map((w) => ({
			...w,
			rare: isRare(w.bichig),
			length: lengthOf(w.bichig),
			script: marked(widen(differs(w.bichig, right.bichig))),
			latin: differs(w.roman, right.roman)
		}))
	);
</script>

<ul class={[vertical ? 'v' : 'h']} aria-labelledby={labelledby}>
	{#each list as one (one.bichig)}
		<li style:--length={one.length.toFixed(2)}>
			<span class="vh">{spoken(m.word_wrong)}: {one.roman}</span>
			<!-- eslint-disable svelte/no-at-html-tags -- escaped by scriptHtml -->
			<span class={['spelling mongol', one.rare && 'rare']} lang="mn-Mong" aria-hidden="true">
				{@html one.script}
			</span>
			<!-- eslint-enable svelte/no-at-html-tags -->
			<span class="latin figure" lang="mn-Latn" aria-hidden="true">
				{one.latin[0]}{#if one.latin[1]}<mark>{one.latin[1]}</mark>{:else}<span class="gap"
					></span>{/if}{one.latin[2]}
			</span>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem 1.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
	}

	/* A solid dim ink, never a translucent one, which shows the seams of the joins. */
	.spelling {
		--leading: 1.3;
		color: var(--color-dim);
		font-size: min(1.75rem, calc(8rem / var(--length) / var(--stretch)));
		white-space: nowrap;
	}

	.spelling :global(.differs) {
		color: var(--color-danger);
	}

	/* Romanization stands upright: in italic γ reads as y. */
	.latin {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	mark {
		background: none;
		color: var(--color-danger);
		font-weight: 600;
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

	.v li {
		flex-direction: row;
		align-items: flex-start;
	}

	.v .gap {
		width: 1em;
		height: 2px;
		margin: 1px 0;
	}
</style>
