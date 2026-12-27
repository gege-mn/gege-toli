<script lang="ts">
	// Interface words in the page's language. In the bichig site they stand in a
	// column, hidden from screen readers, which read the Cyrillic twin beside
	// them; elsewhere they are plain text. Invisible characters (the MVS of a
	// suffix) go into the page as character references, as in Bichig.
	import type { ClassValue } from 'svelte/elements';
	import { isVertical } from '#lib/shell/locale.ts';
	import { langOf, scriptHtml } from './html.ts';
	import { longestWord } from './length.ts';
	import { centred } from './spine.ts';
	import { words, type Label } from './words.ts';

	type Props = {
		of: Label;
		/** Alone in the middle of a box (a button, a tab, a badge): stand on the face's spine. */
		centre?: boolean;
		class?: ClassValue;
	};

	let { of, centre = false, class: className }: Props = $props();

	const vertical = isVertical();
	const w = $derived(words(of));
	// A column goes on in the next one, but a word is never broken: one longer than the room its
	// column is given takes what it needs, and nothing under it is written over.
	const word = $derived.by(() => {
		if (!vertical) return undefined;
		const longest = longestWord(typeof w === 'string' ? w : w.text);
		return longest > 3 ? longest.toFixed(1) : undefined;
	});
</script>

{#if typeof w !== 'string'}<span
		class={['mongol', 'text', centre && centred(), className]}
		style:--word={word}
		aria-hidden="true"
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
		{@html scriptHtml(w.text)}
	</span><span class="vh" lang="mn-Cyrl">{w.twin}</span>{:else if vertical}<span
		class={['mongol', 'text', centre && centred(), className]}
		style:--word={word}
		lang={langOf(w)}
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
		{@html scriptHtml(w)}
	</span>{:else if className}<span class={className}>{w}</span>{:else}{w}{/if}

<style>
	.text {
		display: inline-block;
		max-height: max(var(--down), calc(var(--word, 3) * var(--stretch) * 1.1em));
	}
</style>
