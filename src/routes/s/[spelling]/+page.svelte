<script lang="ts">
	// A spelling that names several entries: words that are written alike, each
	// its own entry. The question, the spelling as it was asked, how many words
	// it names, and the words on a panel, as the search lists them.
	import { m } from '#lib/paraglide/messages.js';
	import { classify } from '#lib/search/fold.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import EntryItem from '#lib/ui/EntryItem.svelte';
	import EntryList from '#lib/ui/EntryList.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const script = $derived(classify(data.spelling));
</script>

<Seo
	title={`${data.spelling} · ${m.seoSpellingTitle()}`}
	path={`/s/${encodeURIComponent(data.spelling)}`}
	index={false}
/>

<div class={['which', vertical ? 'v' : 'h']}>
	<header class="head">
		<h1><Text of={m.spelling_which} /></h1>
		<p class="spelling">
			{#if script === 'bichig'}
				<Bichig text={data.spelling} size="xl" />
			{:else}
				<span class="typed" lang={script === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn'}>
					{data.spelling}
				</span>
			{/if}
		</p>
		<p class="hint">
			<Text of={say(m.spelling_whichHint, { count: formatCount(data.hits.length) })} />
		</p>
	</header>
	<EntryList label={m.spelling_which}>
		{#each data.hits as hit (hit.id)}
			<EntryItem entry={hit} />
		{/each}
	</EntryList>
</div>

<style>
	h1,
	p {
		margin: 0;
	}

	.spelling {
		color: var(--color-ink);
	}

	.typed {
		font-weight: 600;
	}

	.hint {
		color: var(--color-dim);
	}

	.h {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	.h .spelling {
		font-size: var(--text-2xl);
	}

	.h .hint {
		font-size: 1.0625rem;
	}

	/* In columns: the question, the spelling, how many, then the words. */
	.v {
		display: flex;
		align-items: stretch;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v .head {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1rem;
		max-height: 100%;
		padding-top: 0.25rem;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(3.4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .hint {
		font-size: 1.0625rem;
	}

	.v h1 :global(.mongol),
	.v .hint :global(.mongol) {
		--leading: 1.3;
		max-height: var(--room);
	}

	/* The spelling as typed is data: Cyrillic or Latin lies in its own column. */
	.v .typed {
		font-size: 1.5rem;
		white-space: nowrap;
		writing-mode: vertical-lr;
	}
</style>
