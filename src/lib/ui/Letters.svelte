<script lang="ts">
	// A spelling letter by letter, for those who look: each letter as itself,
	// its Latin letter and its code. The marks that show nothing alone (the
	// vowel separator, a variant selector) are named in plain words. Across the
	// letters are small tiles in a row; on the bichig site each stands as a
	// column, the letter on top.
	import { codePoints } from '#lib/bichig/codepoints.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import { say, type Label } from './words.ts';

	type Props = { spelling: string; labelledby?: string };

	let { spelling, labelledby }: Props = $props();

	const vertical = isVertical();
	const points = $derived(codePoints(spelling));

	const FVS: Record<number, number> = { 0x180b: 1, 0x180c: 2, 0x180d: 3, 0x180f: 4 };
	function plain(cp: number): Label | null {
		if (cp === 0x180e) return m.word_cpMvs;
		if (FVS[cp]) return say(m.word_cpFvs, { n: String(FVS[cp]) });
		if (cp === 0x202f) return m.word_cpNnbsp;
		return null;
	}
</script>

<ol class={['letters', vertical ? 'v' : 'h']} aria-labelledby={labelledby}>
	{#each points as point (point.index)}
		{@const named = plain(point.cp)}
		<li class={[!point.glyph && 'mark']}>
			{#if point.glyph}
				<span class="glyph" lang="mn-Mong" aria-hidden="true">{point.glyph}</span>
				{#if point.name}<span class="name" lang="mn-Latn">{point.name}</span>{/if}
			{:else}
				<span class="blank" aria-hidden="true"></span>
				<span class="name">
					{#if named}<Text of={named} />{:else}<span lang="en">{point.name}</span>{/if}
				</span>
			{/if}
			<code class="code figure">{point.hex}</code>
		</li>
	{/each}
</ol>

<style>
	.letters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		min-width: 3.5rem;
		padding: 0.5rem 0.5rem 0.4375rem;
		border-radius: 0.75rem;
		background: var(--color-wash);
	}

	.glyph {
		font-family: var(--font-mongol);
		font-size: 1.625rem;
		line-height: 1.25;
		writing-mode: vertical-lr;
		text-orientation: mixed;
	}

	/* Where a mark stands, a dashed box the height of a letter. */
	.blank {
		width: 1rem;
		height: 2rem;
		border: 1px dashed var(--color-edge);
		border-radius: 0.25rem;
	}

	.name {
		color: var(--color-ink);
		font-size: 0.875rem;
		line-height: 1.2;
		text-align: center;
	}

	.mark .name {
		max-width: 6rem;
		color: var(--color-acc);
		font-size: 0.8125rem;
	}

	.code {
		color: var(--color-dim);
		font-family: var(--font-mono);
		font-size: 0.75rem;
	}

	/* On the bichig site: each letter a tile, its name and code lying down the
	   tile under it, and the tiles run down the column as a word's letters do. */
	.v {
		align-content: flex-start;
		align-items: stretch;
		max-height: var(--room);
		writing-mode: vertical-lr;
	}

	.v li {
		flex-direction: row;
		justify-content: flex-start;
		gap: 0.5rem;
		min-width: 3.25rem;
		min-height: 8.25rem;
		padding: 0.875rem 0.5rem;
		font-size: 1rem;
	}

	.v .glyph {
		font-size: 2.25rem;
	}

	.v .name {
		font-size: 1.125rem;
		white-space: nowrap;
	}

	.v .code {
		font-size: 0.875rem;
		white-space: nowrap;
	}

	.v .mark .name {
		max-width: none;
		font-size: 1rem;
	}

	.v .mark .name :global(.mongol) {
		--leading: 1.3;
	}

	@media (height < 34rem) {
		.v li {
			min-height: 0;
			padding-block: 0.625rem;
		}

		.v .glyph {
			font-size: 1.75rem;
		}
	}
</style>
