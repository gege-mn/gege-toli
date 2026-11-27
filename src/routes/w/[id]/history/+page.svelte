<script lang="ts">
	// Every event of an entry, newest first, each with what it changed from the
	// state before it, who did it and why, and its place in the hash chain.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EntryCard from '#lib/ui/EntryCard.svelte';
	import EventCard from '#lib/ui/EventCard.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
</script>

<Seo
	title={m.seo_historyTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_historyDescription({ cyrillic: headword })}
	path="/w/{word.id}/history"
/>

<div class={['history', vertical ? 'v' : 'h']}>
	<header class="top">
		<a class="back" href={localize(`/w/${word.id}`)}><Text of={m.history_back} /></a>
		<h1><Text of={m.history_title} /></h1>
		<p class="lead"><Text of={m.history_lead} /></p>
		<EntryCard
			entry={{
				id: word.id,
				bichig: word.bichig,
				roman: word.roman,
				cyrillic: word.cyrillic,
				status: word.status
			}}
		/>
	</header>

	{#if data.events.length === 0}
		<EmptyState title={m.changes_emptyTitle} />
	{:else}
		<ol class="events">
			{#each data.events as event (event.id)}
				<EventCard {event} people={data.people} entries={data.entries} />
			{/each}
		</ol>
	{/if}
</div>

<style>
	h1,
	p,
	ol {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.back {
		color: var(--color-acc);
		font-size: 0.9375rem;
		text-decoration: none;
	}

	.back:hover {
		text-decoration: underline;
	}

	.lead {
		color: var(--color-dim);
	}

	/* Across: the title and the entry, then the events down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		max-width: 52rem;
	}

	.h .top {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .events {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	/* In columns: the title, the entry, then each event a card, left to right,
	   the newest first. */
	.v {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .top {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1rem;
		height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .back,
	.v .lead {
		max-height: 100%;
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}

	.v .events {
		display: flex;
		gap: 1rem;
		height: 100%;
	}
</style>
