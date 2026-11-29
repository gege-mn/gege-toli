<script lang="ts">
	// One suggestion in a list, as titem's lists set a row: the word (its bichig and its
	// Cyrillic), what kind of suggestion and its state, who made it and when, its votes and
	// comments, and where to go next (`action`, for the review queue). Across, one row; in the
	// bichig site, a strip of columns: the word, its Cyrillic, what it is, then who and when.
	// The script is sized from its length; a long one makes its row taller, not too small to read.
	import { m } from '#lib/paraglide/messages.js';
	import type { SuggestionSummary } from '#lib/server/editorial/suggestions.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumber } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import type { Proposal, SplitProposal } from './diff.ts';
	import Person from './Person.svelte';
	import type { PersonView } from './types.ts';
	import { KIND_LABEL, STATE_LABEL, STATE_TONE } from './words.ts';

	type Props = {
		item: SuggestionSummary;
		people: Record<number, PersonView>;
		/** The next step for the one who reviews it. */
		action?: Label;
	};

	let { item, people, action }: Props = $props();

	const vertical = isVertical();
	const word = $derived(
		item.kind === 'split' ? (item.proposal as SplitProposal).keep : (item.proposal as Proposal)
	);
	const href = $derived(localize(`/suggestions/${item.id}`));
	const headword = $derived(word.cyrillic[0] ?? '');
	const others = $derived(word.cyrillic.slice(1));
</script>

<li class={['item', vertical ? 'v' : 'h']} style:--length={letterLength(word.bichig)}>
	<a class="word" {href}>
		<span class="glyph">
			<Bichig text={word.bichig} twin={headword} size="var(--glyph)" />
		</span>
		<span class="names">
			<span class="headword" lang="mn-Cyrl" aria-hidden={vertical || undefined}>
				{vertical ? word.cyrillic.join(', ') : headword}
			</span>
			{#if others.length > 0 && !vertical}<span class="others" lang="mn-Cyrl">
					{others.join(', ')}
				</span>{/if}
		</span>
	</a>
	<span class="tags">
		<span class="kind"><Text of={KIND_LABEL[item.kind]} /></span>
		<Badge label={STATE_LABEL[item.state]} tone={STATE_TONE[item.state]} />
	</span>
	<span class="by">
		<Person id={item.actor} {people} />
		<time class="date figure" datetime={item.createdAt}>
			<Figure of={sayDate(item.createdAt)} />
		</time>
	</span>
	<span class="counts">
		<!-- A span's aria-label is not read out: each count says what it counts in hidden words. -->
		<span class={['count', item.up === 0 && 'zero']}>
			<Icon name="chevron-up" size={15} />
			<span class="vh">{spoken(m.ed_votesFor)}:</span>
			<span class="figure"><Figure of={sayNumber(item.up)} /></span>
		</span>
		<span class={['count', item.down === 0 && 'zero']}>
			<Icon name="chevron-down" size={15} />
			<span class="vh">{spoken(m.ed_votesAgainst)}:</span>
			<span class="figure"><Figure of={sayNumber(item.down)} /></span>
		</span>
		<span class={['count', item.comments === 0 && 'zero']}>
			<Icon name="suggest" size={15} />
			<span class="vh">{spoken(m.ed_comments)}:</span>
			<span class="figure"><Figure of={sayNumber(item.comments)} /></span>
		</span>
	</span>
	{#if action}
		<Button label={action} {href} size="sm" variant="primary" />
	{/if}
</li>

<style>
	.item {
		display: flex;
		gap: 0.5rem 1rem;
	}

	.word {
		display: inline-flex;
		align-items: center;
		gap: 0.875rem;
		min-width: 0;
		color: inherit;
		text-decoration: none;
	}

	.glyph {
		display: inline-flex;
		justify-content: center;
		flex: none;
		width: 2.25rem;
		color: var(--color-ink);
	}

	.glyph :global(.bichig) {
		line-height: 1.15;
		white-space: nowrap;
	}

	.names {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.headword {
		font-size: 1.0625rem;
		font-weight: 600;
		line-height: 1.35;
	}

	.h .headword {
		overflow-wrap: anywhere;
	}

	.word:hover .headword {
		color: var(--color-acc);
	}

	.others {
		overflow: hidden;
		color: var(--color-dim);
		font-size: 0.875rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tags,
	.by,
	.counts {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem 0.625rem;
	}

	.kind,
	.date {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.count {
		display: inline-flex;
		align-items: center;
		gap: 0.125rem;
		color: var(--color-ink);
		font-size: 0.875rem;
	}

	.count.zero {
		color: var(--color-dim);
		opacity: 0.7;
	}

	/* Across: a row of the list, its parts in columns of their own. */
	.h {
		--glyph: clamp(0.875rem, calc(3.25rem / var(--length)), 1.5rem);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto auto;
		align-items: center;
		min-height: 3.75rem;
		padding: 0.625rem 0.375rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h:has(:global(.button)) {
		grid-template-columns: minmax(0, 1fr) auto auto auto auto;
	}

	.h .tags {
		justify-content: flex-end;
	}

	.h .by {
		justify-content: flex-end;
		min-width: 9rem;
	}

	.h .glyph :global(.bichig) {
		max-height: none;
	}

	/* Narrower: the word and its state on top, who, when and the counts under it. */
	@media (width < 64rem) {
		.h,
		.h:has(:global(.button)) {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.375rem 0.75rem;
		}

		.h .word {
			grid-row: span 2;
		}

		.h .tags,
		.h .counts {
			flex-wrap: wrap;
			justify-content: flex-end;
		}

		.h .by {
			display: none;
		}

		/* Under the word's letters, not under its script. */
		.h :global(.button) {
			grid-column: 1 / -1;
			justify-self: start;
			margin-left: 3.125rem;
		}
	}

	/* A narrow phone: the word has the row, and its state goes under it. */
	@media (width < 23rem) {
		.h,
		.h:has(:global(.button)) {
			grid-template-columns: minmax(0, 1fr);
		}

		.h .word {
			grid-row: auto;
		}

		.h .tags,
		.h .counts {
			justify-content: flex-start;
			margin-left: 3.125rem;
		}
	}

	/* In columns: a strip of the list, its parts in columns side by side. */
	.v {
		--glyph: clamp(1.125rem, calc((var(--room) - 4rem) / var(--length)), 1.75rem);
		flex: none;
		align-items: flex-start;
		gap: 0.625rem;
		max-height: 100%;
		padding: 0.25rem 0.75rem;
		border-right: 1px solid var(--color-hairline);
	}

	.v .word {
		align-items: flex-start;
		gap: 0.375rem;
		max-height: 100%;
	}

	.v .glyph {
		width: auto;
	}

	.v .names {
		max-height: calc(var(--room) - 3rem);
	}

	/* Its other spellings, when there are more than the column holds, trail off. */
	.v .headword {
		max-height: 100%;
		overflow: hidden;
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1.5;
		text-overflow: ellipsis;
		white-space: nowrap;
		writing-mode: vertical-lr;
	}

	.v .tags,
	.v .by {
		flex-direction: column;
		max-height: 100%;
	}

	.v .by :global(.mongol) {
		--leading: 1.4;
		max-height: 12rem;
	}

	.v .tags :global(.mongol) {
		max-height: 12rem;
	}

	.v .counts {
		flex-direction: column;
		gap: 0.375rem;
	}

	.v .count {
		flex-direction: column;
	}

	.v :global(.button) {
		align-self: flex-start;
	}
</style>
