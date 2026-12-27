<script lang="ts">
	import '@gege-mn/vertical-ui/vertical-ui.css';
	import './layout.css';
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { getLocale, isBichig } from '#lib/shell/locale.ts';
	import Shell from '#lib/shell/Shell.svelte';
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

<Shell user={data.user} waiting={data.waiting}>{@render children()}</Shell>
