<script lang="ts">
	// What can be done beside a page's one Button: its words alone, as a link or a button.
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		/** Makes it a link. */
		href?: string;
	} & Omit<HTMLButtonAttributes, 'type' | 'class' | 'children'>;

	let { label, href, ...rest }: Props = $props();
</script>

{#if href}
	<a class="act" {href}><Text of={label} /></a>
{:else}
	<button {...rest} type="button" class="act"><Text of={label} /></button>
{/if}

<style>
	.act {
		display: inline-flex;
		align-items: center;
		min-width: 1.75rem;
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-acc);
		font: inherit;
		font-weight: 550;
		text-align: start;
		text-decoration: none;
		cursor: pointer;
	}

	.act:hover {
		color: var(--color-ink);
	}

	.act:disabled {
		color: var(--color-dim);
		cursor: default;
	}

	.act :global(.mongol) {
		--leading: 1.3;
		font-size: 1.1875rem;
		font-weight: 400;
	}
</style>
