<script lang="ts">
	// Copies a piece of text. It appears only once the page runs and the
	// browser can write to the clipboard; until then the text itself is there to
	// select and copy by hand, so nothing on the page depends on it.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Button from './Button.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		text: string;
		label: Label;
		/** What it says once the text is copied. */
		copied?: Label;
		size?: 'md' | 'sm';
	};

	let { text, label, copied = m.word_copied, size = 'sm' }: Props = $props();

	let ready = $state(false);
	let done = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		ready = typeof navigator !== 'undefined' && !!navigator.clipboard;
		return () => clearTimeout(timer);
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			return;
		}
		done = true;
		clearTimeout(timer);
		timer = setTimeout(() => (done = false), 2000);
	}
</script>

{#if ready}
	<Button
		label={done ? copied : label}
		icon={done ? 'done' : 'copy'}
		variant="quiet"
		{size}
		onclick={copy}
	/>
	<span class="vh" role="status">{done ? spoken(copied) : ''}</span>
{/if}
