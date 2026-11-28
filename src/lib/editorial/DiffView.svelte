<script lang="ts">
	// What a suggestion changes in an entry, field by field: what it was and what it becomes,
	// lists with what is added and removed. Fields it leaves as they are are not shown, nor the
	// language and the romanization, which follow from the rest. A new word (`fresh`) has no
	// before: its fields are listed as they will be. Across, one row a field; in the bichig
	// site, one column a field, read from the left.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { kindLabel, posLabel, sayNumbered } from '#lib/ui/format.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label, Message } from '#lib/ui/words.ts';
	import type { Kind, Pos } from '#lib/words.ts';
	import type { FieldDiff } from './diff.ts';

	type Props = {
		diff: readonly FieldDiff[];
		/** Its heading, if it has one. */
		title?: Label;
		/** Shown when nothing changes. */
		empty?: Label;
		/** A new word: what it will hold, with no before. */
		fresh?: boolean;
		class?: string;
	};

	let { diff, title, empty = m.ed_previewEmpty, fresh = false, class: className }: Props = $props();

	const vertical = isVertical();
	const headingId = $props.id();
	const HIDDEN = new Set(['lang', 'roman']);
	const filled = (d: FieldDiff) =>
		Array.isArray(d.after) ? d.after.length > 0 : d.after !== undefined && d.after !== '';
	const changed = $derived(
		diff.filter((d) => d.change !== 'same' && !HIDDEN.has(d.field) && (!fresh || filled(d)))
	);

	const FIELD: Record<FieldDiff['field'], Message> = {
		lang: m.language,
		bichig: m.ed_fieldBichig,
		roman: m.ed_fieldRoman,
		cyrillic: m.ed_fieldCyrillic,
		kind: m.ed_fieldKind,
		pos: m.ed_fieldPos,
		misspellings: m.ed_fieldMisspellings,
		unstableN: m.ed_fieldUnstableN,
		replacedBy: m.ed_fieldReplacedBy
	};
</script>

{#snippet value(field: FieldDiff['field'], v: string | number | boolean | undefined)}
	{#if v === undefined}<span class="none">—</span>
	{:else if field === 'bichig'}<Bichig text={String(v)} size="lg" />
	{:else if field === 'roman'}<code class="side" lang="mn-Latn">{v}</code>
	{:else if field === 'kind'}<Text of={kindLabel(v as Kind)} />
	{:else if field === 'pos'}<Text of={posLabel(v as Pos)} />
	{:else if field === 'unstableN'}<Text of={v ? m.ed_yes : m.ed_no} />
	{:else if field === 'lang'}<Text of={m.ed_langMn} />
	{:else if field === 'replacedBy'}<a class="figure" href={localize(`/w/${v}`)}>
			<Figure of={sayNumbered(Number(v))} />
		</a>
	{:else}<span class="side">{v}</span>{/if}
{/snippet}

<section
	class={['diff', vertical ? 'v' : 'h', className]}
	aria-labelledby={title ? headingId : undefined}
>
	{#if title}<h2 id={headingId} class="title"><Text of={title} /></h2>{/if}
	{#if changed.length === 0}
		<p class="empty"><Text of={empty} /></p>
	{:else}
		<ul class="fields">
			{#each changed as d (d.field)}
				<li class={['field', d.change]}>
					<span class="name"><Text of={FIELD[d.field]} /></span>
					{#if d.field === 'cyrillic'}
						<ul class="list side" lang="mn-Cyrl">
							{#each d.after as c, i (c)}
								<li class={[d.added.includes(c) && 'added', i === 0 && 'headword']}>
									{#if d.added.includes(c) && !fresh}<ins>{c}</ins>{:else}{c}{/if}
								</li>
							{/each}
							{#each d.removed as c (c)}<li class="removed"><del>{c}</del></li>{/each}
						</ul>
					{:else if d.field === 'misspellings'}
						<ul class="list">
							{#each d.after as s (s.bichig)}
								{@const added = d.added.some((a) => a.bichig === s.bichig)}
								<li class={[added && !fresh && 'added']}>
									<Bichig text={s.bichig} twin={s.roman} twinLang="mn-Latn" />
								</li>
							{/each}
							{#each d.removed as s (s.bichig)}
								<li class="removed">
									<del><Bichig text={s.bichig} twin={s.roman} twinLang="mn-Latn" /></del>
								</li>
							{/each}
						</ul>
					{:else if fresh}
						<span class="now">{@render value(d.field, d.after)}</span>
					{:else}
						<span class="was">
							<span class="tag"><Text of={m.ed_before} /></span>
							<del>{@render value(d.field, d.before)}</del>
						</span>
						<span class="now">
							<span class="tag"><Text of={m.ed_after} /></span>
							<ins>{@render value(d.field, d.after)}</ins>
						</span>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.diff {
		display: flex;
		gap: 0.75rem;
		min-width: 0;
	}

	.title {
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
	}

	.empty {
		margin: 0;
		color: var(--color-dim);
	}

	.fields,
	.list {
		display: flex;
		gap: 0.5rem 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.field {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem 1rem;
		padding: 0.625rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--color-wash);
	}

	.name {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 500;
	}

	.was,
	.now {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
	}

	.tag {
		color: var(--color-dim);
		font-size: 0.75rem;
	}

	ins,
	del {
		text-decoration: none;
	}

	ins {
		color: var(--color-ok);
	}

	del {
		color: var(--color-danger);
	}

	.removed del {
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}

	.headword {
		font-weight: 600;
	}

	.list li.added :global(.mongol) {
		color: var(--color-ok);
	}

	.list li.removed :global(.mongol) {
		color: var(--color-danger);
		opacity: 0.75;
	}

	.list li {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
	}

	.none {
		color: var(--color-dim);
	}

	/* Across: a row a field, its name first. */
	.h {
		flex-direction: column;
	}

	.h .fields {
		flex-direction: column;
	}

	.h .field {
		display: grid;
		grid-template-columns: minmax(8rem, max-content) minmax(0, 1fr) minmax(0, 1fr);
	}

	.h .field:has(.list) {
		grid-template-columns: minmax(8rem, max-content) minmax(0, 1fr);
	}

	.h .list {
		flex-wrap: wrap;
	}

	/* A phone: the field's name above, then before and after side by side. */
	@media (width < 36rem) {
		.h .field,
		.h .field:has(.list) {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		.h .name {
			grid-column: 1 / -1;
		}

		.h .field:has(.list) > :not(.name) {
			grid-column: 1 / -1;
		}
	}

	/* In columns: a column a field, read from the left. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .fields,
	.v .field,
	.v .was,
	.v .now {
		flex-direction: row;
		max-height: 100%;
	}

	.v .list {
		flex-direction: column;
		max-height: 100%;
		flex-wrap: wrap;
	}

	.v .side {
		writing-mode: vertical-lr;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}
</style>
