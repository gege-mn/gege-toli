<script lang="ts">
	import '@gege-mn/vertical-ui/vertical-ui.css';
	import './layout.css';
	import { onMount } from 'svelte';
	import { applySpine } from '@gege-mn/vertical-ui';
	import { dev } from '$app/env';
	import HorizontalShell from '#lib/shell/HorizontalShell.svelte';
	import LanguageOffer from '#lib/shell/LanguageOffer.svelte';
	import { getLocale, isBichig, isVertical } from '#lib/shell/locale.ts';
	import VerticalShell from '#lib/shell/VerticalShell.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// The language is the address's, and only a full load changes it.
	const locale = getLocale();

	// Measures where the face's spine sits in a column, for the labels that
	// stand in the middle of a box (`centred()`); layout.css seeds the value.
	onMount(() => {
		if (!isBichig(locale)) return;
		void document.fonts.ready.then(() =>
			applySpine(document.documentElement, '"Noto Sans Mongolian"')
		);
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
	<LanguageOffer />
{:else}
	<HorizontalShell user={data.user}>{@render children()}</HorizontalShell>
{/if}
