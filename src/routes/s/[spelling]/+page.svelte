<script lang="ts">
	// A spelling that names several entries: words that are written alike, each
	// its own entry. The spelling is the page's title, in the script it was
	// asked in and in bichig (on the bichig site bichig first, what was typed
	// beside it as a caption), how many words it names under it, and the words
	// on a panel, as the search lists them, side by side when they are few.
	import { m } from '#lib/paraglide/messages.js';
	import { classify } from '#lib/search/fold.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import EntryItem from '#lib/ui/EntryItem.svelte';
	import EntryList from '#lib/ui/EntryList.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const script = $derived(classify(data.spelling));
	// The bichig the spelling stands for: itself, or the ways its words are
	// written, leaving out a spelling rejected for another.
	const live = $derived(data.hits.filter((h) => h.status !== 'rejected'));
	const forms = $derived(
		script === 'bichig'
			? [data.spelling]
			: [...new Set((live.length > 0 ? live : data.hits).map((h) => h.bichig))]
	);
	// Typed in Cyrillic or Latin: what was typed, kept beside the script.
	const typed = $derived(script === 'bichig' ? null : data.spelling);
	const typedLang = $derived(script === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn');
	// Read out for a title in script: the words it names, in Cyrillic.
	const spoken = $derived([...new Set(data.hits.map((h) => h.cyrillic[0] ?? h.roman))].join(', '));
	const longest = $derived(Math.max(...forms.map(letterLength)));
	const hint = $derived(say(m.spelling_whichHint, { count: formatCount(data.hits.length) }));
</script>

<Seo
	title={`${data.spelling} · ${m.seoSpellingTitle()}`}
	bgTitle={forms.join(' ')}
	path={`/s/${encodeURIComponent(data.spelling)}`}
	index={false}
/>

{#snippet glyphs()}
	<span class="forms" aria-hidden="true" style:--length={longest}>
		{#each forms as form (form)}
			<Bichig text={form} size="var(--glyph)" />
		{/each}
	</span>
{/snippet}

<div class={['which', vertical ? 'v' : 'h']}>
	<header class="head">
		{#if vertical}
			<h1>
				{@render glyphs()}
				<span class="vh" lang={typed ? typedLang : 'mn-Cyrl'}>{typed ?? spoken}</span>
			</h1>
			{#if typed}<p class="typed" lang={typedLang} aria-hidden="true">{typed}</p>{/if}
		{:else}
			<div class="title">
				{#if typed}
					<h1 lang={typedLang}>{typed}</h1>
					{@render glyphs()}
				{:else}
					<h1>
						{@render glyphs()}
						<span class="vh" lang="mn-Cyrl">{spoken}</span>
					</h1>
				{/if}
			</div>
		{/if}
		<p class="hint"><Text of={hint} /></p>
	</header>
	<EntryList label={hint}>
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

	h1 {
		color: var(--color-ink);
	}

	.forms {
		display: inline-flex;
		flex: none;
		gap: 0.5em;
		color: var(--color-ink);
	}

	.forms :global(.bichig) {
		line-height: 1;
	}

	.hint {
		color: var(--color-dim);
	}

	/* ---------- across ---------- */

	.h {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding-top: clamp(0.5rem, 2vw, 1.5rem);
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	/* The spelling as typed, large, with the script it stands for beside it. */
	.h .title {
		display: flex;
		align-items: flex-start;
		gap: 2rem;
	}

	.h h1 {
		font-size: clamp(2.25rem, 5vw, 3.5rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.05;
		overflow-wrap: anywhere;
	}

	.h .forms {
		--glyph: clamp(1.5rem, calc(5.5rem / var(--length)), 2.5rem);
	}

	.h .hint {
		font-size: 1.125rem;
	}

	/* Few words share the panel's width between them. */
	.h :global(.entry-list ul) {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
	}

	/* ---------- in columns ---------- */

	/* From the left: the spelling in script, what was typed beside it, how
	   many words it names, then the words. */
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

	.v .forms {
		--glyph: clamp(2rem, calc((var(--room) - 2rem) / var(--length)), 3.5rem);
		flex-direction: row;
		max-height: var(--room);
	}

	/* What was typed is data: Cyrillic or Latin lies in its own column. */
	.v .typed {
		color: var(--color-dim);
		font-size: 1.25rem;
		font-weight: 600;
		white-space: nowrap;
		writing-mode: vertical-lr;
	}

	.v .hint {
		font-size: 1.0625rem;
	}

	.v .hint :global(.mongol) {
		--leading: 1.3;
		max-height: var(--room);
	}

	/* A phone: the first of the words stands on the first screen. */
	@media (width < 40rem) {
		.v {
			gap: 0.75rem;
		}

		.v .head {
			gap: 0.375rem;
		}

		.v .forms {
			--glyph: clamp(1.5rem, calc((var(--room) - 2rem) / var(--length)), 2.25rem);
			gap: 0.125em;
		}

		.v .typed {
			font-size: 1.0625rem;
		}
	}
</style>
