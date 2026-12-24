<script lang="ts">
	// Abbreviations, each with what it is short for, in full in the script.
	import { m } from '#lib/paraglide/messages.js';
	import Index from '#lib/shelf/Index.svelte';
	import { lettered } from '#lib/shelf/letters.ts';
	import Rack from '#lib/shelf/Rack.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const list = $derived(
		lettered(
			data.abbreviations.map(({ short, entry }) => ({
				id: entry.id,
				bichig: entry.bichig,
				caption: short,
				under: entry.cyrillic[0]
			}))
		)
	);
</script>

<Seo
	title={spoken(m.part_abbreviations)}
	bgTitle={m.part_abbreviations}
	description={m.seo_abbreviations()}
	path="/abbreviations"
/>

<Page title={m.part_abbreviations}>
	{#snippet head()}<Index label={m.names_letters} letters={list.letters} />{/snippet}
	<Rack words={list.words} columns={4} />
</Page>
