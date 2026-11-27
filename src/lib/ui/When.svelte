<script lang="ts">
	// A moment: its day in the page's language and, across, its time in UTC.
	// The machine-readable time is always there for whoever needs it.
	import { isVertical } from '#lib/shell/locale.ts';
	import { clock, day } from './format.ts';
	import Text from './Text.svelte';

	type Props = {
		/** An ISO time, or a `YYYY-MM-DD` day. */
		at: string;
		/** Shows the time of day as well (across only). */
		time?: boolean;
		class?: string;
	};

	let { at, time = false, class: className }: Props = $props();

	const vertical = isVertical();
	const withTime = $derived(time && at.length > 10 && !vertical);
</script>

<time class={['when', className]} datetime={at}>
	<Text of={day(at)} />{#if withTime}<span class="clock">{clock(at)}</span>{/if}
</time>

<style>
	.when {
		font-variant-numeric: tabular-nums;
	}

	.clock {
		margin-left: 0.5em;
		color: var(--color-dim);
	}
</style>
