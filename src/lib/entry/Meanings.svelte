<script lang="ts">
	// What a word means: its senses, numbered, each with its examples dim under it and the set
	// phrases it stands in, or, where those have a place of their own, how many there are and the
	// way to them. Words that share an entry (хар, хар², хар³) follow one another under a line,
	// each named, and so do phrases that stand under no sense. Whose they are is said under the last
	// of those that are of the same people. Always Cyrillic, in every language of the site, and so
	// always written across.
	import type { Phrase } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say } from '#lib/ui/words.ts';
	import type { Person } from '#lib/server/people.ts';
	import Credit from './Credit.svelte';
	import {
		creditLines,
		meaningsOf,
		phrasesOf,
		type Group,
		type Meaning,
		type PhraseEntries
	} from './senses.ts';
	import SetPhrase from './SetPhrase.svelte';

	type Props = {
		groups: readonly Group[];
		/** The entry's own headword, which the first of its words is not named again by. */
		headword?: string;
		/** The entries that its phrases have of their own. */
		entries?: PhraseEntries;
		/** Where the phrases under a sense are, by its number, when they do not stand here. */
		phrasesAt?: (of: number) => string;
		/** How many senses are open, and of a long list of phrases the first few; else all are. */
		open?: number;
		/** Only the senses themselves: no examples, phrases or line for the rest. */
		brief?: boolean;
		/** The contributors by number, where the page says whose the meanings are. */
		people?: Readonly<Record<number, Person>>;
	};

	let { groups, headword, entries = {}, phrasesAt, open, brief = false, people }: Props = $props();

	/** How many phrases stand under a sense before the rest are left to its own line. */
	const PHRASES = 4;

	const vertical = isVertical();
	const meanings = $derived(meaningsOf(groups, headword));
	const first = $derived(meanings.slice(0, open));
	const rest = $derived(brief || open === undefined ? [] : meanings.slice(open));
	const loose = $derived(brief || phrasesAt ? [] : phrasesOf(groups).filter(({ of }) => !of));
	const credits = $derived(people ? creditLines(groups, !phrasesAt) : []);
	const numbered = $derived(meanings.length > 1);
	/** Whether a word's name fits where the numbers stand: a short one, of a single sense. */
	const beside = $derived(
		meanings.every(({ word, n }) => !word || (n === undefined && word.form.length <= 4))
	);
</script>

