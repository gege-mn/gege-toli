<script lang="ts">
	// The story of an entry, the newest first, in the frame of the entry's own page: what was done
	// to it, by whom and when, and under each the entry as it was left.
	import WordPage from '#lib/entry/WordPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList from '#lib/ui/EventList.svelte';
	import { listed } from '#lib/ui/events.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
	const events = $derived(
		data.events.map((e) => ({ ...listed(e, data.people, data.entries), state: e.state }))
	);
</script>

<Seo
	title={m.seo_historyTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_historyDescription({ cyrillic: headword })}
	bgTitle={m.history_title}
	bgDescription={m.history_lead}
	path="/w/{word.id}/history"
/>

<WordPage {data} tab="history">
	{#if events.length === 0}
		<EmptyState title={m.changes_emptyTitle} />
	{:else}
		<EventList
			{events}
			label={m.history_title}
			level={3}
			about={word}
			people={data.people}
			entries={data.entries}
		/>
	{/if}
</WordPage>
