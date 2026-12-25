<script lang="ts">
	// What a suggestion changes in an entry, field by field: in a list what it adds and what it
	// takes out, elsewhere what was and what it becomes. What it leaves as it is is not shown, nor
	// the language and the romanization, which follow from the rest. With nothing before it
	// (`fresh`) its fields are listed as they will be.
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { localize } from '#lib/shell/locale.ts';
	import { formatNumber, kindLabel, nameLabel, posLabel } from '#lib/ui/format.ts';
	import { langOf } from '#lib/ui/html.ts';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import type { Lies } from '#lib/within.ts';
	import type { Kind, Names, Pos } from '#lib/words.ts';
	import Compared from './Compared.svelte';
	import { spellingIn, type FieldDiff } from './diff.ts';
	import Line from './Line.svelte';
	import { FIELD_NAME } from './words.ts';

	type Field = FieldDiff['field'];
	type Value = string | number | boolean | Lies;

	type Props = {
		diff: readonly FieldDiff[];
		title?: Label;
		/** Said when nothing changes. */
		empty?: Label;
		/** A new word: what it will hold, with nothing before. */
		fresh?: boolean;
		/** Fields the page shows elsewhere. */
		skip?: readonly Field[];
		class?: string;
	};

	let {
		diff,
		title,
		empty = m.ed_previewEmpty,
		fresh = false,
		skip = [],
		class: className
	}: Props = $props();

	const filled = (d: FieldDiff) =>
		Array.isArray(d.after) ? d.after.length > 0 : d.after !== undefined && d.after !== '';
	const changed = $derived(
		diff.filter(
			(d) =>
				d.change !== 'same' &&
				d.field !== 'lang' &&
				d.field !== 'roman' &&
				!skip.includes(d.field) &&
				(!fresh || filled(d))
		)
	);
	const before = $derived(spellingIn(diff, 'before'));
	const after = $derived(spellingIn(diff, 'after'));

	/** The first of a list leads it: a list with another first, or only another order, is shown whole. */
	const reordered = (d: { before: readonly unknown[]; after: readonly unknown[] }) =>
		d.before.length > 0 && d.after.length > 0 && d.before[0] !== d.after[0];
	const NONE: Partial<Record<Field, Value>> = { unstableN: false };
</script>

{#snippet one(field: Field, value: Value)}
	{#if field === 'kind'}<Text of={kindLabel(value as Kind)} />
	{:else if field === 'pos'}<Text of={posLabel(value as Pos)} />
	{:else if field === 'names'}<Text of={nameLabel(value as Names)} />
	{:else if field === 'unstableN'}<Text of={value ? m.ed_yes : m.ed_no} />
	{:else if field === 'bearers'}{formatNumber(Number(value))}
	{:else if typeof value === 'object'}
		<Text of={nameLabel(value.name)} />
		<a href={localize(`/w/${value.place}`)}>{numbered(value.place)}</a>
	{:else if field === 'variantOf' || field === 'replacedBy'}
		<a href={localize(`/w/${value}`)}>{numbered(Number(value))}</a>
	{:else}<span lang={field === 'en' ? 'en' : langOf(String(value))}>{value}</span>{/if}
{/snippet}

{#snippet added(field: Field, value: Value)}
	<ins><span class="vh">{spoken(m.history_added)}: </span>{@render one(field, value)}</ins>
{/snippet}

{#snippet removed(field: Field, value: Value)}
	<del><span class="vh">{spoken(m.history_removed)}: </span>{@render one(field, value)}</del>
{/snippet}

{#snippet lines()}
	<dl class="lines">
		{#each changed as d (d.field)}
			<Line label={FIELD_NAME[d.field]}>
				{#if d.field === 'misspellings'}
					{#if fresh || d.added.length > 0}
						<Misspellings wrong={fresh ? d.after : d.added} right={after} />
					{/if}
					{#if !fresh && d.removed.length > 0}
						<del class="whole">
							<Text of={m.history_removed} />
							<Misspellings wrong={d.removed} right={after} />
						</del>
					{/if}
				{:else if d.field === 'bichig'}
					<div class="script">
						{#if fresh || d.before === undefined}
							<span class="vh" lang="mn-Latn">{after.roman}</span>
							<div aria-hidden="true"><Spelling text={after.bichig} columns={4} /></div>
						{:else}
							<Compared {before} {after} columns={3} />
						{/if}
					</div>
				{:else if 'added' in d}
					{#if fresh}
						<p class="list">
							{#each d.after as v (v)}<span>{@render one(d.field, v)}</span>{/each}
						</p>
					{:else}
						{#if reordered(d)}
							<p class="list was">
								<span class="vh">{spoken(m.ed_before)}: </span>
								{#each d.before as v (v)}<span>{@render one(d.field, v)}</span>{/each}
							</p>
							<p class="list">
								<span class="vh">{spoken(m.ed_after)}: </span>
								{#each d.after as v (v)}
									{#if (d.added as Value[]).includes(v)}{@render added(d.field, v)}
									{:else}<span>{@render one(d.field, v)}</span>{/if}
								{/each}
							</p>
						{:else}
							<p class="list">
								{#each d.added as v (v)}{@render added(d.field, v)}{/each}
								{#each d.removed as v (v)}{@render removed(d.field, v)}{/each}
							</p>
						{/if}
					{/if}
				{:else}
					{@const was = d.before ?? NONE[d.field]}
					{@const now = d.after ?? NONE[d.field]}
					<p class="list">
						{#if fresh && now !== undefined}<span>{@render one(d.field, now)}</span>
						{:else}
							{#if was !== undefined}{@render removed(d.field, was)}{/if}
							{#if now !== undefined}{@render added(d.field, now)}{/if}
						{/if}
					</p>
				{/if}
			</Line>
		{/each}
	</dl>
{/snippet}

{#snippet all()}
	{#if changed.length > 0}{@render lines()}
	{:else}<p class="empty"><Text of={empty} /></p>{/if}
{/snippet}

<div class={['diff', className]}>
	{#if title}<Part {title} small>{@render all()}</Part>{:else}{@render all()}{/if}
</div>

<style>
	.diff {
		min-width: 0;
	}

	.lines {
		display: grid;
		gap: 0.875rem;
		margin: 0;
	}

	p {
		margin: 0;
	}

	.empty {
		color: var(--color-dim);
	}

	.empty :global(.mongol) {
		--leading: 1.35;
		font-size: 1.125rem;
	}

	.list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1rem;
		overflow-wrap: anywhere;
	}

	.was,
	del {
		color: var(--color-dim);
	}

	ins {
		color: var(--color-acc);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
	}

	del {
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}

	.whole {
		display: grid;
		gap: 0.5rem;
		margin-top: 1rem;
		font-size: 0.9375rem;
		text-decoration: none;
	}

	.whole:first-child {
		margin-top: 0;
	}

	.script {
		--max: 2.25rem;
		--room: 10rem;
		--across: 14rem;
	}
</style>
