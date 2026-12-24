<script lang="ts">
	// People's names: those most people bear, or all that begin with a letter, the most borne
	// first, each with how many bear it.
	import { m } from '#lib/paraglide/messages.js';
	import Index from '#lib/shelf/Index.svelte';
	import Rack from '#lib/shelf/Rack.svelte';
	import { getLocale, isBichig, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Button from '#lib/ui/Button.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const across = isBichig() ? SPOKEN : getLocale();
	const address = (letter: string, from?: number) =>
		localize(`/names?letter=${encodeURIComponent(letter)}${from ? `&from=${from}` : ''}`);
</script>

<Seo
	title={data.letter ? `${data.letter} · ${spoken(m.part_names)}` : spoken(m.part_names)}
	bgTitle={m.part_names}
	description={m.seo_names()}
	path={data.letter ? `/names?letter=${encodeURIComponent(data.letter)}` : '/names'}
/>

<Page title={m.part_names}>
	{#snippet head()}
		<Index
			label={m.names_letters}
			letters={data.letters.map((letter) => ({
				letter,
				href: address(letter),
				current: letter === data.letter
			}))}
		/>
	{/snippet}
	<Rack
		words={data.names.map((name) => ({
			id: name.id,
			bichig: name.bichig,
			caption: name.cyrillic[0],
			under: name.bearers
				? m.entry_bearers({ count: formatCount(name.bearers) }, { locale: across })
				: undefined
		}))}
	/>
	{#if data.letter && data.next}
		<div><Button label={m.next} href={address(data.letter, data.next)} rel="next" /></div>
	{/if}
</Page>
