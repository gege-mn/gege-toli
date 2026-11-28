<script lang="ts">
	// The Cyrillic beside the bichig, where a first visitor decides what to do
	// (a page's heading, a form's lead): most readers of the bichig site read
	// Cyrillic faster. Small and dim, laid in a column of its own; hidden from
	// screen readers, which have the twin already. Only on the bichig site.
	import { isVertical, SPOKEN, type Locale } from '#lib/shell/locale.ts';

	type Props = {
		of: (inputs?: Record<string, never>, options?: { locale?: Locale }) => string;
		class?: string;
	};

	let { of, class: className }: Props = $props();

	const vertical = isVertical();
</script>

{#if vertical}<p class={['gloss', className]} lang="mn-Cyrl" aria-hidden="true">
		{of({}, { locale: SPOKEN })}
	</p>{/if}

<style>
	/* A long gloss goes on in a second column rather than off the foot of
	   the page, held to the window as the bichig beside it is. */
	.gloss {
		flex: none;
		max-height: calc(var(--room) - 2rem);
		margin: 0;
		color: var(--color-dim);
		font-size: 0.75rem;
		font-weight: 500;
		line-height: 1.25;
		writing-mode: vertical-lr;
	}
</style>
