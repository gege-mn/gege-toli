<script lang="ts">
	// The bodies of the Mongolian state: the parliament, ministries, agencies, courts.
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
			data.bodies.map((body) => ({
				id: body.id,
				bichig: body.bichig,
				caption: body.cyrillic[0],
				under: english ? body.en : body.short?.[0]
			}))
		)
	);
</script>

<Seo
	title={spoken(m.part_bodies)}
	bgTitle={m.part_bodies}
	description={m.seo_bodies()}
	path="/bodies"
/>

<Page title={m.part_bodies}>
	{#snippet head()}<Index label={m.names_letters} letters={list.letters} />{/snippet}
	<Rack words={list.words} columns={4} />
</Page>
