<script lang="ts">
	// The names of one kind of thing, with the other kinds of its group beside it: rivers, and with
	// them lakes and seas. Under a name stands what tells it from others: where a place lies, what
	// it is called in English, how many people bear it. A long list is opened at a letter.
	import { m } from '#lib/paraglide/messages.js';
	import type { Named } from '#lib/server/lists.ts';
	import Index from '#lib/shelf/Index.svelte';
	import { lettered } from '#lib/shelf/letters.ts';
	import Rack from '#lib/shelf/Rack.svelte';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Button from '#lib/ui/Button.svelte';
	import { groupLabel, namesLabel } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import { capital, spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const across = isBichig(locale) ? SPOKEN : locale;
	const title = $derived(capital(namesLabel(data.of)));
	const path = $derived(`/names/${data.of}`);
	const address = (letter: string, from?: number) =>
		localize(`${path}?letter=${encodeURIComponent(letter)}${from ? `&from=${from}` : ''}`);
	/** Bodies and the like are phrases, which take a wider column. */
	const columns = $derived(
		data.group === 'bodies' ? 4 : data.group === 'countries' || data.group === 'culture' ? 3 : 2
	);

	const under = ({ entry, official, places, holds, bearers }: Named & { bearers?: number }) => {
		if (bearers) return m.entry_bearers({ count: formatCount(bearers) }, { locale: across });
		if (holds)
			return (data.of === 'capital' ? m.places_districts : m.places_soums)(
				{ count: holds },
				{ locale: across }
			);
		if (locale === 'en' && entry.en) return entry.en;
		return official?.cyrillic[0] ?? places?.join(', ') ?? entry.short?.[0];
	};
	const list = $derived(
		lettered(
			data.names.map((name) => ({
				id: name.entry.id,
				bichig: name.entry.bichig,
				caption: name.entry.cyrillic[0],
				under: under(name)
			}))
		)
	);
	const letters = $derived(
		data.letter === null && data.of !== 'person'
			? list.letters
			: data.letters.map((letter) => ({
					letter,
					href: address(letter),
					current: letter === data.letter
				}))
	);
	const vertical = isVertical();
	/** A list seen at a glance needs no letters to open it at. */
	const indexed = $derived(data.letter !== null || data.names.length > 60);
</script>

<Seo
	title={data.letter ? `${data.letter} · ${spoken(title)}` : spoken(title)}
	bgTitle={title}
	description={m.seo_named({ what: spoken(title), count: formatCount(data.count) })}
	path={data.letter ? `${path}?letter=${encodeURIComponent(data.letter)}` : path}
/>

{#snippet beside()}
	{#if data.beside.length > 1}
		<TabLinks
			label={groupLabel(data.group)}
			tabs={data.beside.map(({ name, count }) => ({
				href: localize(`/names/${name}`),
				label: capital(namesLabel(name)),
				count,
				current: name === data.of
			}))}
		/>
	{/if}
{/snippet}

<Page {title}>
	{#snippet head()}
		{#if !vertical}{@render beside()}{/if}
		{#if indexed}<Index label={m.names_letters} {letters} />{/if}
	{/snippet}
	{#if vertical}{@render beside()}{/if}
	<Rack words={list.words} {columns} />
	{#if data.letter && data.next}
		<div><Button label={m.next} href={address(data.letter, data.next)} rel="next" /></div>
	{/if}
</Page>
