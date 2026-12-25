<script lang="ts">
	// A word standing in its column at the largest size its room allows, known from its letters
	// before any face has loaded. A phrase stands in as many columns as it is given, each word
	// whole. Where it stands is up to what holds it: `--max` is the largest size, `--room` how
	// long a column may run, `--across` how wide they may come to together.
	import type { ClassValue } from 'svelte/elements';
	import { isRare } from '#lib/shell/faces.ts';
	import { columnsOf } from '#lib/ui/length.ts';
	import { scriptHtml } from '#lib/ui/html.ts';

	type Props = {
		text: string;
		/** How many columns a phrase may stand in. */
		columns?: number;
		class?: ClassValue;
	};

	let { text, columns = 1, class: className }: Props = $props();

	const set = $derived(columnsOf(text, columns));
	const drawn = (line: string) => scriptHtml(line.replaceAll('-', '\u1806'));
</script>

<!-- eslint-disable svelte/no-at-html-tags -- escaped by scriptHtml -->
<span
	class={['spelling mongol', isRare(text) && 'rare', className]}
	lang="mn-Mong"
	style:--length={set.length.toFixed(2)}
	style:--lines={set.lines.length}
>
	{#each set.lines as line, i (i)}<span class="line">{@html drawn(line)}</span>{/each}
</span>

<style>
	.spelling {
		--leading: 1.3;
		display: block;
		flex: none;
		font-size: min(
			var(--max),
			/* A word may be drawn a little longer than its letters say. */
			calc(var(--room) / var(--length) / var(--stretch) / 1.05),
			calc(var(--across, 100vw) / var(--lines) / var(--leading))
		);
		white-space: nowrap;
	}

	.line {
		display: block;
	}
</style>
