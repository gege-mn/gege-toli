<script lang="ts">
	// An entry's words, as a form or a diff starts from: the bichig, the Cyrillic spellings (the
	// headword first), kind, part of speech, misspellings and unstable н, with its status when it
	// has one; the bichig leads to the entry when it has a number. Across, a list down the card;
	// in the bichig site, label and value side by side, column after column.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import { kindLabel, posLabel } from '#lib/ui/format.ts';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { Status } from '#lib/words.ts';
	import type { Proposal } from './diff.ts';

	type Props = {
		word: Proposal;
		id?: number | null;
		status?: Status | null;
		title?: Label;
		class?: string;
	};

	let { word, id = null, status = null, title, class: className }: Props = $props();

	const vertical = isVertical();
	const headingId = $props.id();
</script>

<section
	class={['entry', vertical ? 'v' : 'h', className]}
	style:--length={letterLength(word.bichig)}
	aria-labelledby={title ? headingId : undefined}
>
	{#if title}<h2 id={headingId} class="title"><Text of={title} /></h2>{/if}
	<div class="head">
		{#if id !== null}
			<a class="word-link" href={localize(`/w/${id}`)}>
				<Bichig text={word.bichig} twin={word.cyrillic[0]} size="var(--glyph)" class="word" />
			</a>
		{:else}
			<Bichig text={word.bichig} twin={word.cyrillic[0]} size="var(--glyph)" class="word" />
		{/if}
		{#if status}<div class="meta"><StatusBadge {status} /></div>{/if}
	</div>
	<dl>
		<div class="item">
			<dt><Text of={m.ed_fieldCyrillic} /></dt>
			<dd class="side">
				<ul class="spellings" lang="mn-Cyrl">
					{#each word.cyrillic as c, i (c)}<li class={[i === 0 && 'headword']}>{c}</li>{/each}
				</ul>
			</dd>
		</div>
		<div class="item">
			<dt><Text of={m.ed_fieldKind} /></dt>
			<dd><Text of={kindLabel(word.kind)} /></dd>
		</div>
		{#if word.pos}
			<div class="item">
				<dt><Text of={m.ed_fieldPos} /></dt>
				<dd><Text of={posLabel(word.pos)} /></dd>
			</div>
		{/if}
		{#if word.misspellings?.length}
			<div class="item">
				<dt><Text of={m.ed_fieldMisspellings} /></dt>
				<dd>
					<ul class="misspellings">
						{#each word.misspellings as s (s.bichig)}
							<li><Bichig text={s.bichig} twin={s.roman} twinLang="mn-Latn" size="md" /></li>
						{/each}
					</ul>
				</dd>
			</div>
		{/if}
		{#if word.unstableN}
			<div class="item">
				<dt><Text of={m.ed_fieldUnstableN} /></dt>
				<dd><Text of={m.ed_yes} /></dd>
			</div>
		{/if}
	</dl>
</section>

<style>
	.entry {
		display: flex;
		gap: 1rem;
		min-width: 0;
	}

	.title {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	.head {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.word-link {
		color: var(--color-ink);
		text-decoration: none;
	}

	.word-link:hover {
		color: var(--color-acc);
	}

	dl {
		display: flex;
		gap: 0.75rem;
		margin: 0;
	}

	.item {
		display: flex;
		gap: 0.25rem 1rem;
	}

	dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	dd {
		margin: 0;
		min-width: 0;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.headword {
		font-weight: 600;
	}

	.misspellings li {
		display: flex;
		padding-inline: 0.1875rem;
		align-items: flex-start;
		gap: 0.375rem;
	}

	/* Across: the word and its number, then the list. */
	.h {
		--glyph: clamp(1.5rem, calc(16rem / var(--length)), 3.5rem);
		flex-direction: column;
	}

	/* The teeth and a final tail sweep left of the column. */
	.h .head {
		padding-left: calc(var(--glyph) * 0.34);
	}

	.h dl {
		flex-direction: column;
	}

	.h .item {
		display: grid;
		grid-template-columns: minmax(7rem, max-content) minmax(0, 1fr);
		align-items: baseline;
	}

	/* In columns: the word, then each label with its value beside it. */
	/* The word leaves room under it for its status. */
	.v {
		--glyph: clamp(1.25rem, calc((var(--room) - 11rem) / var(--length)), 3rem);
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .head,
	.v .meta {
		flex-direction: column;
		align-items: center;
	}

	/* Too short for a status under a long word: beside it. */
	@media (height < 34rem) {
		.v {
			--glyph: clamp(1.125rem, calc((var(--room) - 5rem) / var(--length)), 3rem);
		}

		.v .head {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	.v dl,
	.v .item {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}

	/* A height of its own, and not a share of a card's, so that the card is as wide
	   as the list wrapped in it. */
	.v .side,
	.v ul {
		writing-mode: vertical-lr;
		max-height: calc(var(--room) - 2.75rem);
	}

	.v .misspellings li {
		flex-direction: row;
	}
</style>
