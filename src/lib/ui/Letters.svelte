<script lang="ts">
	// A spelling letter by letter, for those who look: each letter as itself, its Latin letter and
	// its code. The marks that show nothing alone (the vowel separator, a variant selector) are
	// named in plain words. On the bichig site the Latin and the codes lie on their side.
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
		<li>
			<span class={['glyph mongol', !point.glyph && 'blank']} lang="mn-Mong" aria-hidden="true">
				{point.glyph ?? ''}
			</span>
			<span class="name">
				{#if named}<Text of={named} />{:else}<span class="figure" lang="mn-Latn">
						{point.name}
					</span>{/if}
			</span>
			<code class="figure">{point.hex}</code>
		</li>
	{/each}
</ol>

<style>
	.letters {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem 1.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.125rem;
		min-width: 2.75rem;
	}

	.glyph {
		--leading: 1.2;
		height: 2.75rem;
		font-size: 1.75rem;
	}

	/* Where a mark stands, a dashed line the height of a letter. */
	.blank {
		height: 2rem;
		margin-bottom: 0.75rem;
		border-left: 1px dashed var(--color-edge);
	}

	.name {
		max-width: 6rem;
		font-size: 0.9375rem;
		line-height: 1.25;
		text-align: center;
	}

	code {
		color: var(--color-dim);
		font-family: var(--font-mono);
		font-size: 0.75rem;
	}

	.v li {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.375rem;
	}

	.v .name {
		max-width: none;
	}

	.v .name :global(.mongol) {
		--leading: 1.25;
		max-height: 8rem;
	}
</style>
