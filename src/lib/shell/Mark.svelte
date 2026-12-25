<script lang="ts">
	// The site's mark: a shape and no word, so it is the same beside every script. In the colour
	// of what it stands in.
	import { MARK, MARK_SIDE } from './mark.ts';

	type Props = { size?: string };

	let { size = '2.25rem' }: Props = $props();
</script>

<svg
	viewBox="0 0 {MARK_SIDE} {MARK_SIDE}"
	style:width={size}
	style:height={size}
	aria-hidden="true"
>
	<path fill="currentColor" d={MARK} />
</svg>

<style>
	svg {
		display: block;
		flex: none;
	}
</style>
