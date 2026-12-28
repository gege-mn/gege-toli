<script lang="ts">
	// Copies a piece of text: a plain word to press, which says so for a moment once it has. Both
	// of its words are laid in one place, so nothing beside it moves. It appears once the page
	// runs; until then the text can be selected where it stands, a citation on the word's history.
	// Where copying is what a page is for, it is a button filled as the kit's primary one is.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import { copyText } from './copy.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		text: string;
		label?: Label;
		/** What it copies, for screen readers, where the word alone does not say. */
		what?: Label;
		filled?: boolean;
		class?: string;
	};

	let { text, label = m.word_copy, what, filled = false, class: className }: Props = $props();

	const vertical = isVertical();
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
	class={['copy', filled && 'filled', vertical && 'upright', className]}
	disabled={!ready}
	aria-label={what ? spoken(what) : spoken(label)}
	onclick={copy}
>
	<span class={[done && 'gone']} aria-hidden="true"><Text of={label} centre={filled} /></span>
	<span class={[!done && 'gone']} aria-hidden="true">
		<Text of={m.word_copied} centre={filled} />
	</span>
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

	.filled {
		place-content: center;
		place-items: center;
		min-height: 3.25rem;
		padding: 0.5rem 1.5rem;
		border-radius: var(--radius-md);
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
		font-size: 1.0625rem;
		font-weight: 600;
		text-align: center;
		transition:
			background-color 0.18s,
			color 0.18s;
	}

	.filled:hover {
		background: var(--color-bar);
		color: var(--color-on-bar);
	}

	.filled.upright {
		min-width: 3.5rem;
		min-height: 11rem;
		padding: 1rem 0.5rem;
		font-size: 1.375rem;
		font-weight: 400;
	}
</style>
