<script lang="ts" module>
	/** How many words are asked for at a time, and how many stand on a shelf at once. */
	const MORE = 40;
	const MOST = 400;
	/** The sets whose names are mostly phrases, which take a wider column. */
	const PHRASES = new Set<WordSet>(['bodies', 'others']);
	/** The widest a column is, in rem. */
	const WIDEST = 15;
	/** What one line of script takes across at its largest, in rem. */
	const LINE = 2.5;
	/** The longest that gliding to a word takes, in ms. */
	const GLIDE = 1000;
</script>

<script lang="ts">
	// The words that stand either side of one, in the order of the script, as they would on the
	// shelf of a printed dictionary: one strip, the only thing on the site that scrolls sideways.
	// It goes on both ways for as long as there are words. Going to a word on it glides to it;
	// it is one stop for the keyboard, whose arrows walk along it.
	import { flushSync, onMount, tick, untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { WordSet } from '#lib/sets.ts';
	import type { Shelf } from '#lib/shelf.ts';
	import { localize } from '#lib/shell/locale.ts';
	import { spoken } from '#lib/ui/words.ts';
	import { captionNeeds } from './caption.ts';
	import Column from './Column.svelte';
	import { strip } from './strip.ts';

	type Props = {
		shelf: Shelf;
		/** The entry the page is about. */
		current?: number;
		/** The one it is open at, where that is another: the right spelling of a rejected one. */
		at?: number;
	};

	let { shelf, current, at = current }: Props = $props();

	let box = $state<HTMLElement>();
	let held = $state.raw(untrack(() => shelf));
	/** The one the keyboard stops at. */
	let stop = $state(untrack(() => at ?? shelf.words[0]?.id));
	let asking = { before: false, after: false };
	/** When it has come to the word it glides to: words that come in sooner would cut that short. */
	let there = 0;

	const wide = $derived(PHRASES.has(held.set));

	const columnOf = (id: number | undefined) =>
		id === undefined ? null : (box?.querySelector<HTMLElement>(`[data-id="${id}"]`) ?? null);

	function bring(id: number | undefined, behavior: ScrollBehavior) {
		const column = columnOf(id);
		if (!box || !column) return;
		const left = column.offsetLeft - (box.clientWidth - column.offsetWidth) / 2;
		if (behavior === 'smooth') there = performance.now() + GLIDE;
		box.scrollTo({ left, behavior });
	}

	// Another word: if it stands here already, the shelf glides to it; else it is another part of
	// the shelf.
	$effect.pre(() => {
		const next = shelf;
		untrack(() => {
			if (next === held) return;
			const here = held.set === next.set && held.words.some((word) => word.id === at);
			if (!here) held = next;
			stop = at ?? next.words[0]?.id;
			void tick().then(() => bring(at, here ? 'smooth' : 'instant'));
		});
	});

	onMount(() => bring(at, 'instant'));

	async function near(side: 'before' | 'after') {
		const from = side === 'before' ? held.words[0] : held.words.at(-1);
		if (!from || !held[side] || asking[side]) return;
		asking[side] = true;
		const { set } = held;
		try {
			const response = await fetch(`/api/shelf?set=${set}&${side}=${from.id}&limit=${MORE}`);
			if (!response.ok) return;
			const more = await response.json<Shelf>();
			while (performance.now() < there)
				await new Promise((done) => setTimeout(done, there - performance.now()));
			// The shelf was changed for another while this was on its way.
			const edge = side === 'before' ? held.words[0] : held.words.at(-1);
			if (held.set !== set || edge?.id !== from.id) return;
			add(side, more);
		} finally {
			asking[side] = false;
		}
	}

	/** Puts words at an end, takes as many from the other past `MOST`, and keeps what is seen in its place. */
	function add(side: 'before' | 'after', more: Shelf) {
		const words =
			side === 'before' ? [...more.words, ...held.words] : [...held.words, ...more.words];
		const extra = Math.max(0, words.length - MOST);
		const kept = side === 'before' ? words.slice(0, MOST) : words.slice(extra);
		const seen = columnOf(side === 'before' ? held.words[0].id : held.words.at(-1)?.id);
		const was = seen?.offsetLeft ?? 0;
		held = {
			...held,
			words: kept,
			before: side === 'before' ? more.before : held.before || extra > 0,
			after: side === 'after' ? more.after : held.after || extra > 0
		};
		// At once, so that what comes in at the other end does not count the same words again.
		flushSync();
		if (box && seen) box.scrollLeft += seen.offsetLeft - was;
	}

	function keydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (by === 0) return;
		event.preventDefault();
		const next = held.words[held.words.findIndex((word) => word.id === stop) + by];
		if (!next) return;
		stop = next.id;
		void tick().then(() => {
			const column = columnOf(next.id);
			column?.focus({ preventScroll: true });
			column?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		});
	}
</script>

<nav class="shelf" aria-label={spoken(m.shelf_label)}>
	<!-- The arrow keys move through its links. -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<ul
		bind:this={box}
		class={['strip', wide && 'wide']}
		onkeydown={keydown}
		data-sveltekit-preload-data="tap"
		{@attach strip((side) => void near(side))}
	>
		{#each held.words as word (word.id)}
			{@const needs = Math.min(WIDEST, captionNeeds(word.cyrillic))}
			<li style:--needs="{needs.toFixed(2)}rem">
				<a
					href={localize(`/w/${word.id}`)}
					class={[word.id === at && 'at']}
					data-id={word.id}
					tabindex={word.id === stop ? 0 : -1}
					aria-current={word.id === current ? 'page' : undefined}
				>
					<Column
						bichig={word.bichig}
						caption={word.cyrillic}
						marked={word.id === current}
						columns={Math.max(wide ? 3 : 2, Math.floor(needs / LINE))}
					/>
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.shelf {
		background: var(--color-paper);
	}

	.strip {
		--least: 4.25rem;
		display: flex;
		height: var(--shelf);
		margin: 0;
		padding: 0 calc(var(--gutter) - 0.75rem);
		overflow: auto hidden;
		overscroll-behavior-x: contain;
		list-style: none;
		scrollbar-width: none;
		user-select: none;
	}

	.strip::-webkit-scrollbar {
		display: none;
	}

	.wide {
		--least: 7.5rem;
	}

	/* Its edge scrolls with it, so the bar over a word stands on it. */
	li {
		--column: max(var(--least), var(--needs));
		flex: none;
		width: var(--column);
		border-top: 1px solid var(--color-hairline);
	}

	a {
		display: block;
		height: 100%;
		color: inherit;
		text-decoration: none;
		-webkit-touch-callout: none;
	}

	a:hover :global(.column) {
		color: var(--color-ink);
	}

	a:focus-visible {
		outline-offset: -4px;
	}

	/* In the middle from the first paint, where the browser can; the script does the same. */
	.at {
		scroll-initial-target: nearest;
		scroll-snap-align: none center;
	}
</style>