{#snippet name({ form, homonym }: NonNullable<Meaning['word']>)}
	{form}{#if homonym}<sup>{homonym}</sup>{/if}
{/snippet}

{#snippet list(phrases: readonly Phrase[])}
	{@const few = open ? PHRASES : phrases.length}
	<ul>
		{#each phrases.slice(0, few) as phrase, i (i)}
			<SetPhrase {phrase} entry={entries[phrase.text]} />
		{/each}
	</ul>
	{#if phrases.length > few}
		<details>
			<summary><Text of={say(m.entry_morePhrases, { count: phrases.length - few })} /></summary>
			<ul>
				{#each phrases.slice(few) as phrase, i (i)}
					<SetPhrase {phrase} entry={entries[phrase.text]} />
				{/each}
			</ul>
		</details>
	{/if}
{/snippet}

{#snippet credit(i: number)}
	{@const one = credits[i]}
	{#if one && people}<Credit credit={one} {people} />{/if}
{/snippet}

{#snippet meaning({ sense, of, n, word }: Meaning)}
	{@const phrases = brief ? [] : (sense.phrases ?? [])}
	<li class={[word && of > 1 && 'begins', word && beside && 'named']}>
		{#if word && !beside}<p class="word">{@render name(word)}</p>{/if}
		{#if word && beside}
			<p class="n word">{@render name(word)}</p>
		{:else}
			<span class="n" aria-hidden="true">{n ?? ''}</span>
		{/if}
		<div class="sense">
			<p class="text">
				{#if sense.tags}<span class="tags">{sense.tags.join(', ')}</span>{/if}
				{sense.text}
			</p>
			{#if !brief && sense.examples}<p class="examples">{sense.examples.join('; ')}</p>{/if}
			{#if phrases.length > 0 && !phrasesAt}{@render list(phrases)}{/if}
			{@render credit(of - 1)}
		</div>
		{#if phrases.length > 0 && phrasesAt}
			<a class="phrases" href={phrasesAt(of)}>
				{#if vertical}
					{phrases.length}<Text of={m.entry_phrases} />
				{:else}
					{say(phrases.length === 1 ? m.entry_phraseOne : m.entry_phraseCount, {
						count: phrases.length
					})}
				{/if}
				<Icon name="arrow-right" size={16} />
			</a>
		{/if}
	</li>
{/snippet}

{#if first.length > 0 || loose.length > 0}
	<div class={['meanings', numbered && 'numbered']} lang="mn-Cyrl">
		{#if first.length > 0}
			<ol>
				{#each first as one (one.of)}{@render meaning(one)}{/each}
			</ol>
		{/if}
		{#if rest.length > 0}
			<details>
				<summary><Text of={say(m.entry_moreMeanings, { count: rest.length })} /></summary>
				<ol start={first.length + 1}>
					{#each rest as one (one.of)}{@render meaning(one)}{/each}
				</ol>
			</details>
		{/if}
		{#if loose.length > 0}
			<div class={['loose', first.length > 0 && 'begins']}>
				{@render list(loose)}
				{@render credit(meanings.length)}
			</div>
		{/if}
	</div>
{/if}

<style>
	.meanings {
		--n: 2.75rem;
		font-size: 1.25rem;
		line-height: 1.45;
	}

	ol,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	p {
		margin: 0;
	}

	ol > li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 0.75rem;
		padding-block: 0.6875rem;
	}

	.n {
		display: none;
		color: var(--color-dim);
		font-variant-numeric: tabular-nums;
	}

	.numbered ol > li {
		grid-template-columns: var(--n) minmax(0, 1fr) auto;
	}

	.numbered .n {
		display: block;
	}

	/* Another word of the same entry, under a line of its own. */
	.meanings .begins {
		margin-top: 0.6875rem;
		padding-top: 1.125rem;
		border-top: 1px solid var(--color-hairline);
	}

	.word {
		grid-column: 1 / -1;
		color: var(--color-ink);
		font-size: 1.1875rem;
		font-weight: 600;
	}

	.word:not(.n) {
		margin-bottom: 0.375rem;
	}

	.n.word {
		grid-column: auto;
		line-height: 1.52;
		white-space: nowrap;
	}

	sup {
		position: relative;
		top: -0.5em;
		margin-left: 0.0625rem;
		font-size: 0.75rem;
		line-height: 0;
		vertical-align: baseline;
	}

	.sense {
		max-width: 44rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.text {
		text-wrap: pretty;
	}

	.tags {
		color: var(--color-dim);
		font-size: 0.9em;
	}

	.examples {
		color: var(--color-dim);
		font-size: 0.85em;
	}

	ul {
		display: grid;
		gap: 0.5rem;
		margin-top: 0.625rem;
		font-size: 0.85em;
	}

	.loose {
		max-width: 44rem;
		padding-block: 0.6875rem;
	}

	.loose > ul {
		margin-top: 0;
	}

	.phrases {
		display: flex;
		align-items: center;
		align-self: start;
		gap: 0.375rem;
		min-height: 2.75rem;
		margin-block: -0.4375rem;
		color: var(--color-acc);
		font-size: 1rem;
		font-weight: 550;
		line-height: 1.5;
		text-decoration: none;
		white-space: nowrap;
	}

	.phrases:hover {
		color: var(--color-ink);
	}

	.phrases :global(.mongol) {
		--leading: 1.2;
		font-size: 0.9375rem;
	}

	details {
		margin-top: 0.5rem;
	}

	summary {
		width: fit-content;
		padding-block: 0.25rem;
		color: var(--color-dim);
		font-size: 1rem;
		font-weight: 500;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		color: var(--color-acc);
	}

	details[open] > summary {
		color: var(--color-ink);
	}

	@media (width < 48rem) {
		.meanings {
			--n: 1.625rem;
			font-size: 1.125rem;
		}

		.meanings .named {
			--n: 3rem;
		}

		.numbered ol > li {
			grid-template-columns: var(--n) minmax(0, 1fr);
			column-gap: 0;
		}

		.examples,
		ul {
			font-size: 0.89em;
		}

		.word {
			font-size: 1.0625rem;
		}

		.n.word {
			line-height: 1.53;
		}

		/* On a line of its own, under what it is about. */
		.phrases {
			grid-column: -2 / -1;
			justify-self: start;
			margin-block: 0 -0.625rem;
		}
	}
</style>
