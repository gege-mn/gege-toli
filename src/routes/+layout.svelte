<script lang="ts">
	import '@gege-mn/vertical-ui/vertical-ui.css';
	import './layout.css';
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import HorizontalShell from '#lib/shell/HorizontalShell.svelte';
	import { getLocale, isBichig, isVertical } from '#lib/shell/locale.ts';
	import VerticalShell from '#lib/shell/VerticalShell.svelte';
	import { measureSpine } from '#lib/ui/spine.ts';
	import { guardSubmits, landOnArrival } from '#lib/ui/submit.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// The language is the address's, and only a full load changes it.
	const locale = getLocale();

	// Measures where the face's spine sits in a column, for the labels that
	// stand in the middle of a box (`centred()`); layout.css seeds the value.
	onMount(() => {
		if (!isBichig(locale)) return;
		void document.fonts.ready.then(measureSpine);
	});

	onMount(guardSubmits);

	// A form the browser itself sent comes back as a whole page.
	afterNavigate(({ type }) => {
		if (type !== 'enter') return;
		void landOnArrival(page.form === null ? null : page.status >= 400 ? 'failed' : 'done');
	});

	// `?spines` in development draws each bichig column's spine, to check by eye.
	onMount(() => {
		if (!dev || !new URLSearchParams(location.search).has('spines')) return;
		let stop: (() => void) | undefined;
		void import('@gege-mn/vertical-ui/debug').then((debug) => (stop = debug.showSpines()));
		return () => stop?.();
	});
</script>

{#if isVertical(locale)}
	<VerticalShell user={data.user}>{@render children()}</VerticalShell>
{:else}
	<HorizontalShell user={data.user}>{@render children()}</HorizontalShell>
{/if}
