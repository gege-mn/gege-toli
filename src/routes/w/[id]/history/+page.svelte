<script lang="ts">
	// The story of an entry, the newest first: what was done to it, by whom and when, and under
	// each the entry as it was left.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList from '#lib/ui/EventList.svelte';
	import { listed } from '#lib/ui/events.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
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

<Page title={vertical ? { text: word.bichig, twin: headword } : headword} lead={m.history_title}>
	{#snippet head()}
		<a class="back" href={localize(`/w/${word.id}`)}><Text of={m.history_back} /></a>
	{/snippet}

	{#if events.length === 0}
		<EmptyState title={m.changes_emptyTitle} />
	{:else}
		<EventList
			{events}
			label={m.history_title}
			level={2}
			about={word}
			people={data.people}
			entries={data.entries}
		/>
	{/if}
</Page>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-weight: 550;
		text-decoration: none;
	}

	.back:hover {
		color: var(--color-ink);
	}

	.back :global(.mongol) {
		--leading: 1.3;
		font-size: 1.1875rem;
	}
</style>
