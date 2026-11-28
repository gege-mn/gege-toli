<script lang="ts">
	// Copies a piece of text. It appears only once the page runs; until then
	// the text itself is there to select and copy by hand, so nothing on the
	// page depends on it. Where the clipboard is refused (no permission, an
	// app's built-in browser) it copies through a selection; where that fails
	// too it says nothing. It keeps one size whatever it says, so the row it
	// sits in never shifts.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Button from './Button.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		text: string;
		label: Label;
		size?: 'md' | 'sm';
	};

	let { text, label, size = 'sm' }: Props = $props();

	let ready = $state(false);
	let done = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		ready = true;
		return () => clearTimeout(timer);
	});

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
		if (copied) timer = setTimeout(() => (done = false), 2000);
	}
</script>

{#if ready}
	<span class="copy">
		<span class="sizer" aria-hidden="true" inert>
			<Button {label} icon="copy" variant="quiet" {size} tabindex={-1} />
			<Button label={m.word_copied} icon="done" variant="quiet" {size} tabindex={-1} />
		</span>
		<Button
			label={done ? m.word_copied : label}
			icon={done ? 'done' : 'copy'}
			variant="quiet"
			{size}
			onclick={copy}
		/>
	</span>
	<span class="vh" role="status">{done ? spoken(m.word_copied) : ''}</span>
{/if}

<style>
	/* Both labels laid in one cell out of sight, so the button takes the
	   larger of the two and keeps it. */
	.copy,
	.sizer {
		display: inline-grid;
	}

	.copy > :global(*),
	.sizer > :global(*) {
		grid-area: 1 / 1;
	}

	.sizer {
		visibility: hidden;
		pointer-events: none;
	}
</style>
