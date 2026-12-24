<script lang="ts">
	// The way on through a list read from its newest: back to the start of it, and to the older.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';

	type Props = { newest?: string; older?: string };

	let { newest, older }: Props = $props();

	const vertical = isVertical();
</script>

{#if newest || older}
	<nav class={[vertical ? 'v' : 'h']} aria-label={spoken(m.pages)}>
		{#if newest}<a href={newest}><Text of={m.ed_newest} /></a>{/if}
		{#if older}<a href={older} rel="next"><Text of={m.ed_older} /></a>{/if}
	</nav>
{/if}

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-weight: 550;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.v a {
		align-items: flex-start;
		min-width: 2.75rem;
		font-size: 1.1875rem;
		font-weight: 400;
	}

	.v a :global(.mongol) {
		--leading: 1.3;
	}
</style>
