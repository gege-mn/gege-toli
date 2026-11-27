<script lang="ts">
	// One suggestion in a list: what it is about, its kind and state, who made it and when, its
	// votes and comments, and where to go next (`action`, for the review queue).
	import { m } from '#lib/paraglide/messages.js';
	import type { SuggestionSummary } from '#lib/server/editorial/suggestions.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumber, sayNumbered } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import type { Proposal, SplitProposal } from './diff.ts';
	import Person from './Person.svelte';
	import type { PersonView } from './types.ts';
	import { KIND_LABEL, STATE_LABEL } from './words.ts';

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
	const TONE = {
		open: 'neutral',
		proposed: 'info',
		pending: 'warn',
		accepted: 'ok',
		rejected: 'danger',
		withdrawn: 'neutral'
	} as const;
</script>

<li class={['item', vertical ? 'v' : 'h']}>
	<a class="word" {href}>
		<Bichig text={word.bichig} twin={word.cyrillic[0]} size="lg" />
		<span class="cyrillic" lang="mn-Cyrl">{word.cyrillic.join(', ')}</span>
	</a>
	<span class="tags">
		<span class="upright-number number"><Figure of={sayNumbered(item.id)} /></span>
		<Badge label={KIND_LABEL[item.kind]} tone="accent" look="outline" />
		<Badge label={STATE_LABEL[item.state]} tone={TONE[item.state]} />
	</span>
	<span class="by">
		<Person id={item.actor} {people} />
		<time class="date" datetime={item.createdAt}><Figure of={sayDate(item.createdAt)} /></time>
	</span>
	<span class="counts">
		<!-- A span's aria-label is not read out: each count says what it counts in hidden words. -->
		<span class="count">
			<Icon name="chevron-up" size={16} />
			<span class="vh">{spoken(m.ed_votesFor)}:</span>
			<span class="upright-number"><Figure of={sayNumber(item.up)} /></span>
		</span>
		<span class="count">
			<Icon name="chevron-down" size={16} />
			<span class="vh">{spoken(m.ed_votesAgainst)}:</span>
			<span class="upright-number"><Figure of={sayNumber(item.down)} /></span>
		</span>
		<span class="count">
			<Icon name="suggest" size={16} />
			<span class="vh">{spoken(m.ed_comments)}:</span>
			<span class="upright-number"><Figure of={sayNumber(item.comments)} /></span>
		</span>
	</span>
	{#if action}
		<Button label={action} {href} size="sm" variant="primary" icon="arrow-right" />
	{:else}
		<span class="vh"><Text of={STATE_LABEL[item.state]} /></span>
	{/if}
</li>

<style>
	.item {
		display: flex;
		gap: 0.5rem 1rem;
		padding: 0.875rem 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
	}

	.word {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		color: inherit;
		text-decoration: none;
	}

	.word:hover .cyrillic {
		color: var(--color-acc);
	}

	.cyrillic {
		font-weight: 500;
	}

	.tags,
	.by,
	.counts {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
	}

	.number,
	.date {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.count {
		display: inline-flex;
		align-items: center;
		gap: 0.125rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	/* Across: a row, wrapping on a phone. */
	.h {
		flex-wrap: wrap;
		align-items: center;
	}

	.h .word {
		flex: 1 1 14rem;
	}

	/* In columns: one card a column, from the word down. */
	.v {
		flex-direction: column;
		align-items: center;
		height: 100%;
		width: 7.5rem;
		padding: 1rem 0.5rem;
	}

	.v .word {
		flex-direction: column;
		flex: 1 1 auto;
		min-height: 0;
	}

	.v .word :global(.mongol) {
		max-height: 100%;
	}

	.v .cyrillic {
		writing-mode: vertical-lr;
		max-height: 10rem;
		overflow: hidden;
	}

	.v .tags,
	.v .by,
	.v .counts {
		flex-direction: column;
	}
</style>
