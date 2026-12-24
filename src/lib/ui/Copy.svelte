<script lang="ts">
	// Copies a piece of text: a plain word to press, which says so for a moment once it has. Both
	// of its words are laid in one place, so nothing beside it moves. It appears once the page
	// runs; until then the text itself is there to select.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { copyText } from './copy.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		text: string;
		label?: Label;
		/** What it copies, for screen readers, where the word alone does not say. */
		what?: Label;
		class?: string;
	};

	let { text, label = m.word_copy, what, class: className }: Props = $props();

	let ready = $state(false);
	let done = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		ready = true;
		return () => clearTimeout(timer);
	});

	async function copy(event: MouseEvent) {
		const button = event.currentTarget as HTMLElement;
		const copied = await copyText(text);
		button.focus();
		clearTimeout(timer);
		done = copied;
		if (copied) timer = setTimeout(() => (done = false), 1600);
	}
</script>

<button
	type="button"
	class={['copy', className]}
	disabled={!ready}
	aria-label={what ? spoken(what) : spoken(label)}
	onclick={copy}
>
	<span class={[done && 'gone']} aria-hidden="true"><Text of={label} /></span>
	<span class={[!done && 'gone']} aria-hidden="true"><Text of={m.word_copied} /></span>
</button>
<span class="vh" role="status">{done ? spoken(m.word_copied) : ''}</span>

<style>
	.copy {
		display: inline-grid;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-acc);
		font: inherit;
		font-weight: 550;
		text-align: start;
		cursor: pointer;
	}

	.copy > span {
		grid-area: 1 / 1;
		transition: opacity 0.15s;
	}

	.gone {
		opacity: 0;
	}

	.copy:hover {
		color: var(--color-ink);
	}
</style>
