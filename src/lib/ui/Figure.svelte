<script lang="ts">
	// A number or a day (from sayNumber, sayNumeral, sayNumbered or sayDate), in
	// Latin digits in every language. In a column it lies on its side and runs
	// with the words around it, as any Latin run does (`.figure` in layout.css),
	// so it takes the column's width and the columns keep their spacing.
	import type { ClassValue } from 'svelte/elements';
	import type { Words } from './words.ts';

	type Props = {
		of: Words;
		class?: ClassValue;
	};

	let { of, class: className }: Props = $props();
</script>

{#if typeof of === 'string'}<span class={['figure', className]}>{of}</span>{:else}<span
		class={['figure', className]}
		aria-hidden="true"
	>
		{of.text}
	</span><span class="vh" lang="mn-Cyrl">{of.twin}</span>{/if}
