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
</script>

<script lang="ts">
	// The search field: a form that sends the query to /search, which is all it
	// is without JavaScript. With it, the field is a combobox that suggests
	// words as one types (ARIA's pattern: ↓ ↑ walk the list, Enter goes to the
	// word, Escape closes it), and a button opens ScriptInput for typing bichig.
	// Bichig can also be pasted straight in. It lies flat in both modes, since
	// what is typed in it is mostly Cyrillic or Latin.
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import Button from './Button.svelte';
	import { debounce, Latest, onKey, withOptions, type ListState } from './combobox.ts';
	import Dialog from './Dialog.svelte';
	import Icon from './Icon.svelte';
	import { letterLength } from './length.ts';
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
	let items = $state.raw<SuggestItem[]>([]);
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
		items = found;
		list = withOptions(found.length, focused);
		if (focused) {
			announcement = spoken(
				found.length > 0
					? say(m.search_suggestCount, { count: found.length })
					: m.search_suggestNone
			);
		}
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
		// Focused as the page came in, before anything listened for it.
		focused = document.activeElement === input;
		return clear;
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
		const result = onKey(list, event.key, event.altKey);
		if (result.do === 'none') return;
		event.preventDefault();
		list = result.state;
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

	// Measured once the script runs; the page as served carries the whole hint.
	let width = $state(0);
	const hint = $derived.by(() => {
		if (!enhanced || !short || width === 0 || width >= 320) return placeholder;
		// Beside the keyboard and the button of a small phone, one example is all that fits.
		return width >= 200 ? short : short.split(' · ')[0];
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
	bind:clientWidth={width}
>
	<label class="vh" for={id}>{spoken(m.search_label)}</label>
	<div class="bar">
		<span class="lens"><Icon name="search" size={size === 'lg' ? 24 : 20} /></span>
		<!-- An empty search page is there to be typed into: only it asks for autofocus. -->
		<!-- svelte-ignore a11y_autofocus -->
		<input
			bind:this={input}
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
			iconOnly={vertical}
			variant="primary"
			size={size === 'lg' ? 'md' : 'sm'}
			class="go"
		/>
	</div>

	{#if enhanced}
		<ul
			id={listId}
			class="options"
			role="listbox"
			aria-label={spoken(m.search_suggestions)}
			hidden={!list.open}
		>
			{#each items as item, i (item.id)}
				<!-- Focus stays in the field: the keys move through these, as the pattern has it. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id={optionId(i)}
					role="option"
					class="option"
					aria-selected={i === list.active}
					onmousedown={(e) => e.preventDefault()}
					onmousemove={() => {
						if (list.active !== i) list = { ...list, active: i };
					}}
					onclick={() => choose(item)}
				>
					<span class="glyph" aria-hidden="true" style:--length={letterLength(item.bichig)}>
						<Bichig text={item.bichig} size="var(--glyph)" />
					</span>
					<span class="what">
						<span class="cyrillic" lang="mn-Cyrl">{item.cyrillic}</span>
						<span class="roman" lang="mn-Latn">{item.roman}</span>
					</span>
					{#if item.text && item.text !== item.bichig && item.text !== item.roman}
						<span class="matched">{item.text}</span>
					{/if}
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
		right: 0;
		left: 0;
		z-index: 20;
		max-height: min(26rem, 60dvh);
		margin: 0;
		padding: 0.375rem;
		overflow: auto;
		overscroll-behavior: contain;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		list-style: none;
	}

	.options[hidden] {
		display: none;
	}

	/* A row is as tall as its word: a long one is never set too small to read. */
	.option {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.25rem;
		padding: 0.375rem 0.75rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	.option[aria-selected='true'] {
		background: var(--color-wash);
		box-shadow: inset 2px 0 0 var(--color-acc);
	}

	.glyph {
		--glyph: clamp(1rem, calc(2.75rem / var(--length)), 1.375rem);
		display: flex;
		flex: none;
		justify-content: center;
		width: 1.75rem;
		color: var(--color-ink);
	}

	/* A spelling of two words goes on down its column, never into a second. */
	.glyph :global(.bichig) {
		max-height: none;
		line-height: 1.15;
		white-space: nowrap;
	}

	.what {
		display: flex;
		flex: 1;
		align-items: baseline;
		gap: 0.625rem;
		min-width: 0;
	}

	.what .cyrillic,
	.what .roman {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* A long romanization gives way before the word does. */
	.what .roman {
		flex: 0 1000 auto;
	}

	/* A narrow list tells its words apart by their Cyrillic, read whole. */
	@container (width < 22rem) {
		.option {
			gap: 0.5rem;
			padding-inline: 0.5rem;
		}

		.what .cyrillic {
			overflow-wrap: anywhere;
			white-space: normal;
		}

		.what .roman,
		.matched {
			display: none;
		}
	}

	.cyrillic {
		font-weight: 600;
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

	/* On the bichig site the field lies flat on the canvas, as wide as a
	   phone allows (a page with columns before it says how wide in
	   `--field`); the list under it stays inside the window's height. */
	.v {
		width: var(--field, min(30rem, calc(100vw - var(--rail) - 2 * var(--space))));
	}

	.v .options {
		max-height: min(36rem, calc(var(--room) - 5.25rem));
	}
</style>
