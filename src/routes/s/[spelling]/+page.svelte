<script lang="ts">
	// A spelling that names several entries: words that are written alike, each
	// its own entry. The visitor picks the one they meant.
	import { m } from '#lib/paraglide/messages.js';
	import { classify } from '#lib/search/fold.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import EntryItem from '#lib/ui/EntryItem.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const bichig = $derived(classify(data.spelling) === 'bichig');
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
			{#if bichig}
				<Bichig text={data.spelling} size="xl" />
			{:else}
				<span lang={classify(data.spelling) === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn'}>
					{data.spelling}
				</span>
			{/if}
		</p>
		<p class="hint"><Text of={m.spelling_whichHint} /></p>
	</header>
	<ul class="entries">
		{#each data.hits as hit (hit.id)}
			<li><EntryItem entry={hit} size="lg" /></li>
		{/each}
	</ul>
</div>

<style>
	h1,
	p {
		margin: 0;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.spelling {
		color: var(--color-acc);
	}

	.hint {
		color: var(--color-dim);
	}

	.h {
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
		max-width: 52rem;
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
	}

	.h .spelling {
		font-size: var(--text-xl);
		font-weight: 600;
	}

	.h .entries {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.75rem;
	}

	/* In columns: the question, the spelling, then the entries side by side. */
	.v {
		display: flex;
		align-items: stretch;
		gap: clamp(2rem, 5vw, 3.5rem);
		height: 100%;
	}

	.v .head {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1.25rem;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .hint {
		font-size: 1.125rem;
	}

	.v h1 :global(.mongol),
	.v .hint :global(.mongol) {
		--leading: 1.3;
		max-height: calc(100dvh - 4rem);
	}

	.v .spelling span[lang] {
		writing-mode: vertical-lr;
		font-size: 1.5rem;
	}

	.v .entries {
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		gap: 0.75rem;
		height: 100%;
		writing-mode: vertical-lr;
	}

	.v .entries li {
		width: 18rem;
		writing-mode: horizontal-tb;
	}
</style>
