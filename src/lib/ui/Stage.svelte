<script lang="ts">
	// The site's name selected on titem's dotted canvas, for a page with little
	// on it: in a wide bichig window it takes what the page's columns leave, to
	// the end of the canvas and down to the tray, as the home page's does. There
	// is nothing of it elsewhere, nor for a screen reader.
	import { m } from '#lib/paraglide/messages.js';
	import { baseLocale } from '#lib/paraglide/runtime.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import Selected from './Selected.svelte';
</script>

{#if isVertical()}
	<div class="stage dotted" aria-hidden="true">
		<Selected>
			{#snippet tag()}<span lang="mn-MN">{m.siteName({}, { locale: 'mn-MN' })}</span>{/snippet}
			<Bichig
				text={m.siteName({}, { locale: baseLocale })}
				twin={m.siteName({}, { locale: 'mn-MN' })}
				size="var(--art)"
				class="art"
			/>
		</Selected>
	</div>
{/if}

<style>
	.stage {
		--art: clamp(2.5rem, calc((var(--room) - 6.5rem) / 4), 5.5rem);
		display: grid;
		flex: 1 1 13rem;
		place-items: center;
		align-self: stretch;
		min-width: 13rem;
		max-width: 60rem;
		height: 100%;
		margin-inline-start: auto;
	}

	.stage :global(.art) {
		color: var(--color-ink);
		line-height: 1;
	}

	.stage :global(.frame) {
		padding-inline: calc(var(--art) * 0.42) calc(var(--art) * 0.28);
	}

	.stage :global(.caption) {
		text-align: center;
	}

	@media (width < 64rem), (height < 34rem) {
		.stage {
			display: none;
		}
	}
</style>
