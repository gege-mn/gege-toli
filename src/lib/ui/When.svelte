<script lang="ts">
	// A moment: its day in the page's language, and with `time` its time of day
	// in Ulaanbaatar (`2026.11.28 17:05`). The machine-readable time is always
	// there for whoever needs it.
	import { day, moment } from './format.ts';
	import Text from './Text.svelte';

	type Props = {
		/** An ISO time, or a `YYYY-MM-DD` day. */
		at: string;
		/** Shows the time of day as well. */
		time?: boolean;
		class?: string;
	};

	let { at, time = false, class: className }: Props = $props();
</script>

<time class={['when', 'figure', className]} datetime={at}>
	<Text of={time ? moment(at) : day(at)} />
</time>
