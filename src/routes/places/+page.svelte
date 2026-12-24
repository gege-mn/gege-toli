<script lang="ts">
	// Places: the capital and the aimags, whose own pages list their districts and soums, then
	// towns, mountains, rivers and lakes.
	import { m } from '#lib/paraglide/messages.js';
	import Parts from '#lib/shelf/Parts.svelte';
	import Rack from '#lib/shelf/Rack.svelte';
	import { getLocale, isBichig, SPOKEN } from '#lib/shell/locale.ts';
	import type { EntrySummary } from '#lib/ui/entry.ts';
	import { nameLabel } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const across = isBichig(locale) ? SPOKEN : locale;
	const word = (entry: EntrySummary) => ({
		id: entry.id,
		bichig: entry.bichig,
		caption: entry.cyrillic[0],
		under: locale === 'en' ? entry.en : undefined
	});
	const holds = (entry: EntrySummary, count: number) =>
		(entry.names?.includes('capital') ? m.places_districts : m.places_soums)(
			{ count },
			{ locale: across }
		);
</script>

<Seo
	title={spoken(m.part_places)}
	bgTitle={m.part_places}
	description={m.seo_places()}
	path="/places"
/>

<Page title={m.part_places}>
	{#snippet head()}
		<Parts
			label={m.part_places}
			parts={[
				{ id: 'aimags', title: m.places_aimags },
				...data.others.map(({ kind }) => ({ id: kind, title: nameLabel(kind) }))
			]}
		/>
	{/snippet}
	<Part id="aimags" title={m.places_aimags}>
		<Rack
			words={data.aimags.map(({ entry, count }) => ({
				...word(entry),
				under: count > 0 ? holds(entry, count) : undefined
			}))}
		/>
	</Part>
	{#each data.others as { kind, entries } (kind)}
		<Part id={kind} title={nameLabel(kind)}><Rack words={entries.map(word)} /></Part>
	{/each}
</Page>
