<script lang="ts">
	// A number or a day (from sayNumber, sayNumeral, sayNumbered or sayDate),
	// standing upright as it is written, in its own box across. On the bichig
	// site its Mongolian digits are hidden from screen readers, which few voice,
	// and the Cyrillic site's form is read beside them. Unlike Text, it never
	// lies in a column: a number on its side is hard to read.
	import type { ClassValue } from 'svelte/elements';
	import type { Words } from './words.ts';

	type Props = {
		of: Words;
		class?: ClassValue;
	};

	let { of, class: className }: Props = $props();
</script>

{#if typeof of === 'string'}<span class={['figure', className]}>{of}</span>{:else}<span
		class={['figure', 'upright-number', className]}
		aria-hidden="true"
	>
		{of.text}
	</span><span class="vh" lang="mn-Cyrl">{of.twin}</span>{/if}

<style>
	.figure {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
