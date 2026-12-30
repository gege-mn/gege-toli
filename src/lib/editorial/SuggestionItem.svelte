<script lang="ts">
	// One suggestion in a list, a row of it: the word in script and in Cyrillic, what is proposed
	// in a few words, who made it and when. The whole row leads to it. Its state is said only in a
	// list that holds several.
	import { m } from '#lib/paraglide/messages.js';
	import { facts } from '#lib/entry/facts.ts';
	import { cut } from '#lib/cut.ts';
	import type { DefinitionProposal } from '#lib/definitions.ts';
	import type { Suggestion } from '#lib/server/editorial/suggestions.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { Word } from '#lib/words.ts';
	import Compared from './Compared.svelte';
	import { subjectOf } from './diff.ts';
	import type { Changes, EntryLine, PersonView } from './types.ts';
	import { FIELD_NAME, kindOfSuggestion, STATE_LABEL, STATE_TONE } from './words.ts';

	type Props = {
		item: Suggestion;
		changes: Changes;
		people: Readonly<Record<number, PersonView>>;
		/** The entry whose meaning it is of, which such a suggestion does not say itself. */
		entry?: EntryLine;
		/** Says its state. */
		state?: boolean;
	};

	let { item, changes, people, entry, state = false }: Props = $props();

	const vertical = isVertical();
	const word = $derived(subjectOf(item, entry));
	/** What a meaning would say, its first sense for them all. */
	const says = $derived.by(() => {
		if (item.kind !== 'definition') return '';
		const [first] = (item.proposal as DefinitionProposal).senses;
		return cut(first?.text || first?.phrases?.[0].text || '', 160);
	});
	/** Of a new word, what it is; the romanization waits on its own page. */
	const is = $derived(
		item.kind === 'new' ? facts(word as Word).filter((fact) => fact.lang !== 'mn-Latn') : []
	);
</script>

<li class={['item', vertical ? 'v' : 'h']}>
	<div class="script" aria-hidden="true">
		{#if changes.was}<Compared before={changes.was} after={word} latin={false} />
		{:else}<Spelling text={word.bichig} columns={2} />{/if}
	</div>
	<p class="kind"><Text of={kindOfSuggestion(item)} /></p>
	<div class="what">
		<a class="headword" href={localize(`/suggestions/${item.id}`)} lang="mn-Cyrl">
			{word.cyrillic[0]}
		</a>
		{#if says}<p class="words" lang="mn-Cyrl">{says}</p>{/if}
		{#if changes.added.length + changes.removed.length > 0}
			<p class="words" lang="mn-Cyrl">
				{#each changes.added as c (c)}
					<ins>
						{#if item.kind === 'edit'}<span class="vh">{spoken(m.history_added)}: </span>{/if}{c}
					</ins>
				{/each}
				{#each changes.removed as c (c)}
					<del><span class="vh">{spoken(m.history_removed)}: </span>{c}</del>
				{/each}
			</p>
		{/if}
		{#if is.length > 0 || changes.fields.length > 0 || changes.restores || changes.nothing}
			<p class="fields">
				{#each is as fact, i (i)}<span lang={fact.lang}>{fact.text}</span>{/each}
				{#each changes.fields as field (field)}<span><Text of={FIELD_NAME[field]} /></span>{/each}
				{#if changes.restores}<span><Text of={m.ed_restores} /></span>{/if}
				{#if changes.nothing}<span><Text of={m.ed_changesNothing} /></span>{/if}
			</p>
		{/if}
	</div>
	<div class="by">
		{#if state}
			<span class={['state', STATE_TONE[item.state]]}><Text of={STATE_LABEL[item.state]} /></span>
		{/if}
		<Byline person={people[item.actor] ?? { id: item.actor, name: null }} at={item.createdAt} />
	</div>
</li>

<style>
	.item {
		--max: 1.75rem;
		--room: 8.5rem;
		--across: 5rem;
		position: relative;
		display: grid;
		grid-template-columns: 5.5rem minmax(0, 1fr) auto;
		grid-template-areas: 'script kind by' 'script what by';
		grid-template-rows: auto 1fr;
		gap: 0.125rem 1.25rem;
		align-items: start;
		padding-block: 1.125rem;
		border-top: 1px solid var(--color-hairline);
	}

	p {
		margin: 0;
	}

	/* The tails of the letters reach a little left of their column. */
	.script {
		grid-area: script;
		min-height: 3.5rem;
		padding-left: 0.375rem;
		color: var(--color-ink);
	}

	.kind {
		grid-area: kind;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.what {
		grid-area: what;
		display: grid;
		gap: 0.125rem;
		min-width: 0;
	}

	.headword {
		color: var(--color-ink);
		font-size: 1.375rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.3;
		overflow-wrap: anywhere;
		text-decoration: none;
	}

	/* The whole row is the link; the person's name in it stays one of its own. */
	.headword::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.item:hover .headword {
		color: var(--color-acc);
	}

	.headword:focus-visible {
		outline: none;
	}

	.headword:focus-visible::after {
		outline: 2px solid var(--color-acc);
		outline-offset: -2px;
	}

	.by :global(a) {
		position: relative;
	}

	.words,
	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1rem;
	}

	.words {
		font-size: 1.0625rem;
		overflow-wrap: anywhere;
	}

	ins {
		color: var(--color-acc);
		text-decoration: none;
	}

	del,
	.fields {
		color: var(--color-dim);
	}

	.by {
		grid-area: by;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.125rem 1.25rem;
		max-width: 26rem;
		font-size: 0.9375rem;
	}

	.state {
		color: var(--color-dim);
	}

	.info {
		color: var(--color-info);
	}

	.warn {
		color: var(--color-warn);
	}

	.ok {
		color: var(--color-ok);
	}

	.danger {
		color: var(--color-danger);
	}

	/* What it is stands in a column before the word, who made it in columns after it. */
	.v {
		--down: 12rem;
		--max: 2.25rem;
		--room: 9rem;
		--across: 5.5rem;
		grid-template-columns: 6rem auto minmax(0, 1fr) auto;
		grid-template-areas: 'script kind what by';
		grid-template-rows: auto;
		gap: 1rem;
	}

	.v .script {
		min-height: 6rem;
	}

	.v .kind,
	.v .fields {
		font-size: 1.125rem;
	}

	.v .headword {
		line-height: 1.2;
	}

	.v .what {
		gap: 0.5rem;
	}

	.v :global(.mongol.text) {
		--leading: 1.3;
	}

	.v .by {
		flex-wrap: nowrap;
		gap: 0.75rem;
		font-size: 1.0625rem;
	}

	@media (width < 48rem) {
		.h {
			grid-template-columns: 4.5rem minmax(0, 1fr);
			grid-template-areas: 'script kind' 'script what' 'script by';
			grid-template-rows: auto auto 1fr;
			column-gap: 1rem;
			--across: 4.125rem;
		}

		.h .by {
			justify-content: flex-start;
			max-width: none;
			padding-top: 0.25rem;
		}

		.v {
			--max: 1.875rem;
			--across: 3.375rem;
			grid-template-columns: 3.75rem auto minmax(0, 1fr);
			grid-template-areas: 'script kind what' 'script by by';
			grid-template-rows: auto 1fr;
			gap: 1rem 0.75rem;
		}

		.v .by {
			justify-content: flex-start;
		}
	}
</style>
