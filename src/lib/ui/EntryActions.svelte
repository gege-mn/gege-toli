<script lang="ts">
	// What can be done with an entry, as titem's small dark toolbar beside a
	// spelling: copying it first, then suggesting a change and its history,
	// and for an editor the split. One style, one bar. Across each button has
	// its icon and its words; on the bichig site each stands as a column, and
	// where columns are short (a phone, a phone on its side) only the icons
	// show, each named for screen readers. The copy button is as long as its
	// longer word, so nothing moves when it says it has copied.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Link = { href: string; label: Label; icon: IconName };

	type Props = {
		/** What the copy button copies: the spelling. */
		text: string;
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
		area.value = text;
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
	<button
		class="solid copy"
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
	{#each links as link (link.href)}
		<a href={link.href} aria-label={spoken(link.label)}>
			<Icon name={link.icon} size={20} />
			<span class="words" aria-hidden="true"><Text of={link.label} centre /></span>
		</a>
	{/each}
	<span class="vh" role="status">{done ? spoken(m.word_copied) : ''}</span>
</div>

<style>
	.toolbar {
		display: flex;
		flex: none;
		flex-direction: column;
		align-self: flex-start;
		gap: 0.25rem;
		padding: 0.3125rem;
		border-radius: 1rem;
		background: var(--color-bar);
	}

	button,
	a {
		display: inline-flex;
		align-items: center;
		justify-content: flex-start;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.75rem;
		border: 0;
		border-radius: 0.75rem;
		background: none;
		color: var(--color-on-bar);
		font: inherit;
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1.3;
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

	.solid,
	.solid:hover {
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.solid:hover {
		background: color-mix(in srgb, var(--color-acc-fill) 82%, var(--color-paper));
	}

	/* Both words in one cell, the one not said out of sight: the button keeps
	   the length of the longer. */
	.words {
		display: inline-grid;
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
		flex-direction: column;
		justify-content: flex-start;
		gap: 0.625rem;
		padding: 0.75rem 0.5rem;
		font-size: 1rem;
		font-weight: 400;
	}

	.v :global(.mongol) {
		--leading: 1.4;
	}

	/* Short columns (a phone, a phone on its side): the icons alone. */
	@media (width < 40rem), (height < 34rem) {
		.v .words {
			display: none;
		}

		.v button,
		.v a {
			justify-content: center;
			padding: 0.5rem;
		}
	}
</style>
