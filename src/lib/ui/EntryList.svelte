<script lang="ts">
	// A list of entries (`EntryItem`s, each an `<li>`) on a panel, as titem lists
	// its names: a quiet line on top (how many, what was asked), then rows
	// parted by hairlines, two or three side by side on a wide screen. On the
	// bichig site the line on top is a column at the left, and the tiles run
	// down a column, then on into the next, every column the canvas's height.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import { spoken, type Label } from './words.ts';

	type Props = {
		/** What the list is, read out. */
		label: Label;
		/** The line on top. */
		head?: Snippet;
		/** `accent` for a list set apart: "did you mean". */
		tone?: 'plain' | 'accent';
		class?: string;
		children: Snippet;
	};

	let { label, head, tone = 'plain', class: className, children }: Props = $props();

	const vertical = isVertical();

	// On the bichig site, once the column's height is known, the tiles share it
	// out evenly: as many of the usual height as fit, each a little taller, so
	// every column ends level and the hairlines run straight across. Before the
	// script runs they grow to fill each column instead (`flex-grow`).
	function fit(list: HTMLUListElement) {
		if (!vertical) return;
		const cell = () => {
			const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
			const value = getComputedStyle(list).getPropertyValue('--cell-base').trim();
			return (parseFloat(value) || 11) * (value.endsWith('px') ? 1 : rem);
		};
		const observer = new ResizeObserver(() => {
			const height = list.clientHeight;
			if (height <= 0) return;
			const count = Math.max(1, Math.round(height / cell()));
			list.style.setProperty('--cell', `${Math.floor(height / count)}px`);
			list.dataset.fit = '';
		});
		observer.observe(list);
		return () => observer.disconnect();
	}
</script>

<div class={['entry-list', vertical ? 'v' : 'h', tone, className]}>
	{#if head}<div class="head">{@render head()}</div>{/if}
	<ul aria-label={spoken(label)} {@attach fit}>
		{@render children()}
	</ul>
</div>

<style>
	.entry-list {
		border-radius: 1.25rem;
		box-shadow: inset 0 0 0 1px var(--color-hairline);
	}

	.accent {
		background: color-mix(in srgb, var(--color-acc) 6%, var(--color-paper));
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-acc) 22%, transparent);
	}

	.head {
		display: flex;
		align-items: baseline;
		gap: 0.5rem 1rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ul > :global(li) {
		border-bottom: 1px solid var(--color-hairline);
	}

	/* Across: rows that fill the panel's width, side by side when it is wide. */
	.h {
		padding: 0.75rem 0.75rem 0.5rem;
	}

	.h .head {
		flex-wrap: wrap;
		justify-content: space-between;
		padding: 0.25rem 0.75rem 0.625rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
		column-gap: 1rem;
	}

	/* The last row says the list ends; no hairline under it. */
	.h ul > :global(li:last-child) {
		border-bottom-color: transparent;
	}

	/* In columns: the line on top at the left, then the tiles, each column as
	   tall as the canvas. Every tile has the same height to start with and the
	   column shares out what is left (the last, shorter column only up to a
	   point), so the columns line up. */
	.v {
		--cell-base: 11rem;
		--cell: var(--cell-base);
		display: flex;
		flex: none;
		gap: 0.75rem;
		height: 100%;
		max-height: 100%;
		padding: 0.75rem 0.5rem;
	}

	.v .head {
		flex-direction: column;
		align-items: flex-start;
		padding: 0.25rem 0.5rem 0.25rem 0.375rem;
		border-right: 1px solid var(--color-hairline);
		writing-mode: vertical-lr;
	}

	.v .head :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}

	.v ul {
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		gap: 0 1rem;
		height: 100%;
		writing-mode: vertical-lr;
	}

	.v ul > :global(li) {
		flex: 1 0 var(--cell);
		max-height: calc(var(--cell) * 1.45);
	}

	.v ul:global([data-fit]) > :global(li) {
		flex: 0 0 var(--cell);
		max-height: none;
	}

	@media (height < 34rem) {
		.v {
			--cell-base: 9.5rem;
		}
	}
</style>
