<script lang="ts">
	// An entry's words, as a form or a diff starts from: the bichig, its romanization, the
	// Cyrillic spellings (the headword first), kind, part of speech, misspellings and unstable н,
	// with its number and status when it has them. Across, a list down the card; in the bichig
	// site, label and value side by side, column after column.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { kindLabel, posLabel, sayNumbered } from '#lib/ui/format.ts';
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
	aria-labelledby={title ? headingId : undefined}
>
	{#if title}<h2 id={headingId} class="title"><Text of={title} /></h2>{/if}
	<div class="head">
		<Bichig text={word.bichig} twin={word.cyrillic[0]} size="xl" class="word" />
		<div class="meta">
			{#if id !== null}
				<a class="number upright-number" href={localize(`/w/${id}`)}>
					<Figure of={sayNumbered(id)} />
				</a>
			{/if}
			{#if status}<StatusBadge {status} />{/if}
		</div>
	</div>
	<dl>
		<div class="item">
			<dt><Text of={m.ed_fieldRoman} /></dt>
			<dd class="side"><code lang="mn-Latn">{word.roman}</code></dd>
		</div>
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
							<li>
								<Bichig text={s.bichig} size="md" />
								<code class="side" lang="mn-Latn">{s.roman}</code>
							</li>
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

	.number {
		color: var(--color-dim);
		font-size: 0.875rem;
		text-decoration: none;
	}

	.number:hover {
		color: var(--color-acc);
	}

	:global(.word) {
		color: var(--color-ink);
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
		align-items: flex-start;
		gap: 0.375rem;
	}

	code {
		font-size: 0.9375rem;
	}

	/* Across: the word and its number, then the list. */
	.h {
		flex-direction: column;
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
	.v {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .head,
	.v .meta {
		flex-direction: column;
		align-items: center;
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

	.v .side,
	.v ul {
		writing-mode: vertical-lr;
		max-height: 100%;
	}

	.v .misspellings li {
		flex-direction: row;
	}
</style>
