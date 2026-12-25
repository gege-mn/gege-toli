<script lang="ts">
	// What a query found, in any script. The words written just as asked stand large, with what
	// they mean; the rest hang on shelves under them. A misspelling asks whether the right word was
	// meant, and rejected spellings come last. The parts of the dictionary that have any are tabs.
	// Never indexed: every query would be a page.
	import { m } from '#lib/paraglide/messages.js';
	import { sortHits } from '#lib/search/results.ts';
	import { MAX_COUNT, MAX_OFFSET } from '#lib/search/sql.ts';
	import type { Hit } from '#lib/server/search.ts';
	import { SETS, type WordSet } from '#lib/sets.ts';
	import Found from '#lib/shelf/Found.svelte';
	import Rack from '#lib/shelf/Rack.svelte';
	import { localize } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Button from '#lib/ui/Button.svelte';
	import { nameText } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Pagination from '#lib/ui/Pagination.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import { say, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const SET: Record<WordSet, Message> = {
		words: m.set_words,
		people: m.set_people,
		places: m.set_places,
		bodies: m.set_bodies,
		others: m.set_others
	};

	const results = $derived(data.results);
	const sorted = $derived(results && sortHits(results.hits));
	const count = (n: number) => (n >= MAX_COUNT ? `${formatCount(MAX_COUNT)}+` : formatCount(n));

	const address = (set: WordSet | null, offset = 0) => {
		const query = {
			q: data.q,
			...(set && { in: set }),
			...(offset > 0 && { offset: String(offset) })
		};
		return localize(`/search?${new URLSearchParams(query)}`);
	};
	// One part of the dictionary has nothing to be told from.
	const tabs = $derived.by(() => {
		const sets = SETS.filter((set) => (data.sets?.[set] ?? 0) > 0);
		if (sets.length < 2) return [];
		return [
			{ href: address(null), label: m.set_all, current: data.set === null },
			...sets.map((set) => ({
				href: address(set),
				label: SET[set],
				count: count(data.sets?.[set] ?? 0),
				current: data.set === set
			}))
		];
	});

	const page = $derived(results ? results.offset / Math.max(1, results.limit) + 1 : 1);
	const pages = $derived(
		results
			? Math.min(
					Math.ceil(results.total / Math.max(1, results.limit)),
					Math.floor(MAX_OFFSET / Math.max(1, results.limit)) + 1
				)
			: 1
	);

	const row = (hit: Hit) => {
		const short = hit.match.field === 'short';
		return {
			id: hit.id,
			bichig: hit.bichig,
			roman: hit.roman,
			caption: short ? hit.match.text : hit.cyrillic[0],
			under: short ? hit.cyrillic[0] : (hit.gist ?? (hit.names && nameText(hit.names[0]))),
			wrong: hit.status === 'rejected'
		};
	};
</script>

<Seo
	title={data.q ? `${data.q} · ${m.seoSearchTitle()}` : m.seoSearchTitle()}
	bgTitle={m.search_title}
	path={data.q ? `/search?q=${encodeURIComponent(data.q)}` : '/search'}
	index={false}
/>

{#if !results || !sorted}
	<Page title={m.search_title} lead={m.search_scripts} />
{:else if results.hits.length === 0}
	<Page title={say(m.search_none, { q: data.q })} lead={m.search_noneHint}>
		<div><Button label={m.search_noneNew} href={localize('/new')} variant="primary" /></div>
		{#if data.near}
			<Part title={say(m.search_nearHint, { q: data.near.q })} small>
				<Rack words={data.near.hits.map(row)} />
			</Part>
		{/if}
	</Page>
{:else}
	<Page title={say(m.search_found, { count: count(results.total) })} quiet>
		{#snippet head()}
			{#if tabs.length > 0}<TabLinks label={m.part_all} {tabs} />{/if}
		{/snippet}
		{#if sorted.meant.length > 0}
			<Part title={m.search_didYouMean} small><Found words={sorted.meant.map(row)} /></Part>
		{/if}
		{#if sorted.exact.length > 0}<Found words={sorted.exact.map(row)} />{/if}
		{#if sorted.others.length > 0}<Rack words={sorted.others.map(row)} />{/if}
		{#if sorted.rejected.length > 0}
			<Part title={m.search_groupRejected} small><Rack words={sorted.rejected.map(row)} /></Part>
		{/if}
		<Pagination {page} {pages} href={(n) => address(data.set, (n - 1) * results.limit)} />
	</Page>
{/if}
