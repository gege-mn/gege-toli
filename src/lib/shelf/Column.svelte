<script lang="ts">
	// A word as it stands on a shelf: its column, hung from the shelf's upper edge, and what it is
	// in Cyrillic under it. What holds it (a link, an option of the search) gives it its place.
	import { langOf } from '#lib/ui/html.ts';
	import { hyphenated } from '#lib/ui/hyphen.ts';
	import Spelling from './Spelling.svelte';

	type Props = {
		bichig: string;
		caption: string;
		/** What tells it from another written alike: a meaning, what a name names. */
		under?: string;
		/** The one the page is about, or the one Enter opens. */
		marked?: boolean;
		/** A spelling found wrong. */
		wrong?: boolean;
		/** How many columns a phrase may stand in. */
		columns?: number;
	};

	let { bichig, caption, under, marked = false, wrong = false, columns = 1 }: Props = $props();
</script>

<span class={['column', marked && 'marked']}>
	<span class={['hung', wrong && 'wrong']} aria-hidden="true">
		<Spelling text={bichig} {columns} />
	</span>
	<span class="caption" lang="mn-Cyrl">{hyphenated(caption)}</span>
	{#if under}<span class="under" lang={langOf(under)}>{hyphenated(under)}</span>{/if}
</span>

<style>
	.column {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		height: 100%;
		padding-top: 1.375rem;
		color: color-mix(in srgb, var(--color-ink) 78%, var(--color-paper));
		transition: color 0.15s;
	}

	/* A bar on the shelf's edge over the word. */
	.column::before {
		content: '';
		position: absolute;
		top: -1px;
		left: 50%;
		width: min(3rem, 74%);
		height: 3px;
		background: var(--color-acc);
		translate: -50% 0;
		scale: 0 1;
		transition: scale 0.2s var(--ease-reveal);
	}

	.marked {
		color: var(--color-ink);
	}

	.marked::before {
		scale: 1;
	}

	/* The spine, not the middle of the line, stands over the caption's middle. */
	.hung {
		--max: var(--script, 1.6875rem);
		--room: var(--hung, 9.75rem);
		/* Room for the half a spine it is moved by, on either side. */
		--across: calc(var(--column) - 0.375rem);
		display: flex;
		flex: none;
		justify-content: center;
		/* A word drawn a little longer than its letters said pushes its caption down. */
		min-height: var(--hung, 9.75rem);
		translate: calc(-1 * var(--vui-spine) * 0.5) 0;
	}

	.wrong {
		color: var(--color-danger);
	}

	.caption {
		display: -webkit-box;
		max-width: calc(100% - 0.375rem);
		overflow: hidden;
		color: var(--color-dim);
		font-size: 0.8125rem;
		line-height: 1.25;
		text-align: center;
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.marked .caption {
		color: var(--color-acc);
		font-weight: 600;
	}

	.under {
		display: -webkit-box;
		max-width: calc(100% - 0.5rem);
		overflow: hidden;
		color: var(--color-dim);
		font-size: 0.75rem;
		line-height: 1.35;
		text-align: center;
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
</style>
