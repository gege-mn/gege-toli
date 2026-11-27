<script lang="ts">
	// The site's mark: a column of the script on a tile, its spine with three
	// teeth and a tail. A shape, not a word, so it reads in every language.
	type Props = { size?: number | string; class?: string };

	let { size = 32, class: className }: Props = $props();

	const dimension = $derived(typeof size === 'number' ? `${size}px` : size);
</script>

<svg
	class={['mark', className]}
	style:width={dimension}
	style:height={dimension}
	viewBox="0 0 32 32"
	aria-hidden="true"
	focusable="false"
>
	<rect width="32" height="32" rx="9" fill="var(--mark-tile, var(--color-acc-fill))" />
	<path
		d="M17 6.5v17.5c0 1.9-1.3 2.9-3.4 2.6M17 10.5h-4.5M17 15.5h-4.5M17 20.5h-3"
		fill="none"
		stroke="var(--mark-ink, var(--color-on-acc))"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
</svg>

<style>
	.mark {
		display: block;
		flex: none;
	}
</style>
