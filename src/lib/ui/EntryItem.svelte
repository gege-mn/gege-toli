<script lang="ts">
	// One entry in a list (a search, a "which one?", the words ruled last): its
	// bichig, its Cyrillic, and its review status when that says something (a
	// word nobody has reviewed yet carries no mark; most do not). Across it is a
	// row, as titem's names are: the script in a slot of its own, the words
	// beside it, the romanization quiet under them. On the bichig site it is a
	// tile in a column of tiles (`EntryList`): the script standing, its Cyrillic
	// lying beside it as a caption. The script is sized from its length to fit
	// the row or the tile, so a list keeps one rhythm. The whole item leads to
	// the entry.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import { statusLabel } from './format.ts';
	import Icon from './Icon.svelte';
	import { letterLength } from './length.ts';
	import type { EntrySummary } from './entry.ts';
	import StatusBadge from './StatusBadge.svelte';
	import Text from './Text.svelte';
	import { spoken } from './words.ts';

	type Props = {
		entry: EntrySummary;
		/** Where it leads; the entry's page by default. */
		href?: string;
		/** A line about it under the words: the misspelling a search matched. */
		note?: Snippet;
		/** What stands at its end, where the status would: the day it was ruled. */
		aside?: Snippet;
		/** Show its review status; a list of ruled words needs no mark on each. */
		status?: boolean;
		as?: 'div' | 'li';
		class?: string;
	};

	let { entry, href, note, aside, status = true, as = 'li', class: className }: Props = $props();

	const vertical = isVertical();
	const to = $derived(href ?? localize(`/w/${entry.id}`));
	const length = $derived(letterLength(entry.bichig));
	const marked = $derived(status && entry.status !== 'unreviewed');
</script>

<svelte:element
	this={as}
	class={['entry', entry.status, vertical ? 'tile' : 'row', length > 6.5 && 'long', className]}
	style:--length={length}
>
	<a class="main" href={to}>
		<span class="script" aria-hidden="true">
			<Bichig text={entry.bichig} size="var(--glyph)" />
		</span>
		<span class="words">
			<span class="cyrillic" lang="mn-Cyrl">{entry.cyrillic.join(', ')}</span>
			{#if vertical}
				<span class="vh" lang="mn-Latn">{entry.roman}</span>
			{:else}
				<span class="roman" lang="mn-Latn">{entry.roman}</span>
			{/if}
		</span>
	</a>
	{#if marked && vertical}
		<span class="mark">
			<Icon name={entry.status} size={16} />
			<span class="vh">{spoken(statusLabel(entry.status))}</span>
		</span>
	{:else if marked}
		<StatusBadge status={entry.status} />
	{/if}
	{#if aside}<span class="aside">{@render aside()}</span>{/if}
	{#if note}<div class="note">{@render note()}</div>{/if}
	{#if entry.replacedBy !== undefined}
		<a class="replaced" href={localize(`/w/${entry.replacedBy}`)}>
			<Icon name={vertical ? 'arrow-down' : 'arrow-right'} size={16} />
			<Text of={m.search_replacedBy} />
		</a>
	{/if}
</svelte:element>

<style>
	.entry {
		position: relative;
		min-width: 0;
		transition: background-color 0.15s;
	}

	.entry:hover {
		background: var(--color-wash);
	}

	.entry:has(.main:focus-visible) {
		outline: 2px solid var(--color-acc);
		outline-offset: -2px;
	}

	.main {
		display: flex;
		min-width: 0;
		color: inherit;
		text-decoration: none;
		outline: none;
	}

	/* The item is the link: what is not another link inside it leads to the entry. */
	.main::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.script {
		display: flex;
		flex: none;
		color: var(--color-ink);
	}

	.script :global(.bichig) {
		line-height: 1.15;
	}

	.words {
		display: flex;
		min-width: 0;
	}

	.cyrillic {
		font-weight: 600;
	}

	.roman {
		color: var(--color-dim);
		font-size: 0.8125rem;
		letter-spacing: 0.01em;
	}

	.mark {
		display: inline-flex;
		align-items: center;
		gap: 0.3125rem;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 500;
	}

	.ruled .mark {
		color: var(--color-ok);
	}

	.proposed .mark {
		color: var(--color-info);
	}

	.rejected .mark {
		color: var(--color-danger);
	}

	.note,
	.aside {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.aside {
		white-space: nowrap;
	}

	.replaced {
		position: relative;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-acc);
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
	}

	.replaced:hover {
		text-decoration: underline;
	}

	/* Rejected: still there to be found, not to be used. Dimmed with a solid
	   colour, not opacity, so joined script paints no seams. */
	.rejected .script,
	.rejected .cyrillic {
		color: var(--color-dim);
	}

	.rejected .cyrillic {
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}

	/* ---------- a row, across ---------- */

	.row {
		--glyph: clamp(1.125rem, calc(3.375rem / var(--length)), 1.75rem);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.25rem 0.75rem;
		min-height: 4.25rem;
		padding: 0.5rem 0.75rem;
	}

	.row .main {
		align-items: center;
		gap: 0.875rem;
	}

	.row .script {
		justify-content: center;
		width: 2.5rem;
	}

	.row .words {
		flex-direction: column;
		gap: 0.0625rem;
	}

	.row .cyrillic {
		overflow-wrap: anywhere;
		font-size: 1.0625rem;
		line-height: 1.3;
	}

	.row .roman {
		overflow-wrap: anywhere;
	}

	.row .note,
	.row .replaced {
		grid-column: 1 / -1;
		padding-left: 3.375rem;
	}

	.row .replaced {
		justify-self: start;
		min-height: 2.75rem;
	}

	/* ---------- a tile, in columns ---------- */

	/* Written in columns itself, so its parts stand side by side from the left:
	   the script, then its caption, then a mark at the foot. */
	.tile {
		--glyph: clamp(1.125rem, calc((var(--cell, 11rem) - 2rem) / var(--length)), 2rem);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		padding: 0.875rem 0.625rem;
		writing-mode: vertical-lr;
	}

	/* A long word takes two places of the column, so it stays large enough to read. */
	.tile.long {
		--glyph: clamp(
			1.125rem,
			calc((var(--long, 2) * var(--cell, 11rem) - 2rem) / var(--length)),
			1.5rem
		);
		grid-row: span var(--long, 2);
	}

	.tile .main {
		flex-direction: column;
		align-items: flex-start;
		gap: 0.375rem;
		max-height: 100%;
	}

	.tile .script :global(.bichig) {
		line-height: 1;
	}

	.tile .script {
		max-height: 100%;
	}

	.tile .words {
		max-height: 100%;
	}

	.tile .cyrillic {
		overflow: hidden;
		max-height: 100%;
		font-size: 0.9375rem;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* A finger's width to the touch, though its line is thin. */
	.tile .replaced::after {
		content: '';
		position: absolute;
		inset-block: -0.875rem;
		inset-inline: 0;
	}

	/* At the foot, under the caption, taking no column of its own. */
	.tile .mark {
		position: absolute;
		right: 0.75rem;
		bottom: 0.75rem;
	}

	/* A word struck through with the right one beside it needs no mark more, and
	   the line to the right one takes the foot; it is still read out. */
	.tile:has(.replaced) .mark {
		clip-path: inset(50%);
	}

	.tile .note {
		max-height: 100%;
		font-size: 0.875rem;
	}

	.tile .note :global(.mongol),
	.tile .replaced :global(.mongol) {
		--leading: 1.3;
		max-height: 100%;
	}
</style>
