<script lang="ts">
	// The countries of the world by their short names; each leads to its entry, which has the full
	// one.
	import { m } from '#lib/paraglide/messages.js';
	import Index from '#lib/shelf/Index.svelte';
	import { lettered } from '#lib/shelf/letters.ts';
	import Rack from '#lib/shelf/Rack.svelte';
	import { getLocale } from '#lib/shell/locale.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const english = getLocale() === 'en';
	const list = $derived(
		lettered(
			data.countries.map(({ entry, official, en }) => ({
				id: entry.id,
				bichig: entry.bichig,
				caption: entry.cyrillic[0],
				under: (english ? en : official?.cyrillic[0]) ?? undefined
			}))
		)
	);
</script>

<Seo
	title={spoken(m.part_countries)}
	bgTitle={m.part_countries}
	description={m.seo_countries()}
	path="/countries"
/>

<Page title={m.part_countries}>
	{#snippet head()}<Index label={m.names_letters} letters={list.letters} />{/snippet}
	<Rack words={list.words} columns={3} />
</Page>
