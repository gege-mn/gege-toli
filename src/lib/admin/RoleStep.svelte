<script lang="ts">
	// From one role to another, in words.
	import type { Role } from '#lib/session.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import { roleLabel } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';

	type Props = { from: Role; to: Role };

	let { from, to }: Props = $props();

	const vertical = isVertical();
</script>

<span class={['step', vertical && 'v']}>
	<Text of={roleLabel(from)} />
	<Icon name={vertical ? 'arrow-down' : 'arrow-right'} size={16} />
	<Text of={roleLabel(to)} />
</span>

<style>
	.step {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		white-space: nowrap;
	}

	.step :global(svg) {
		color: var(--color-dim);
	}

	.v {
		flex-direction: column;
	}
</style>
