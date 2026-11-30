<script lang="ts">
	// A list of entries (`EntryItem`s, each an `<li>`) on a panel, as titem lists
	// its names: a quiet line on top (how many, what was asked), then rows
	// parted by hairlines, two or three side by side on a wide screen. On the
	// bichig site the line on top is a column at the left, and the tiles run
	// down a column as tall as the page has room for, then on into the next;
	// the panel is as wide as its columns, and a short list only as tall as
	// its tiles.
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
		/** On the bichig site, the most tiles down a column, however tall the page. */
		down?: number;
		class?: string;
		children: Snippet;
	};

	let { label, head, tone = 'plain', down, class: className, children }: Props = $props();

	const vertical = isVertical();

	// On the bichig site the tiles fill a column as tall as the page has room
	// for, then run on into the next, and the list is as wide as its columns,
	// as a grid that sizes its own tracks is. Before the script runs, the room
	// is the page's estimate (`--room`); once it runs, it is the room the panel
	// actually has, and the tiles share it out evenly: as many of the usual
	// height as fit, each a little taller, so every column ends level and the
	// hairlines run straight across. A list shorter than one column is only as
	// tall as its tiles.
	function fit(list: HTMLUListElement) {
		if (!vertical) return;
		const panel = list.parentElement!;
		const px = (value: string) => parseFloat(value) || 0;
		const share = () => {
			panel.style.removeProperty('--fit-room');
			const style = getComputedStyle(list);
			let room = px(style.maxHeight);
			const holder = panel.parentElement;
			if (holder) {
				const own = getComputedStyle(panel);
				const around = getComputedStyle(holder);
				const inner =
					holder.clientHeight -
					px(around.paddingTop) -
					px(around.paddingBottom) -
					px(own.paddingTop) -
					px(own.paddingBottom);
				if (inner > 0) room = room > 0 ? Math.min(room, inner) : inner;
			}
			if (!(room > 0)) return;
			const value = style.getPropertyValue('--cell-base').trim();
			const rem = px(getComputedStyle(document.documentElement).fontSize) || 16;
			const base = (px(value) || 11) * (value.endsWith('px') ? 1 : rem);
			const count = Math.min(down ?? Infinity, Math.max(1, Math.round(room / base)));
			panel.style.setProperty('--fit-room', `${Math.floor(room)}px`);
			panel.style.setProperty('--cell', `${Math.floor(room / count)}px`);
			// Where a column holds one tile, a long word's fills it as any other does.
			panel.style.setProperty('--long', String(Math.min(2, count)));
			list.dataset.fit = '';
		};
		// Chrome may keep the width the columns had before the tiles changed
		// height, and settles the tiles a frame later, so the list is told how far
		// they reach each time one of them changes size.
		const reach = () => {
			list.style.minWidth = '';
			const { left } = list.getBoundingClientRect();
			const ends = [...list.children].map((tile) => tile.getBoundingClientRect().right - left);
			list.style.minWidth = `${Math.ceil(Math.max(0, ...ends))}px`;
		};
		const sizes = new ResizeObserver(reach);
		const watch = () => {
			sizes.disconnect();
			for (const tile of list.children) sizes.observe(tile);
		};
		const tiles = new MutationObserver(() => {
			share();
			watch();
		});
		share();
		watch();
		tiles.observe(list, { childList: true });
		// The room changes with the window, and once as the faces come in above.
		const room = new ResizeObserver(share);
		room.observe(panel.parentElement!);
		return () => {
			room.disconnect();
			tiles.disconnect();
			sizes.disconnect();
		};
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

	/* The last row says the list ends: no hairline under it, in any column. */
	.h ul {
		clip-path: inset(0 0 1px 0);
	}

	/* In columns: the line on top at the left, then the tiles, a column of them
	   as tall as the page has room for, then the next column beside it. The
	   list is a grid that sizes its own columns, so it is exactly as wide as
	   they are, and a column holds only as many rows as there are tiles. */
	.v {
		--cell-base: 11rem;
		--cell: var(--cell-base);
		display: flex;
		flex: none;
		align-self: flex-start;
		gap: 0.75rem;
		padding: 0.75rem 0.5rem;
	}

	.v .head {
		flex-direction: column;
		align-items: flex-start;
		max-height: var(--fit-room, calc(var(--room) - 1.5rem));
		padding: 0.25rem 0.5rem 0.25rem 0.375rem;
		border-right: 1px solid var(--color-hairline);
		writing-mode: vertical-lr;
	}

	.v .head :global(.mongol) {
		--leading: 1.4;
		max-height: calc(var(--fit-room, calc(var(--room) - 1.5rem)) - 0.5rem);
	}

	.v ul {
		display: grid;
		/* Each as wide as the widest, where one's Cyrillic takes two lines. */
		grid-auto-columns: minmax(max-content, 1fr);
		grid-auto-flow: column;
		grid-template-rows: repeat(auto-fit, var(--cell));
		column-gap: 1rem;
		max-height: var(--fit-room, calc(var(--room) - 1.5rem));
	}

	.v ul > :global(li) {
		min-height: 0;
	}

	/* The panel's own edge ends a column: no hairline doubles it. */
	.v ul {
		clip-path: inset(-0.5rem -0.5rem 1px);
	}

	@media (height < 34rem) {
		.v {
			--cell-base: 9.5rem;
		}
	}
</style>
