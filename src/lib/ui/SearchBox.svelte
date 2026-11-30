<script lang="ts" module>
	/** One suggestion of `/api/suggest`. */
	export interface SuggestItem {
		id: number;
		bichig: string;
		roman: string;
		cyrillic: string;
		match: string;
		text?: string;
	}

	/** How long typing must pause before suggestions are asked for. */
	export const SUGGEST_DELAY = 150;

	// A row's height, in rem, which a list with a longer word (one list in a few) is
	// grown past for all its rows: the word at the size read with ease, or where the
	// window is short at the smallest that is read. The longest word there is, 10em,
	// then stands in 8.5rem.
	const ROW = 6.25;
	const ROW_PAD = 1.5;
	const EASE = 0.8;
	const SMALLEST = 0.7;
	const MAX_ROWS = 4;
	const MIN_ROWS = 2;

	// On the bichig site: a column's width in rem, how many are shown at most, and
	// how many at least before the field is brought to the window's start for them;
	// and how tall they stand at most.
	const COL = 4.5;
	const MAX_COLS = 8;
	const MIN_COLS = 4;
	const TALL = 20;
</script>

<script lang="ts">
	// The search field: a form that sends the query to /search, which is all it
	// is without JavaScript. With it, the field is a combobox that suggests
	// words as one types (ARIA's pattern: ↓ ↑ walk the list, → ← too where it
	// is columns, Enter goes to the word, Escape closes it), and a button opens ScriptInput for typing bichig.
	// Bichig can also be pasted straight in. On the bichig site the field stands
	// in a column, as everything there does: bichig typed into it stands joined,
	// Cyrillic and Latin run down it on their side, and the suggestions are
	// columns at its right.
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import Button from './Button.svelte';
	import { moveCaret } from './caret.ts';
	import { debounce, Latest, onKey, withOptions, type ListState } from './combobox.ts';
	import Dialog from './Dialog.svelte';
	import Icon from './Icon.svelte';
	import { measureLength } from './length.ts';
	import { lintLocale, scriptInputLabels } from './script-labels.ts';
	import { say, spoken } from './words.ts';

	type Props = {
		/** The query, kept in the field. */
		q?: string;
		size?: 'md' | 'lg';
		/** What the field shows while empty. */
		placeholder?: string;
		/** What it shows instead where the field is too narrow for all of that. */
		short?: string;
		autofocus?: boolean;
		/** Pressing into the field selects the query it came with, so typing replaces it. */
		selects?: boolean;
		class?: string;
	};

	let {
		q = '',
		size = 'md',
		placeholder,
		short,
		autofocus = false,
		selects = false,
		class: className
	}: Props = $props();

	const id = $props.id();
	const listId = `${id}-list`;
	const vertical = isVertical();

	// Writable: what is typed, until the page gives another query.
	let value = $derived(q);
	let enhanced = $state(false);
	let focused = $state(false);
	let arrived = false;
	/** Each with how long its word runs down its column, in em. */
	let items = $state.raw<(SuggestItem & { length: number })[]>([]);
	let options = $state<HTMLUListElement>();
	/** How many whole rows of the list the window has room for. */
	let rows = $state(MAX_ROWS);
	let row = $state(ROW);
	/** In columns: how many the window has room for, and how tall they stand, in px. */
	let cols = $state(MIN_COLS);
	let tall = $state(0);
	let list = $state<ListState>({ open: false, active: -1, count: 0 });
	let announcement = $state('');
	let form = $state<HTMLFormElement>();
	let input = $state<HTMLInputElement>();

	let scriptOpen = $state(false);
	let script = $state('');

	const suggest = new Latest<SuggestItem[]>(async (text, signal) => {
		const response = await fetch(`/api/suggest?q=${encodeURIComponent(text)}`, { signal });
		if (!response.ok) throw new Error(String(response.status));
		return (await response.json<{ items: SuggestItem[] }>()).items;
	});

	async function show(text: string) {
		const found = await suggest.ask(text);
		if (found === null || text !== value.trim()) return;
		const lengths = await Promise.all(found.map((item) => measureLength(item.bichig)));
		if (text !== value.trim()) return;
		items = found.map((item, i) => ({ ...item, length: lengths[i] }));
		list = withOptions(found.length, focused);
		if (list.open) {
			await tick();
			options?.scrollTo({ left: 0, top: 0 });
			makeRoom();
		}
		if (focused) {
			announcement = spoken(
				found.length > 0
					? say(m.search_suggestCount, { count: found.length })
					: m.search_suggestNone
			);
		}
	}

	// Whole rows down to the window's end; where even two do not fit, as on a phone
	// on its side, the field is brought to the top of the window first.
	function makeRoom() {
		if (!options || !form) return;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		if (vertical) return makeColumns(rem);
		const room = () =>
			(window.visualViewport?.height ?? window.innerHeight) -
			options!.getBoundingClientRect().top -
			rem;
		const wanted = Math.min(MIN_ROWS, items.length);
		const longest = Math.max(...items.map((item) => item.length));
		const grown = (size: number) => Math.max(ROW, longest * size + ROW_PAD);
		row = grown(EASE);
		if (room() < wanted * row * rem) form.scrollIntoView({ block: 'start', behavior: 'instant' });
		if (room() < wanted * row * rem) row = grown(SMALLEST);
		const least = row > ROW ? 1 : wanted;
		rows = Math.min(MAX_ROWS, Math.max(least, Math.floor(room() / (row * rem))));
	}

	// Whole columns to the window's end, above a phone's keyboard; where too few fit
	// beside the field, the page moves on until the field stands at its start.
	function makeColumns(rem: number) {
		const view = window.visualViewport;
		const col = COL * rem;
		const room = () => window.innerWidth - form!.getBoundingClientRect().right - 1.5 * rem;
		if (room() < Math.min(MIN_COLS, items.length) * col) {
			form!.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' });
		}
		cols = Math.min(MAX_COLS, items.length, Math.max(1, Math.floor(room() / col)));
		const { top, height } = form!.getBoundingClientRect();
		const seen = (view ? view.offsetTop + view.height : window.innerHeight) - top - 0.5 * rem;
		tall = Math.max(6 * rem, Math.min(TALL * rem, height, seen));
	}

	/** Brings the option under the keyboard into the list's window. */
	function follow() {
		const option = options?.children[list.active];
		if (!options || !option) return;
		const box = options.getBoundingClientRect();
		const r = option.getBoundingClientRect();
		options.scrollBy({
			left: Math.min(0, r.left - box.left) + Math.max(0, r.right - box.right),
			top: Math.min(0, r.top - box.top) + Math.max(0, r.bottom - box.bottom),
			behavior: 'instant'
		});
	}

	// A wheel goes along the columns, one at a time: the list snaps to whole ones.
	let turned = 0;
	function wheel(event: WheelEvent) {
		const option = options?.firstElementChild;
		if (!vertical || !options || !option || event.ctrlKey) return;
		if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
		event.preventDefault();
		const { width } = option.getBoundingClientRect();
		turned += event.deltaY * (event.deltaMode === 0 ? 1 : 16);
		if (Math.abs(turned) < width / 2) return;
		options.scrollBy({ left: Math.sign(turned) * width, behavior: 'instant' });
		turned = 0;
	}

	const ask = debounce((text: string) => void show(text), SUGGEST_DELAY);

	const clear = () => {
		ask.cancel();
		suggest.cancel();
		items = [];
		list = withOptions(0, focused);
		announcement = '';
	};

	onMount(() => {
		enhanced = true;
		void document.fonts.ready.then(() => (ready = true));
		// Focused as the page came in, before anything listened for it.
		focused = document.activeElement === input;
		// A phone's keyboard, come up or gone.
		const refit = () => {
			if (list.open) makeRoom();
		};
		window.visualViewport?.addEventListener('resize', refit);
		return () => {
			window.visualViewport?.removeEventListener('resize', refit);
			clear();
		};
	});

	const href = (item: SuggestItem) => localize(`/w/${item.id}`);
	const optionId = (i: number) => `${id}-option-${i}`;

	function typed(text: string) {
		value = text;
		if (text.trim() === '') clear();
		else ask(text.trim());
	}

	function choose(item: SuggestItem) {
		clear();
		// Built by localize(), as every link is; resolve() takes only routes this build has.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(href(item));
	}

	function keydown(event: KeyboardEvent) {
		if (!enhanced || event.isComposing) return;
		const plain = !event.ctrlKey && !event.metaKey;
		const atEnd = !!input && plain && input.selectionStart === input.value.length;
		const result = onKey(list, event.key, event.altKey, vertical ? { atEnd } : undefined);
		if (result.do === 'none') {
			// Browsers take ↓ and ↑ in a field of one column for its end and its start.
			if (vertical && input && plain && !event.altKey && /^Arrow(Down|Up)$/.test(event.key)) {
				event.preventDefault();
				moveCaret(input, event.key === 'ArrowDown', event.shiftKey);
			}
			return;
		}
		event.preventDefault();
		list = result.state;
		if (result.do === 'move') follow();
		if (result.do === 'choose') {
			const item = items[result.index];
			if (item) choose(item);
		} else if (result.do === 'clear') {
			value = '';
			clear();
		}
	}

	async function searchScript() {
		const text = script.trim();
		if (text === '') return;
		scriptOpen = false;
		value = text;
		clear();
		await tick();
		form?.requestSubmit();
	}

	// Measured once the script runs; the page as served carries the whole hint. The
	// field shows as much of it as it holds whole, an example fewer at a time.
	let width = $state(0);
	let height = $state(0);
	let ready = $state(false);
	const hint = $derived.by(() => {
		const along = vertical ? height : width;
		if (!enhanced || !placeholder || !ready || !input || along === 0) return placeholder;
		const pen = document.createElement('canvas').getContext('2d');
		if (!pen) return placeholder;
		const style = getComputedStyle(input);
		pen.font = `${style.fontSize} ${style.fontFamily}`;
		const examples = (short ?? placeholder).split(' · ');
		const texts = [
			placeholder,
			...examples.map((_, i) => examples.slice(0, examples.length - i).join(' · '))
		];
		const holds =
			along - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd) - 1;
		return texts.find((text) => pen.measureText(text).width <= holds) ?? examples[0];
	});

	const active = $derived(list.open && list.active >= 0 ? optionId(list.active) : undefined);
