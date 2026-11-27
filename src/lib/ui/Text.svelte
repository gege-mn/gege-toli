<script lang="ts">
	// Interface words in the page's language. In the bichig site they stand in a
	// column, hidden from screen readers, which read the Cyrillic twin beside
	// them; elsewhere they are plain text. Invisible characters (the MVS of a
	// suffix) go into the page as character references, as in Bichig.
	import type { ClassValue } from 'svelte/elements';
	import { isVertical } from '#lib/shell/locale.ts';
	import { langOf, scriptHtml, uprightDigits } from './html.ts';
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
</script>

{#if typeof w !== 'string'}<span
		class={['mongol', 'text', centre && centred(), className]}
		aria-hidden="true"
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
		{@html uprightDigits(scriptHtml(w.text))}
	</span><span class="vh" lang="mn-Cyrl">{w.twin}</span>{:else if vertical}<span
		class={['mongol', 'text', centre && centred(), className]}
		lang={langOf(w)}
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
		{@html uprightDigits(scriptHtml(w))}
	</span>{:else if className}<span class={className}>{w}</span>{:else}{w}{/if}

<style>
	.text {
		display: inline-block;
	}

	.text :global(.up) {
		text-orientation: upright;
		letter-spacing: -0.1em;
	}
</style>
