<script lang="ts">
	// What an admin part says when it holds nothing: one quiet line, not a
	// framed empty state, since an editor reads past it on the way to what is
	// there.
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Props = { text: Label; more?: Label; icon?: IconName };

	let { text, more, icon = 'done' }: Props = $props();

	const vertical = isVertical();
</script>

<p class={['none', vertical && 'v']}>
	<Icon name={icon} size={16} />
	<Text of={text} />
	{#if more}<Text of={more} class="more" />{/if}
</p>

<style>
	.none {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.5rem;
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.none :global(.more) {
		flex-basis: 100%;
	}

	.v {
		flex-direction: column;
		flex-wrap: nowrap;
		max-height: 100%;
		font-size: 1rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}
</style>
