<script lang="ts">
	// What a change did to an entry, a line each in plain words: what was, dim, and after it what
	// is, in ink; two spellings side by side, the letters where they part marked. An entry's
	// `state` is said the same way, every field with what it held. On the bichig site a line
	// stands in columns, its words first.
	import { BASIS_TERMS } from '#lib/content/glossary.ts';
	import type { FieldChange } from '#lib/diff.ts';
	import Compared from '#lib/editorial/Compared.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import type { Lies } from '#lib/within.ts';
	import type { Kind, Names, Origin, Pos, Review, Status } from '#lib/words.ts';
	import Byline from './Byline.svelte';
	import { changeLines, stateLines, type Held, type Spelled } from './changed.ts';
	import { ORIGIN_TERMS, personIn, type Entries, type EntryField, type People } from './events.ts';
	import {
		formatNumber,
		kindLabel,
		nameLabel,
		posLabel,
		statusLabel,
		termLabel
	} from './format.ts';
	import { langOf } from './html.ts';
	import Icon from './Icon.svelte';
	import Misspellings from './Misspellings.svelte';
	import Text from './Text.svelte';
	import { spoken } from './words.ts';

	type Props = {
		changes: readonly FieldChange[];
		/** They are an entry's state: what makes it from nothing. */
		state?: boolean;
		people?: People;
		/** The entries that the changes name by number. */
		entries?: Entries;
		/** The entry's own spelling, which its misspellings are marked against. */
		right?: Spelled;
		/** Who made the change and when. */
		by?: { id: number; at: string };
	};

	let { changes, state = false, people = {}, entries = {}, right, by }: Props = $props();

	const vertical = isVertical();
	const lines = $derived(state ? stateLines(changes) : changeLines(changes, by));
	// Where the spelling itself changed, its misspellings are marked against what it became.
	const against = $derived(changes.find((change) => change.field === 'bichig')?.to ?? right);

	/** Entries named by number, which the script tells apart where the Cyrillic is one. */
	const SPELLED: readonly EntryField[] = ['variantOf', 'replacedBy'];
	const isTall = (field: EntryField) =>
		field === 'bichig' || field === 'misspellings' || SPELLED.includes(field);
</script>

