<script lang="ts">
	// What can be done with an entry, as titem's small dark toolbar beside a
	// spelling: copying it first, then fixing it and its history, and for an
	// editor the split. One narrow bar of equal buttons, none lit, so it
	// reads as tools and not as a menu with a choice made. Across each button
	// is its icon over a short word; on the bichig site each stands as a
	// column; where there is little room (a phone, a phone on its side) only
	// the icons show. Every button is named in full for screen readers. The
	// copy button is as long as its longer word, so nothing moves when it
	// says it has copied.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Link = {
		href: string;
		/** What it does, in full: its name for screen readers. */
		label: Label;
		/** What the button says, where that is shorter. */
		short?: Label;
		icon: IconName;
	};

	type Props = {
		/** What the copy button copies: the spelling. No copy button without it. */
		text?: string;
		links: readonly Link[];
		/** The toolbar's name, for screen readers. */
		label: Label;
	};

	let { text, links, label }: Props = $props();

	const vertical = isVertical();
	let ready = $state(false);
	let done = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		ready = true;
		return () => clearTimeout(timer);
	});

	// Where the clipboard is refused (an app's own browser), a selection is
	// copied instead.
	function bySelection(): boolean {
		const area = document.createElement('textarea');
		area.value = text ?? '';
		area.setAttribute('readonly', '');
		area.style.cssText = 'position: fixed; inset: 0 auto auto 0; opacity: 0;';
		document.body.appendChild(area);
		area.select();
		try {
			return document.execCommand('copy');
		} catch {
			return false;
		} finally {
			area.remove();
		}
	}

	async function copy(event: MouseEvent) {
		if (text === undefined) return;
		const button = event.currentTarget as HTMLElement;
		let copied = true;
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			copied = bySelection();
		}
		button.focus();
		clearTimeout(timer);
		done = copied;
		if (copied) timer = setTimeout(() => (done = false), 1600);
	}
</script>

<div class={['toolbar', vertical ? 'v' : 'h']} role="toolbar" aria-label={spoken(label)}>
	{#if text !== undefined}
		<button
			class="copy"
			type="button"
			aria-label={spoken(done ? m.word_copied : m.word_copy)}
			aria-disabled={!ready || undefined}
			onclick={copy}
		>
			<Icon name={done ? 'done' : 'copy'} size={20} />
			<span class="words" aria-hidden="true">
				<span class={['word', done && 'gone']}><Text of={m.word_copy} centre /></span>
				<span class={['word', !done && 'gone']}><Text of={m.word_copied} centre /></span>
			</span>
		</button>
	{/if}
	{#each links as link (link.href)}
		<a href={link.href} aria-label={spoken(link.label)}>
			<Icon name={link.icon} size={20} />
			<span class="words" aria-hidden="true"><Text of={link.short ?? link.label} centre /></span>
		</a>
	{/each}
	<span class="vh" role="status">{done ? spoken(m.word_copied) : ''}</span>
</div>

<style>
	.toolbar {
		display: flex;
		flex: none;
		/* A page with little height may lay it in a row. */
		flex-direction: var(--toolbar, column);
		align-self: flex-start;
		gap: 0.125rem;
		padding: 0.3125rem;
		border-radius: 1rem;
		background: var(--color-bar);
	}

	button,
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.375rem;
		border: 0;
		border-radius: 0.75rem;
		background: none;
		color: var(--color-on-bar);
		font: inherit;
		font-size: 0.75rem;
		font-weight: 500;
		line-height: 1.2;
		text-align: center;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color 0.15s;
	}

	button:hover,
	a:hover {
		background: color-mix(in srgb, var(--color-on-bar) 12%, transparent);
	}

	button:focus-visible,
	a:focus-visible {
		outline-color: var(--color-on-bar);
		outline-offset: -2px;
		border-radius: 0.75rem;
	}

	.toolbar :global(svg) {
		flex: none;
	}

	/* Across: as wide as the longest short word, and never narrower than
	   titem's. */
	.h {
		min-width: 4.75rem;
	}

	/* Both words in one cell, the one not said out of sight: the button keeps
	   the length of the longer. */
	.words {
		display: inline-grid;
		justify-items: center;
	}

	.word {
		grid-area: 1 / 1;
	}

	.gone {
		visibility: hidden;
	}

	/* ---------- in columns ---------- */

	.v button,
	.v a {
		justify-content: flex-start;
		gap: 0.625rem;
		padding: 0.75rem 0.5rem;
		font-size: 1rem;
		font-weight: 400;
	}

	.v :global(.mongol) {
		--leading: 1.4;
	}

	/* Little room (a phone, a phone on its side): the icons alone. */
	@media (width < 40rem), (height < 34rem) {
		.words {
			display: none;
		}

		.h {
			min-width: 0;
		}

		button,
		a,
		.v button,
		.v a {
			justify-content: center;
			padding: 0.5rem;
		}
	}

	/* A phone on its side: across, the icons in a row, as low as they go. */
	@media (height < 34rem) {
		.h {
			flex-direction: row;
		}
	}
</style>
