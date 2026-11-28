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

	/* On the bichig site: each letter a column, the letter on top, its name
	   and code lying beside it down the column. */
	.v {
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	.v li {
		min-width: 0;
		padding: 0.5rem 0.375rem;
	}

	.v .name,
	.v .code {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .mark .name {
		max-width: none;
		font-size: 0.9375rem;
	}

	.v .mark .name :global(.mongol) {
		--leading: 1.3;
	}
</style>
