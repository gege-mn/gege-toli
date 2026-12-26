<script lang="ts">
	// An entry: the word, large, with what it is and what it means beside it, and at the foot of
	// the window the shelf it stands on. A rejected spelling shows the right one after it, and the
	// way to it comes first. What few look for waits under one line.
	import { STATUS_TERMS } from '#lib/content/glossary.ts';
	import Alike from '#lib/entry/Alike.svelte';
	import Details from '#lib/entry/Details.svelte';
	import Entry from '#lib/entry/Entry.svelte';
	import { listPath } from '#lib/editorial/paths.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Row from '#lib/shelf/Row.svelte';
	import Shelf from '#lib/shelf/Shelf.svelte';
	import { atLeast } from '#lib/session.ts';
	import { getLocale, isBichig, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
	import { wordCard } from '#lib/ui/card.ts';
	import Copy from '#lib/ui/Copy.svelte';
	import { nameText, namesLabel, termMeaning } from '#lib/ui/format.ts';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { capital } from '#lib/ui/words.ts';
	import type { Names } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const locale = getLocale();
	const ORIGIN = $derived(siteOrigin());
	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
	const rejected = $derived(word.status === 'rejected');
	const permanent = $derived(`${ORIGIN}/w/${word.id}`);
	// The spelling a rejected entry was replaced by, at the end of the chain.
	const right = $derived(rejected ? (data.onward ?? data.replacement) : null);

	interface Other {
		id: number;
		bichig: string;
		cyrillic: string[];
		names?: Names[];
		gist?: string;
	}
	const column = (other: Other) => ({
		id: other.id,
		bichig: other.bichig,
		caption: other.cyrillic[0],
		under: other.gist ?? (other.names && nameText(other.names[0]))
	});
	const plain = (other: Other) => ({ ...column(other), under: undefined });

	const alike = $derived([...data.alike, ...data.homographs].map(column));

	/** An editor changes an entry at once, where others suggest a change to it. */
	const editor = $derived(!!data.user && atLeast(data.user.role, 'editor'));
	/** The review queue open at this entry, to be confirmed there with the ones after it. */
	const queue = $derived(
		data.needsSplit
			? listPath('/review', { tab: 'split', before: word.id + 1 })
			: listPath('/review', { tab: 'unchecked', at: word.id })
	);
</script>

<Seo
	title={m.seo_wordTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_wordDescription({ cyrillic: headword, roman: word.roman })}
	bgTitle={word.bichig}
	image={rejected
		? undefined
		: {
				path: wordCard(word.id, data.updatedAt),
				alt: `${headword} · ${m.siteName({}, { locale: isBichig(locale) ? SPOKEN : locale })}`
			}}
	path="/w/{word.id}"
	type="article"
	data={{
		'@type': 'DefinedTerm',
		'@id': permanent,
		name: headword,
		alternateName: [...word.cyrillic.slice(1), ...(word.short ?? []), word.roman],
		termCode: String(word.id),
		// Never a meaning: those are under another licence than the one said here.
		description: termMeaning(STATUS_TERMS[word.status], locale === 'en' ? 'en' : 'mn-MN'),
		// The term is Mongolian in Cyrillic; the description is in the page's language.
		inLanguage: isBichig(locale)
			? ['mn-Mong', 'mn-Cyrl']
			: locale === 'en'
				? ['mn-Cyrl', 'en']
				: 'mn-Cyrl',
		url: ORIGIN + localize(`/w/${word.id}`),
		license: DATA_LICENCE.href,
		inDefinedTermSet: {
			'@type': 'DefinedTermSet',
			name: m.siteName({}, { locale: SPOKEN }),
			alternateName: 'Gege Toli',
			url: ORIGIN
		}
	}}
/>

<Entry
	{word}
	definitions={data.definitions}
	places={data.places}
	over={rejected ? m.word_saidRejected : undefined}
>
	{#snippet acts()}
		{#if right}
			<a class="go" href={localize(`/w/${right.id}`)}><Text of={m.word_goRight} /></a>
		{:else}
			<Copy text={word.bichig} what={m.word_copyBichig} />
		{/if}
		{#if editor}
			{#if word.status === 'unchecked'}
				<a href={localize(queue)}><Text of={m.word_check} /></a>
			{/if}
			<a href={localize(`/admin/entry/${word.id}`)}><Text of={m.admin_editTitle} /></a>
		{:else if !right}
			<a href={localize(`/w/${word.id}/suggest`)}><Text of={m.word_suggest} /></a>
		{/if}
	{/snippet}

	{#snippet more()}
		{#if right}
			<Part title={m.word_rightOne} small><Row words={[plain(right)]} /></Part>
		{/if}
		{#if data.variants.length > 0}
			<Part title={m.entry_variants} small><Row words={data.variants.map(plain)} /></Part>
		{/if}
		{#if data.sameCountry.length > 0}
			<Part title={m.entry_sameCountry} small>
				<Row words={data.sameCountry.map(plain)} columns={3} />
			</Part>
		{/if}
		{#if alike.length > 0}
			<Part title={m.word_homographs} small><Alike words={alike} bichig={word.bichig} /></Part>
		{/if}
		{#each data.inside as { name, entries } (name)}
			<Part title={capital(namesLabel(name))} small><Row words={entries.map(plain)} /></Part>
		{/each}
		<Details
			{word}
			user={data.user}
			people={data.people}
			replaces={data.replaces}
			waiting={data.waiting}
		/>
	{/snippet}
</Entry>

{#if data.shelf}<div class="standing"><Shelf shelf={data.shelf} current={word.id} /></div>{/if}

<style>
	.go {
		color: var(--color-acc) !important;
	}

	/* In sight at the foot of the window however long the entry is; in a short window or on a
	   phone it waits at the entry's end. */
	@media (width >= 48rem) and (height >= 48rem) {
		.standing {
			position: sticky;
			bottom: 0;
			z-index: 10;
		}
	}
</style>
