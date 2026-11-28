<script lang="ts">
	// The head of an editorial page: its title, what it is for, and what follows it (a button),
	// at titem's sizes through ToolHead. The bichig site has no Cyrillic gloss here: every word
	// on it is bichig.
	import type { Snippet } from 'svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import type { Message } from '#lib/ui/words.ts';

	type Props = { title: Message; lead?: Message; after?: Snippet };

	let { title, lead, after }: Props = $props();
</script>

<ToolHead heading={title} about={lead}>
	{#if after}<div class="after">{@render after()}</div>{/if}
</ToolHead>

<style>
	.after {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding-top: 0.5rem;
	}

	:global([data-mode='vertical']) .after {
		flex-direction: column;
		padding: 0 0 0 0.5rem;
	}
</style>
