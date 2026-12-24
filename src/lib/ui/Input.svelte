<script lang="ts">
	// The box a line of text is typed in. It has no label of its own: a TextField gives it one, and
	// a list of them is named by what it lists.
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = {
		value?: string;
		/** What stands in it was refused. */
		invalid?: boolean;
	} & Omit<HTMLInputAttributes, 'value' | 'class' | 'aria-invalid'>;

	let { value = $bindable(''), invalid = false, type = 'text', ...rest }: Props = $props();
</script>

<input {...rest} {type} class="input" bind:value aria-invalid={invalid || undefined} />

<style>
	.input {
		display: block;
		width: 100%;
		min-width: 0;
		height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		font: inherit;
		/* 16px or more, or iOS zooms the page in when it is focused. */
		font-size: 1.0625rem;
		transition: border-color 0.15s;
	}

	.input::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	.input:hover {
		border-color: var(--color-ink);
	}

	.input[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	.input:focus-visible {
		border-color: var(--color-acc);
		outline: 1px solid var(--color-acc);
		outline-offset: 0;
	}

	.input:disabled {
		opacity: 0.55;
	}
</style>
