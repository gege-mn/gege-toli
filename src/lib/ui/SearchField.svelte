<script lang="ts" module>
	/** How long typing must pause before matches are asked for. */
	export const PAUSE = 120;
</script>

<script lang="ts">
	// The search field in the head of every page: a form that sends the query to /search, which is
	// all it is without JavaScript. With it, what matches stands on a shelf right under the field as
	// one types. The first that starts with it is marked and Enter opens it; the arrow keys walk along
	// the rest, and the last column leads to everything found. When nothing matches, the closest
	// words stand there. A button opens the bichig keyboard, for those who have none.
	import { onMount, tick } from 'svelte';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { captionNeeds } from '#lib/shelf/caption.ts';
	import Column from '#lib/shelf/Column.svelte';
	import { strip } from '#lib/shelf/strip.ts';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import type { Names } from '#lib/words.ts';
	import Button from './Button.svelte';
	import { debounce, Latest, onKey, withOptions, type ListState } from './combobox.ts';
	import Dialog from './Dialog.svelte';
	import { nameText } from './format.ts';
	import Icon from './Icon.svelte';
	import { lintLocale, scriptInputLabels } from './script-labels.ts';
	import Text from './Text.svelte';
	import { say, spoken } from './words.ts';

	/** One match of `/api/suggest`. */
	interface Match {
		id: number;
		bichig: string;
		roman: string;
		cyrillic: string;
		match: string;
		/** The form the query matched, when it is not the headword. */
		text?: string;
		names?: Names[];
		short?: string[];
		en?: string;
		/** The start of what the word means. */
		gist?: string;
	}

	/** An answer of `/api/suggest`. */
	interface Answer {
		items: Match[];
		near?: { q: string; items: Match[] };
	}

	type Props = {
		/** The query, kept in the field. */
		q?: string;
		/** The page is there to be typed into. */
		autofocus?: boolean;
	};

	let { q = '', autofocus = false }: Props = $props();

	const id = $props.id();
	const listId = `${id}-list`;
	const vertical = isVertical();

	// What is typed, until the page gives another query.
	let value = $derived(q);
	let enhanced = $state(false);
	let focused = $state(false);
	let arrived = false;
	/** What the matches are of; they are not shown for anything else. */
	let asked = $state('');
	let items = $state.raw<Match[]>([]);
	/** What the matches start with, when nothing matches all that was typed. */
	let near = $state<string>();
	let list = $state<ListState>({ open: false, active: -1, count: 0 });
	let form = $state<HTMLFormElement>();
	let input = $state<HTMLInputElement>();
	let options = $state<HTMLUListElement>();

	let scriptOpen = $state(false);
	let script = $state('');

	const forget = () => {
		items = [];
		near = undefined;
		asked = '';
		list = withOptions(0, focused);
	};

	const matches = new Latest<Answer>(async (text, signal) => {
		try {
			const response = await fetch(`/api/suggest?q=${encodeURIComponent(text)}`, { signal });
			if (!response.ok) throw new Error(String(response.status));
			return await response.json<Answer>();
		} catch (error) {
			// What stands there is of another query, and nothing comes in its place.
			if (!signal.aborted) forget();
			throw error;
		}
	});

	async function show(text: string) {
		const found = await matches.ask(text);
		if (found === null || text !== value.trim()) return;
		near = found.near?.q;
		items = found.near?.items ?? found.items;
		asked = text;
		// The last option is everything found, of which there is nothing when these are only close.
		const count = near || items.length === 0 ? items.length : items.length + 1;
		list = withOptions(count, focused, !near && items[0]?.match !== 'substring');
		await tick();
		options?.scrollTo({ left: 0, behavior: 'instant' });
	}

	const ask = debounce((text: string) => void show(text), PAUSE);
	const none = $derived(
		asked !== '' && (near !== undefined || (items.length === 0 && asked === value.trim()))
	);
	const open = $derived(focused && (items.length > 0 ? list.open : none));

	const clear = () => {
		ask.cancel();
		matches.cancel();
		forget();
	};

	onMount(() => {
		enhanced = true;
		// Focused as the page came in, before anything listened for it.
		focused = document.activeElement === input;
		// It has done its work, and SvelteKit would focus the field again on every page after this one.
		if (input) input.autofocus = false;
		return clear;
	});

	let left = '';
	beforeNavigate(() => {
		left = value;
	});

	afterNavigate(({ type }) => {
		if (type === 'enter' || document.activeElement === input) return;
		// What was typed and not sent stays behind with the page it was typed on; what was typed
		// while this one was on its way does not.
		if (value === left || value === q) {
			clear();
			value = q;
		}
		if (!autofocus || document.activeElement !== document.body) return;
		// On a phone the keyboard would come up over the page.
		if (matchMedia('(pointer: fine)').matches) input?.focus({ preventScroll: true });
	});

	const captionOf = (match: Match) =>
		match.match === 'short' && match.text ? match.text : match.cyrillic;
	const underOf = (match: Match) =>
		captionOf(match) !== match.cyrillic
			? match.cyrillic
			: (match.gist ?? (match.names && nameText(match.names[0])));

	function typed(text: string) {
		value = text;
		if (text.trim() === '') clear();
		else ask(text.trim());
	}

	function leave() {
		clear();
		input?.blur();
	}

	function choose(index: number) {
		const match = items[index];
		if (!match) {
			form?.requestSubmit();
			return;
		}
		leave();
		// Built by localize(), as every link is; resolve() takes only routes this build has.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(localize(`/w/${match.id}`));
	}

	function keydown(event: KeyboardEvent) {
		if (!enhanced || event.isComposing || event.ctrlKey || event.metaKey) return;
		const atEnd = !!input && input.selectionStart === input.value.length;
		const fresh = asked === value.trim();
		const result = onKey(fresh ? list : { ...list, active: -1 }, event.key, { atEnd });
		if (result.do === 'none') return;
		event.preventDefault();
		list = result.state;
		if (result.do === 'move') {
			options?.children[list.active]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		} else if (result.do === 'choose') choose(result.index);
		else if (result.do === 'clear') {
			value = '';
			clear();
		}
	}

	/** `/` goes to the field from anywhere on a page, as on many sites. */
	function shortcut(event: KeyboardEvent) {
		if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.target instanceof Element && event.target.closest('input, textarea, select, dialog'))
			return;
		event.preventDefault();
		input?.focus();
		input?.select();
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

	const optionId = (i: number) => `${id}-option-${i}`;
	const active = $derived(open && list.active >= 0 ? optionId(list.active) : undefined);
	const announcement = $derived(
		!focused || asked === '' || asked !== value.trim()
			? ''
			: none
				? [m.search_suggestNone, ...(near ? [say(m.search_nearHint, { q: near })] : [])]
						.map(spoken)
						.join('. ')
				: spoken(say(m.search_suggestCount, { count: items.length }))
	);