{#snippet spelled(bichig: string, under: string, lang: 'mn-Cyrl' | 'mn-Latn')}
	<span class="spelled">
		<span aria-hidden="true"><Spelling text={bichig} columns={3} /></span>
		<span class="under" {lang}>{under}</span>
	</span>
{/snippet}

{#snippet entry(id: number, field: EntryField)}
	{@const named = entries[id]}
	<a href={localize(`/w/${id}`)}>
		{#if !named}<span class="figure">{numbered(id)}</span>
		{:else if vertical || SPELLED.includes(field)}
			{@render spelled(named.bichig, named.cyrillic[0], 'mn-Cyrl')}
		{:else}<span lang="mn-Cyrl">{named.cyrillic[0]}</span>{/if}
	</a>
{/snippet}

{#snippet one(field: EntryField, value: Held)}
	{#if field === 'bichig'}
		{@const spelling = value as Spelled}
		{@render spelled(spelling.bichig, spelling.roman, 'mn-Latn')}
	{:else if field === 'reviews'}
		{@const review = value as Review}
		<Byline person={personIn(people, review.by)} at={review.date} />
		{#if review.basis === 'rule'}<Text of={termLabel(BASIS_TERMS.rule)} />{/if}
	{:else if field === 'status'}<Text of={statusLabel(value as Status)} />
	{:else if field === 'kind'}<Text of={kindLabel(value as Kind)} />
	{:else if field === 'pos'}<Text of={posLabel(value as Pos)} />
	{:else if field === 'names'}<Text of={nameLabel(value as Names)} />
	{:else if field === 'origin'}<Text of={termLabel(ORIGIN_TERMS[value as Origin])} />
	{:else if field === 'unstableN'}<Text of={value ? m.ed_yes : m.ed_no} />
	{:else if field === 'bearers'}<span class="figure">{formatNumber(Number(value))}</span>
	{:else if field === 'within'}
		{@const { name, place } = value as Lies}
		<Text of={nameLabel(name)} />
		{@render entry(place, field)}
	{:else if SPELLED.includes(field)}{@render entry(Number(value), field)}
	{:else if typeof value === 'string'}
		<span class="written" lang={field === 'en' ? 'en' : langOf(value)}>{value}</span>
	{/if}
{/snippet}

{#snippet list(field: EntryField, values: readonly Held[])}
	{#each values as value, i (i)}{#if i > 0}<span class="comma">,</span>{/if}{@render one(
			field,
			value
		)}{/each}
{/snippet}

<ul class={['changes', vertical ? 'v' : 'h']}>
	{#each lines as line (line.key)}
		{@const whole = line.was.length + line.now.length === 0}
		<li class={['line', isTall(line.field) && 'tall', whole && 'whole']}>
			<span class="what"><Text of={line.label} /></span>
			{#if line.field === 'misspellings'}
				{@const list = [...line.was, ...line.now] as Spelled[]}
				<span class={['values', line.was.length > 0 && 'gone']}>
					{#if against}<Misspellings wrong={list} right={against} />
					{:else}{#each list as w (w.bichig)}{@render spelled(
								w.bichig,
								w.roman,
								'mn-Latn'
							)}{/each}{/if}
				</span>
			{:else if line.field === 'bichig' && line.was.length > 0}
				<Compared before={line.was[0] as Spelled} after={line.now[0] as Spelled} columns={3} />
			{:else if !whole}
				<span class="values">
					{#if line.was.length > 0}
						<del>
							<span class="vh">{`${spoken(m.ed_before)}: `}</span>
							{@render list(line.field, line.was)}
						</del>
					{/if}
					{#if line.was.length > 0 && (line.now.length > 0 || line.key === line.field)}
						<span class="arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></span>
						<ins>
							<span class="vh">{`${spoken(m.ed_after)}: `}</span>
							{#if line.now.length > 0}{@render list(line.field, line.now)}
							{:else}<Text of={m.history_none} />{/if}
						</ins>
					{:else}{@render list(line.field, line.now)}{/if}
				</span>
			{/if}
		</li>
	{/each}
</ul>

<style>
	.changes {
		--max: 1.5rem;
		--room: 7.5rem;
		--across: 14rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.values,
	del,
	ins {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.5rem;
		min-width: 0;
	}

	.tall .values,
	.tall del,
	.tall ins {
		align-items: flex-start;
	}

	.what {
		color: var(--color-dim);
	}

	/* The words are all there is to say. */
	.whole .what {
		color: var(--color-ink);
	}

	del {
		color: var(--color-dim);
		text-decoration: none;
	}

	ins {
		text-decoration: none;
	}

	.gone {
		opacity: 0.6;
	}

	.arrow {
		display: inline-flex;
		align-self: center;
		color: var(--color-dim);
	}

	.tall .arrow {
		align-self: flex-start;
		margin-top: 0.25rem;
	}

	.comma {
		margin-left: -0.5rem;
	}

	.written {
		overflow-wrap: anywhere;
	}

	.spelled {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
	}

	.under {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	a:hover {
		color: var(--color-acc);
	}

	/* Across, what each is called stands in one column, as wide as the longest. */
	.h {
		display: grid;
		grid-template-columns: fit-content(50%) minmax(0, 1fr);
		gap: 0.5rem 1rem;
	}

	.h .line {
		display: grid;
		grid-template-columns: subgrid;
		grid-column: 1 / -1;
		align-items: baseline;
	}

	.h .tall {
		align-items: start;
	}

	.h .whole .what {
		grid-column: 1 / -1;
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
	}

	.v .line {
		display: flex;
		gap: 0.75rem;
	}

	.v :is(.line, .values, del, ins) {
		align-items: flex-start;
	}

	.v .arrow {
		align-self: flex-start;
		margin-top: 0.25rem;
	}

	.v .comma {
		display: none;
	}

	.v :global(.mongol.text) {
		--leading: 1.35;
	}
</style>
