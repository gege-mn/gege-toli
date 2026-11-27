<script lang="ts">
	import { strokes, type IconName } from './icons.ts';

	type Props = {
		name: IconName;
		/** In pixels; or any CSS length. */
		size?: number | string;
		class?: string;
	};

	let { name, size = 20, class: className }: Props = $props();

	const dimension = $derived(typeof size === 'number' ? `${size}px` : size);
</script>

<svg
	class={['icon', className]}
	style:width={dimension}
	style:height={dimension}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.5"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	focusable="false"
>
	{#each strokes(name) as stroke, i (i)}
		<path
			d={stroke.d}
			stroke-dasharray={stroke.dash}
			fill={'fill' in stroke && stroke.fill ? 'currentColor' : undefined}
			fill-opacity={'fill' in stroke && stroke.fill ? 0.16 : undefined}
		/>
	{/each}
</svg>

<style>
	.icon {
		display: block;
		flex: none;
	}
</style>