</script>

<svelte:window onkeydown={shortcut} />

<form
	bind:this={form}
	class="search"
	role="search"
	action={localize('/search')}
	method="get"
	onsubmit={leave}
>
	<label class="vh" for={id}>{spoken(m.search_label)}</label>
	<div class="line">
		<span class="lens"><Icon name="search" size={22} /></span>
		<!-- Only home and an empty search page ask for autofocus: they are there to be typed into. -->
		<!-- svelte-ignore a11y_autofocus -->
		<input
			bind:this={input}
			{id}
			name="q"
			type="search"
			bind:value={() => value, typed}
			{autofocus}
			placeholder={m.search_placeholder({}, { locale: isBichig() ? SPOKEN : getLocale() })}
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			enterkeyhint="search"
			maxlength={256}
			role={enhanced ? 'combobox' : undefined}
			aria-autocomplete={enhanced ? 'list' : undefined}
			aria-expanded={enhanced ? open && items.length > 0 : undefined}
			aria-controls={enhanced ? listId : undefined}
			aria-activedescendant={active}
			onkeydown={keydown}
			onfocus={() => (focused = arrived = true)}
			onclick={() => {
				// Pressing into the field selects the query it came with, so typing replaces it.
				if (arrived && value === q) input?.select();
				arrived = false;
			}}
			onblur={() => (focused = false)}
		/>
		{#if enhanced && value !== ''}
			<button
				type="button"
				class="tool"
				aria-label={spoken(m.search_clear)}
				onclick={() => {
					value = '';
					clear();
					input?.focus();
				}}
			>
				<Icon name="close" size={18} />
			</button>
		{/if}
		{#if enhanced}
			<button
				type="button"
				class="tool"
				aria-label={spoken(m.search_bichigKeyboard)}
				title={vertical ? undefined : m.search_bichigKeyboard()}
				onclick={() => {
					script = '';
					scriptOpen = true;
				}}
			>
				<Icon name="keyboard" size={20} />
			</button>
		{:else}
			<button type="submit" class="tool" aria-label={spoken(m.navSearch)}>
				<Icon name="arrow-right" size={20} />
			</button>
		{/if}
	</div>

	{#if enhanced}
		<!-- Pressing on the matches keeps the field focused, or they would be gone before the press ends. -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class={['matches', vertical ? 'v' : 'h', near && 'near']}
			hidden={!open}
			onmousedown={(e) => e.preventDefault()}
		>
			{#if none}
				<div class="none">
					<p><Text of={m.search_suggestNone} /></p>
					{#if near}<p class="hint"><Text of={say(m.search_nearHint, { q: near })} /></p>{/if}
					<a href={localize(`/new?cyrillic=${encodeURIComponent(value.trim())}`)}>
						<Text of={m.search_noneNew} />
					</a>
				</div>
			{/if}
			<ul
				bind:this={options}
				id={listId}
				class="strip"
				role="listbox"
				aria-label={spoken(m.search_suggestions)}
				aria-orientation="horizontal"
				hidden={items.length === 0}
				{@attach strip(() => {})}
			>
				{#each items as match, i (match.id)}
					<!-- Focus stays in the field: the keys move through these, as the pattern has it. -->
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<li
						id={optionId(i)}
						role="option"
						aria-selected={i === list.active}
						style:--needs="{captionNeeds(captionOf(match)).toFixed(2)}rem"
						onclick={() => choose(i)}
					>
						<Column
							bichig={match.bichig}
							caption={captionOf(match)}
							under={underOf(match)}
							marked={i === list.active}
							columns={3}
						/>
					</li>
				{/each}
				{#if items.length > 0 && !near}
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<li
						id={optionId(items.length)}
						class="all"
						role="option"
						aria-selected={list.active === items.length}
						onclick={() => choose(items.length)}
					>
						<Text of={m.search_all} />
						<Icon name="arrow-right" size={20} />
					</li>
				{/if}
			</ul>
		</div>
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
					onenter={searchScript}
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
		flex: 1;
		min-width: 0;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		height: 3.125rem;
		border-bottom: 1.5px solid var(--color-ink);
	}

	.line:focus-within {
		border-color: var(--color-acc);
	}

	.lens {
		display: flex;
		flex: none;
	}

	input {
		appearance: none;
		flex: 1;
		min-width: 0;
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-ink);
		caret-color: var(--color-acc);
		font-family: var(--font-sans);
		font-size: 1.5rem;
		outline: none;
	}

	input::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	input::-webkit-search-cancel-button {
		display: none;
	}

	.tool {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.25rem;
		height: 2.75rem;
		border: 0;
		background: none;
		color: var(--color-dim);
		cursor: pointer;
	}

	.tool:hover {
		color: var(--color-acc);
	}

	/* Under the head, over the page, and as tall as the shelf at its foot. */
	.matches {
		position: absolute;
		inset: 100% 0 auto;
		z-index: 30;
		display: flex;
		height: var(--shelf);
		border-block: 1px solid var(--color-hairline);
		background: var(--color-paper);
	}

	.matches[hidden],
	.strip[hidden] {
		display: none;
	}

	.strip {
		--least: 7.25rem;
		--hung: 8.5rem;
		--script: 1.75rem;
		display: flex;
		flex: 1;
		min-width: 0;
		height: 100%;
		margin: 0;
		padding: 0 calc(var(--gutter) - 1.5rem);
		/* Holds what only a screen reader hears, or that would widen the whole page. */
		position: relative;
		overflow: auto hidden;
		overscroll-behavior-x: contain;
		list-style: none;
		scrollbar-width: none;
		animation: arrive 0.18s var(--ease-reveal);
	}

	.strip::-webkit-scrollbar {
		display: none;
	}

	@keyframes arrive {
		from {
			opacity: 0;
			translate: 1rem 0;
		}
	}

	li {
		--column: clamp(var(--least), var(--needs, 0rem), 13rem);
		flex: none;
		width: var(--column);
		cursor: pointer;
	}

	li:hover :global(.column) {
		color: var(--color-ink);
	}

	.all {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	.all:hover,
	.all[aria-selected='true'] {
		color: var(--color-acc);
	}

	.none {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem 1.5rem;
		height: 100%;
		padding: 2rem var(--gutter);
		font-size: 1.0625rem;
	}

	/* Beside the words that come close. */
	.near .none {
		flex: none;
		padding-right: 1.5rem;
	}

	.near.h .none {
		flex-direction: column;
	}

	.hint {
		color: var(--color-dim);
	}

	.none p {
		margin: 0;
	}

	.none a {
		color: var(--color-acc);
		font-weight: 500;
		text-decoration: none;
	}

	.none :global(.mongol) {
		--leading: 1.4;
		max-height: 10rem;
	}

	@media (width < 48rem) {
		.strip {
			--least: 6rem;
			--hung: 7.25rem;
			padding: 0 0.25rem;
		}

		/* Lines that run across leave no room beside them. */
		.near.h {
			flex-direction: column;
			height: auto;
		}

		.near.h .none {
			flex-flow: row wrap;
			height: auto;
			padding-block: 0.875rem 0;
		}

		.near.h .strip {
			flex: none;
			height: var(--shelf);
		}

		.line {
			height: 3rem;
		}

		input {
			font-size: 1.25rem;
		}
	}
</style>