</script>

<form
	bind:this={form}
	class={['search', size, vertical && 'v', className]}
	role="search"
	action={localize('/search')}
	method="get"
	data-sveltekit-keepfocus
	onsubmit={clear}
>
	<label class="vh" for={id}>{spoken(m.search_label)}</label>
	<div class="bar">
		<span class="lens"><Icon name="search" size={size === 'lg' ? 24 : 20} /></span>
		<!-- An empty search page is there to be typed into: only it asks for autofocus. -->
		<!-- svelte-ignore a11y_autofocus -->
		<input
			bind:this={input}
			bind:clientWidth={width}
			bind:clientHeight={height}
			{id}
			name="q"
			type="search"
			{value}
			placeholder={hint}
			{autofocus}
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			enterkeyhint="search"
			maxlength={256}
			role={enhanced ? 'combobox' : undefined}
			aria-autocomplete={enhanced ? 'list' : undefined}
			aria-expanded={enhanced ? list.open : undefined}
			aria-controls={enhanced ? listId : undefined}
			aria-activedescendant={active}
			oninput={(e) => typed(e.currentTarget.value)}
			onkeydown={keydown}
			onfocus={() => (focused = arrived = true)}
			onclick={() => {
				if (selects && arrived && value === q) input?.select();
				arrived = false;
			}}
			onblur={() => {
				focused = false;
				list = { ...list, open: false, active: -1 };
			}}
		/>
		{#if enhanced && value !== ''}
			<Button
				label={m.search_clear}
				icon="close"
				iconOnly
				variant="quiet"
				size="sm"
				class="clear"
				onclick={() => {
					value = '';
					clear();
					input?.focus();
				}}
			/>
		{/if}
		{#if enhanced}
			<Button
				label={m.search_bichigKeyboard}
				icon="keyboard"
				iconOnly
				variant="quiet"
				size="sm"
				class="keys"
				onclick={() => {
					script = '';
					scriptOpen = true;
				}}
			/>
		{/if}
		<Button
			type="submit"
			label={m.navSearch}
			icon="search"
			iconOnly={vertical && size === 'md'}
			variant="primary"
			size={size === 'lg' ? 'md' : 'sm'}
			class="go"
		/>
	</div>

	{#if enhanced}
		<ul
			bind:this={options}
			id={listId}
			class="options"
			role="listbox"
			aria-label={spoken(m.search_suggestions)}
			aria-orientation={vertical ? 'horizontal' : undefined}
			hidden={!list.open}
			style:--row="{row}rem"
			style:--rows={rows}
			style:--col="{COL}rem"
			style:--cols={cols}
			style:--tall="{tall}px"
			onwheel={wheel}
		>
			{#each items as item, i (item.id)}
				{@const matched = item.text && item.text !== item.bichig && item.text !== item.roman}
				<!-- Focus stays in the field: the keys move through these, as the pattern has it. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id={optionId(i)}
					role="option"
					class="option"
					aria-selected={i === list.active}
					onmousedown={(e) => e.preventDefault()}
					onmousemove={(e) => {
						// A list scrolled under a still pointer moves nothing.
						if (e.movementX === 0 && e.movementY === 0) return;
						if (list.active !== i) list = { ...list, active: i };
					}}
					onclick={() => choose(item)}
				>
					<span class="glyph" aria-hidden="true" style:--length={item.length}>
						<Bichig text={item.bichig} size="var(--glyph)" />
					</span>
					<span class="what">
						<span class="cyrillic" lang="mn-Cyrl">{item.cyrillic}</span>
						{#if !vertical}<span class="roman" lang="mn-Latn">{item.roman}</span>{/if}
					</span>
					{#if matched && !vertical}<span class="matched">{item.text}</span>{/if}
				</li>
			{/each}
		</ul>
		<p class="vh" aria-live="polite">{announcement}</p>
	{/if}
</form>

{#if enhanced}
	<Dialog bind:open={scriptOpen} title={m.search_bichigDialog} size="lg">
		{#if scriptOpen}
			{#await import('./ScriptInput.svelte') then { default: ScriptInput }}
				<ScriptInput
					bind:value={script}
					draft={false}
					labels={scriptInputLabels()}
					lintLocale={lintLocale()}
				/>
			{/await}
		{/if}
		{#snippet actions()}
			<Button
				label={m.navSearch}
				icon="search"
				variant="primary"
				disabled={script.trim() === ''}
				onclick={searchScript}
			/>
		{/snippet}
	</Dialog>
{/if}

<style>
	.search {
		position: relative;
		width: 100%;
		max-width: 40rem;
	}

	.search:not(.v) {
		container-type: inline-size;
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.3125rem 0.3125rem 0.3125rem 0.875rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		transition: border-color 0.18s;
	}

	.bar:hover {
		border-color: color-mix(in srgb, var(--color-ink) 75%, transparent);
	}

	.bar:focus-within {
		border-color: var(--color-acc);
	}

	.lens {
		display: flex;
		color: var(--color-dim);
	}

	input {
		flex: 1;
		min-width: 0;
		min-height: 2.75rem;
		padding: 0.25rem 0.25rem;
		border: 0;
		background: transparent;
		color: var(--color-ink);
		font: inherit;
		/* 16px or more, or iOS zooms the page in when it is focused. */
		font-size: 1.0625rem;
		outline: none;
	}

	/* The browser's own search field, where it has one, stands only across. */
	input {
		appearance: none;
	}

	input::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	/* The browser's own clear button, blue in some, gives way to the field's own. */
	input::-webkit-search-cancel-button {
		display: none;
	}

	.lg .bar {
		padding: 0.5rem 0.5rem 0.5rem 1.25rem;
		border-radius: var(--radius-xl);
	}

	.lg input {
		min-height: 3.25rem;
		font-size: 1.3125rem;
	}

	/* A narrow field gives its hint the lens's room, so the hint is read whole. */
	@container (width < 26rem) {
		.lg .bar {
			padding-left: 1rem;
		}

		.lg .lens {
			display: none;
		}

		.lg input {
			font-size: 1.125rem;
		}
	}

	/* Narrower still: the cross goes, whose work the phone's own keys do, then
	   (a phone's bichig page, beside its columns) the lens. The bichig keyboard
	   stays: a phone has no bichig keys of its own. */
	@container (width < 20rem) {
		.bar :global(.clear) {
			display: none;
		}
	}

	@container (width < 17rem) {
		.lens {
			display: none;
		}

		.bar {
			padding-left: 0.75rem;
		}
	}

	@container (width < 13rem) {
		.bar {
			gap: 0.125rem;
			padding: 0.1875rem 0.1875rem 0.1875rem 0.5rem;
		}

		.bar :global(.keys),
		.bar :global(.go) {
			width: 2.125rem;
			min-width: 0;
			min-height: 2.75rem;
		}
	}

	/* The smallest phone's field: what is typed, and the keyboard. The phone's
	   own Enter searches, and so does the keyboard's button. */
	@container (width < 9rem) {
		.bar :global(.go) {
			display: none;
		}
	}

	.options {
		position: absolute;
		top: calc(100% + 0.375rem);
		z-index: 20;
		margin: 0;
		overflow: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		list-style: none;
	}

	.options[hidden] {
		display: none;
	}

	.option {
		position: relative;
		display: flex;
		cursor: pointer;
		scroll-snap-align: start;
	}

	.option + .option::before {
		content: '';
		position: absolute;
		background: var(--color-hairline);
	}

	.option[aria-selected='true'] {
		background: var(--color-wash);
	}

	.glyph {
		display: flex;
		flex: none;
		color: var(--color-ink);
	}

	/* A spelling of two words goes on down its column, never into a second. */
	.glyph :global(.bichig) {
		max-height: none;
		line-height: 1.15;
		white-space: nowrap;
	}

	.cyrillic {
		font-weight: 600;
	}

	/* ---------- across: rows of one height, and only whole ones ---------- */

	.search:not(.v) .options {
		right: 0;
		left: 0;
		max-height: calc(var(--rows) * var(--row) + 2px);
		scroll-snap-type: y mandatory;
	}

	.search:not(.v) {
		scroll-margin-top: 0.75rem;
	}

	.search:not(.v) .option {
		align-items: center;
		gap: 0.75rem;
		height: var(--row);
		padding-inline: 1rem;
	}

	.search:not(.v) .option + .option::before {
		inset: 0 1rem auto;
		height: 1px;
	}

	.search:not(.v) .option[aria-selected='true'] {
		box-shadow: inset 2px 0 0 var(--color-acc);
	}

	.search:not(.v) .glyph {
		--glyph: clamp(0.7rem, calc((var(--row) - 1.5rem) / var(--length)), 1.5rem);
		justify-content: center;
		width: 2rem;
	}

	.what {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.125rem;
		min-width: 0;
		line-height: 1.3;
	}

	.what .cyrillic,
	.what .roman {
		overflow-wrap: anywhere;
	}

	.roman,
	.matched {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.matched {
		flex: none;
		max-width: 40%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@container (width < 22rem) {
		.matched {
			display: none;
		}
	}

	/* ---------- on the bichig site: the field stands in a column, as tall as
	   its page has room for (`--field` to say otherwise) ---------- */

	.v {
		flex: none;
		width: max-content;
		max-width: none;
		height: var(--field, min(var(--room), 40rem));
	}

	/* Over the glass of the rail, which the page may have slid the field under. */
	.v:focus-within {
		z-index: 21;
	}

	.v .bar {
		flex-direction: column;
		gap: 0.5rem;
		width: 3.5rem;
		height: 100%;
		padding: 0.875rem 0.3125rem 0.3125rem;
	}

	.v input {
		width: 100%;
		min-width: 0;
		min-height: 0;
		padding: 0.25rem 0;
		writing-mode: vertical-lr;
		text-orientation: mixed;
		line-height: 1.4;
	}

	.v.lg .bar {
		width: 4.5rem;
		padding: 1.25rem 0.5rem 0.5rem;
	}

	.v.lg input {
		font-size: 1.375rem;
	}

	.v.lg .bar :global(.go) {
		width: 100%;
	}

	/* A phone on its side: the button is its icon, the room what is typed. */
	@media (height < 34rem) {
		.v.lg .bar {
			width: 3.75rem;
			padding-top: 0.875rem;
		}

		.v.lg .bar :global(.go) {
			padding-block: 0;
		}

		.v.lg .bar :global(.go .mongol) {
			display: none;
		}
	}

	/* The suggestions: columns of one width at the field's right, level with its
	   top, the word and its Cyrillic lying beside it, and only whole ones. */
	.v .options {
		top: 0;
		left: calc(100% + 0.375rem);
		display: grid;
		grid-auto-columns: var(--col);
		grid-auto-flow: column;
		width: calc(var(--cols) * var(--col) + 2px);
		max-height: var(--tall);
		scroll-snap-type: x mandatory;
	}

	.v .options[hidden] {
		display: none;
	}

	.v .option {
		align-items: flex-start;
		justify-content: center;
		gap: 0.125rem;
		min-width: 0;
		/* A letter's dots reach left of its line. */
		padding: 1rem 0.25rem 1rem 0.75rem;
	}

	.v .option + .option::before {
		inset: 1rem auto 1rem 0;
		width: 1px;
	}

	.v .option[aria-selected='true'] {
		box-shadow: inset 0 2px 0 var(--color-acc);
	}

	.v .glyph {
		--glyph: clamp(0.8rem, calc((var(--tall) - 2.125rem) / var(--length)), 1.625rem);
	}

	.v .what {
		flex: none;
		max-height: 100%;
		writing-mode: vertical-lr;
		font-size: 0.9375rem;
		line-height: 1.25;
	}
</style>
