<script lang="ts">
	// What changed in an entry, field by field: the old value, an arrow, the new
	// one; for lists, what was added and what was taken away. A field with no
	// old value (an entry's first state) shows only what it became. In the
	// bichig site each field stands as a column, its name first.
	import { BASIS_TERMS, KIND_TERMS, POS_TERMS } from '#lib/content/glossary.ts';
	import type { Contributor } from '#lib/contributors.ts';
	import type { FieldChange } from '#lib/diff.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import type { Kind, Pos, Status } from '#lib/words.ts';
	import Bichig from './Bichig.svelte';
	import { FIELD_LABEL } from './events.ts';
	import Figure from './Figure.svelte';
	import { sayNumbered, termLabel } from './format.ts';
	import Icon from './Icon.svelte';
	import Person from './Person.svelte';
	import StatusBadge from './StatusBadge.svelte';
	import Text from './Text.svelte';
	import When from './When.svelte';

	type Props = {
		changes: readonly FieldChange[];
		people?: Readonly<Record<number, { id: number; name: Contributor['name'] | null }>>;
		class?: string;
	};

	let { changes, people = {}, class: className }: Props = $props();

	const vertical = isVertical();
	const who = (id: number) => people[id] ?? { id, name: null };
</script>

{#snippet arrow()}<span class="arrow" aria-hidden="true">
		<Icon name="arrow-right" size={16} />
	</span>{/snippet}

{#snippet none()}<span class="none"><Text of={m.history_none} /></span>{/snippet}

{#snippet plain(value: string | number | boolean | undefined, field: string)}
	{#if value === undefined}
		{@render none()}
	{:else if field === 'status'}
		<StatusBadge status={value as Status} />
	{:else if field === 'kind'}
		<span class="term"><Text of={termLabel(KIND_TERMS[value as Kind])} /></span>
	{:else if field === 'pos'}
		<span class="term"><Text of={termLabel(POS_TERMS[value as Pos])} /></span>
	{:else if field === 'unstableN'}
		<span class="term"><Text of={m.history_yes} /></span>
	{:else if field === 'replacedBy'}
		<a class="ref" href={localize(`/w/${value}`)}>
			<span class={['number', vertical && 'upright-number']}>
				<Figure of={sayNumbered(Number(value))} />
			</span>
		</a>
	{:else}
		<span class="latin" lang="en">{value}</span>
	{/if}
{/snippet}

{#snippet review(value: FieldChange & { field: 'review' }, side: 'from' | 'to')}
	{@const r = value[side]}
	{#if r}
		<span class="review">
			<Person person={who(r.by)} />
			<When at={r.date} />
			<span class="term"><Text of={termLabel(BASIS_TERMS[r.basis])} /></span>
		</span>
	{:else}
		{@render none()}
	{/if}
{/snippet}

<dl class={['changes', vertical ? 'v' : 'h', className]}>
	{#each changes as change (change.field)}
		<div class="change">
			<dt><Text of={FIELD_LABEL[change.field]} /></dt>
			<dd>
				{#if change.field === 'bichig'}
					{#if change.from}
						<span class="spelling old">
							<Bichig
								text={change.from.bichig}
								twin={change.from.roman}
								twinLang="mn-Latn"
								size="lg"
							/>
							<span class="roman" lang="mn-Latn" aria-hidden="true">{change.from.roman}</span>
						</span>
						{@render arrow()}
					{/if}
					<span class="spelling">
						<Bichig text={change.to.bichig} twin={change.to.roman} twinLang="mn-Latn" size="lg" />
						<span class="roman" lang="mn-Latn" aria-hidden="true">{change.to.roman}</span>
					</span>
				{:else if change.field === 'roman'}
					{#if change.from}<span class="roman old" lang="mn-Latn">
							{change.from}
						</span>{@render arrow()}{/if}
					<span class="roman" lang="mn-Latn">{change.to}</span>
				{:else if change.field === 'cyrillic'}
					{#if change.from.length > 0 && change.added.length === 0 && change.removed.length === 0}
						<span class="cyr old" lang="mn-Cyrl">{change.from.join(', ')}</span>
						{@render arrow()}
						<span class="cyr" lang="mn-Cyrl">{change.to.join(', ')}</span>
					{:else}
						<ul class="items">
							{#each change.added as c (c)}
								<li class="added">
									<span class="sign" aria-hidden="true">+</span><span class="vh">
										<Text of={m.history_added} />
									</span>
									<span class="cyr" lang="mn-Cyrl">{c}</span>
								</li>
							{/each}
							{#each change.removed as c (c)}
								<li class="removed">
									<span class="sign" aria-hidden="true">−</span><span class="vh">
										<Text of={m.history_removed} />
									</span>
									<span class="cyr" lang="mn-Cyrl">{c}</span>
								</li>
							{/each}
						</ul>
					{/if}
				{:else if change.field === 'misspellings'}
					<ul class="items">
						{#each change.added as w (w.bichig)}
							<li class="added">
								<span class="sign" aria-hidden="true">+</span><span class="vh">
									<Text of={m.history_added} />
								</span>
								<Bichig text={w.bichig} twin={w.roman} twinLang="mn-Latn" size="md" />
								<span class="roman" lang="mn-Latn" aria-hidden="true">{w.roman}</span>
							</li>
						{/each}
						{#each change.removed as w (w.bichig)}
							<li class="removed">
								<span class="sign" aria-hidden="true">−</span><span class="vh">
									<Text of={m.history_removed} />
								</span>
								<Bichig text={w.bichig} twin={w.roman} twinLang="mn-Latn" size="md" />
								<span class="roman" lang="mn-Latn" aria-hidden="true">{w.roman}</span>
							</li>
						{/each}
					</ul>
				{:else if change.field === 'review'}
					{#if change.from}<span class="old">
							{@render review(change, 'from')}
						</span>{@render arrow()}{/if}
					{@render review(change, 'to')}
				{:else}
					{#if change.from !== undefined}<span class="old">
							{@render plain(change.from, change.field)}
						</span>{@render arrow()}{/if}
					{@render plain(change.to, change.field)}
				{/if}
			</dd>
		</div>
	{/each}
</dl>

<style>
	.changes {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
		margin: 0;
	}

	.change {
		display: grid;
		grid-template-columns: minmax(7.5rem, 10rem) minmax(0, 1fr);
		align-items: baseline;
		gap: 0.75rem;
	}

	dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	dd {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		margin: 0;
	}

	.arrow {
		display: inline-flex;
		color: var(--color-dim);
	}

	.old {
		opacity: 0.6;
	}

	.spelling {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.roman {
		font-style: italic;
	}

	.items {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.items li {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.sign {
		display: inline-grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 999px;
		font-size: 0.875rem;
		font-weight: 700;
		line-height: 1;
	}

	.added .sign {
		background: color-mix(in srgb, var(--color-ok) 14%, transparent);
		color: var(--color-ok);
	}

	.removed .sign {
		background: color-mix(in srgb, var(--color-danger) 12%, transparent);
		color: var(--color-danger);
	}

	.removed > :not(.sign) {
		opacity: 0.6;
	}

	.review {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.625rem;
	}

	.none {
		color: var(--color-dim);
	}

	.ref {
		color: var(--color-acc);
		text-decoration: none;
	}

	.number {
		font-variant-numeric: tabular-nums;
	}

	@media (width < 34rem) {
		.h .change {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.25rem;
		}
	}

	/* In columns: each field a group of columns, its name first, then what it
	   was and what it became, left to right. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 1.25rem;
		max-height: 100%;
	}

	.v .change {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
		max-height: 100%;
	}

	.v dt {
		font-size: 1rem;
	}

	.v dd,
	.v .items,
	.v .items li,
	.v .spelling,
	.v .review {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v dd {
		flex-direction: row;
		align-items: flex-start;
	}

	.v .items {
		flex-direction: row;
	}

	.v .roman,
	.v .cyr,
	.v .latin {
		writing-mode: vertical-lr;
		white-space: nowrap;
		font-size: 0.875rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}
</style>
