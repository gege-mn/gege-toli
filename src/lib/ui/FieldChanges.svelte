<script lang="ts">
	// What changed in an entry, one line each, said as a person would say it:
	// "changed the spelling" with the old one faded and the new one beside it,
	// "added misspellings" with them, "checked by" with who and when. A field
	// with no old value (an entry's first state) shows only what it became.
	// The language field, which is the same for every entry, is not shown. In
	// the bichig site each line stands as a group of columns, its words first.
	import { BASIS_TERMS } from '#lib/content/glossary.ts';
	import type { Contributor } from '#lib/contributors.ts';
	import type { FieldChange } from '#lib/diff.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import type { Kind, Pos, Status } from '#lib/words.ts';
	import Bichig from './Bichig.svelte';
	import { FIELD_LABEL } from './events.ts';
	import Figure from './Figure.svelte';
	import { kindLabel, posLabel, sayNumbered, termLabel } from './format.ts';
	import Icon from './Icon.svelte';
	import { letterLength } from './length.ts';
	import Misspellings from './Misspellings.svelte';
	import StatusBadge from './StatusBadge.svelte';
	import PersonName from './PersonName.svelte';
	import Text from './Text.svelte';
	import When from './When.svelte';
	import type { Label } from './words.ts';

	type Props = {
		changes: readonly FieldChange[];
		people?: Readonly<Record<number, { id: number; name: Contributor['name'] | null }>>;
		/** The entry's own spelling, which its misspellings are marked against. */
		right?: { bichig: string; roman: string };
		class?: string;
	};

	let { changes, people = {}, right, class: className }: Props = $props();

	const vertical = isVertical();
	const who = (id: number) => people[id] ?? { id, name: null };
	const shown = $derived(changes.filter((c) => c.field !== 'lang'));

	type Line = { key: string; label: Label; change: FieldChange; part?: 'added' | 'removed' };
	const lines = $derived(
		shown.flatMap((c): Line[] => {
			const first =
				'from' in c && (c.from === undefined || (Array.isArray(c.from) && !c.from.length));
			switch (c.field) {
				case 'bichig':
					return [
						{ key: c.field, label: first ? FIELD_LABEL.bichig : m.history_bichigChanged, change: c }
					];
				case 'roman':
					return [
						{ key: c.field, label: first ? FIELD_LABEL.roman : m.history_romanChanged, change: c }
					];
				case 'cyrillic':
					if (first) return [{ key: c.field, label: FIELD_LABEL.cyrillic, change: c }];
					if (c.added.length === 0 && c.removed.length === 0)
						return [{ key: c.field, label: m.history_cyrillicChanged, change: c }];
					return [
						...(c.added.length
							? [{ key: 'cyr+', label: m.history_cyrillicAdded, change: c, part: 'added' as const }]
							: []),
						...(c.removed.length
							? [
									{
										key: 'cyr-',
										label: m.history_cyrillicRemoved,
										change: c,
										part: 'removed' as const
									}
								]
							: [])
					];
				case 'misspellings':
					return [
						...(c.added.length
							? [
									{
										key: 'mis+',
										label: m.history_misspellingsAdded,
										change: c,
										part: 'added' as const
									}
								]
							: []),
						...(c.removed.length
							? [
									{
										key: 'mis-',
										label: m.history_misspellingsRemoved,
										change: c,
										part: 'removed' as const
									}
								]
							: [])
					];
				case 'status':
					return [
						{ key: c.field, label: first ? FIELD_LABEL.status : m.history_statusChanged, change: c }
					];
				case 'review':
					return [
						{ key: c.field, label: c.to ? m.history_reviewed : m.history_reviewRemoved, change: c }
					];
				default:
					return [{ key: c.field, label: FIELD_LABEL[c.field], change: c }];
			}
		})
	);
</script>

{#snippet arrow()}<span class="arrow" aria-hidden="true">
		<Icon name="arrow-right" size={16} />
	</span>{/snippet}

{#snippet plain(value: string | number | boolean | undefined, field: string)}
	{#if value === undefined}
		<span class="none"><Text of={m.history_none} /></span>
	{:else if field === 'status'}
		<StatusBadge status={value as Status} />
	{:else if field === 'kind'}
		<span class="term"><Text of={kindLabel(value as Kind)} /></span>
	{:else if field === 'pos'}
		<span class="term"><Text of={posLabel(value as Pos)} /></span>
	{:else if field === 'unstableN'}
		<span class="term"><Text of={m.history_yes} /></span>
	{:else if field === 'replacedBy'}
		<a class="ref" href={localize(`/w/${value}`)}>
			<Figure of={sayNumbered(Number(value))} />
		</a>
	{:else}
		<span class="latin" lang="en">{value}</span>
	{/if}
{/snippet}

{#snippet spelling(s: { bichig: string; roman: string }, old = false)}
	<span class={['spelling', old && 'old']} style:--length={letterLength(s.bichig)}>
		<Bichig text={s.bichig} twin={s.roman} twinLang="mn-Latn" size="1em" />
	</span>
{/snippet}

<ul class={['changes', vertical ? 'v' : 'h', className]}>
	{#each lines as line (line.key)}
		{@const c = line.change}
		<li class={['line', line.part]}>
			<span class="what"><Text of={line.label} /></span>
			<span class="values">
				{#if c.field === 'bichig'}
					{#if c.from}{@render spelling(c.from, true)}{@render arrow()}{/if}
					{@render spelling(c.to)}
				{:else if c.field === 'roman'}
					{#if c.from}<span class="latin old" lang="mn-Latn">{c.from}</span>{@render arrow()}{/if}
					<span class="latin" lang="mn-Latn">{c.to}</span>
				{:else if c.field === 'cyrillic'}
					{#if line.part === 'added'}
						<span class="cyr" lang="mn-Cyrl">{c.added.join(', ')}</span>
					{:else if line.part === 'removed'}
						<span class="cyr old" lang="mn-Cyrl">{c.removed.join(', ')}</span>
					{:else}
						{#if c.from.length > 0}<span class="cyr old" lang="mn-Cyrl">
								{c.from.join(', ')}
							</span>{@render arrow()}{/if}
						<span class="cyr" lang="mn-Cyrl">{c.to.join(', ')}</span>
					{/if}
				{:else if c.field === 'misspellings'}
					{@const list = line.part === 'added' ? c.added : c.removed}
					{#if right}
						<Misspellings wrong={list} {right} />
					{:else}
						{#each list as w (w.bichig)}
							<span class="wrong">
								<span class="mark" aria-hidden="true"><Icon name="close" size={12} /></span>
								{@render spelling(w, line.part === 'removed')}
								<span class="latin" lang="mn-Latn" aria-hidden="true">{w.roman}</span>
							</span>
						{/each}
					{/if}
				{:else if c.field === 'review'}
					{#if c.to}
						<span class="review">
							<PersonName person={who(c.to.by)} link />
							<When at={c.to.date} />
							{#if c.to.basis === 'rule'}<span class="term">
									<Text of={termLabel(BASIS_TERMS.rule)} />
								</span>{/if}
						</span>
					{/if}
				{:else}
					{#if c.from !== undefined}<span class="old">
							{@render plain(c.from, c.field)}
						</span>{@render arrow()}{/if}
					{@render plain(c.to, c.field)}
				{/if}
			</span>
		</li>
	{/each}
</ul>

<style>
	.changes {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}

	.what {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.values {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
		min-width: 0;
	}

	.arrow {
		display: inline-flex;
		color: var(--color-dim);
	}

	/* What it was, faded with a solid colour: a see-through ink would show
	   darker where the strokes of a letter overlap. */
	.old {
		color: color-mix(in srgb, var(--color-ink) 45%, var(--color-paper));
	}

	.removed .cyr,
	.removed .spelling {
		text-decoration: line-through;
	}

	.spelling {
		--leading: 1.4;
		--hyphen: currentColor;
		display: inline-flex;
		font-size: clamp(1rem, calc(9rem / var(--length)), 1.75rem);
	}

	.spelling :global(.mongol) {
		white-space: nowrap;
	}

	.wrong {
		display: inline-flex;
		align-items: flex-start;
		gap: 0.25rem;
		color: var(--color-danger);
	}

	.removed .wrong {
		color: color-mix(in srgb, var(--color-danger) 45%, var(--color-paper));
	}

	.wrong .latin {
		align-self: center;
		font-size: 0.875rem;
	}

	.mark {
		display: grid;
		place-items: center;
		width: 1rem;
		height: 1rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-danger) 14%, var(--color-paper));
	}

	.cyr {
		font-weight: 600;
	}

	.review {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.625rem;
	}

	.none,
	.term {
		color: var(--color-ink);
	}

	.ref {
		display: inline-flex;
		align-items: center;
		min-width: 1.5rem;
		min-height: 1.5rem;
		color: var(--color-acc);
		text-decoration: none;
	}

	/* In columns: each line a group of columns, its words first, then what it
	   was and what it became, left to right. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 1.25rem;
		max-height: 100%;
	}

	.v .line,
	.v .values,
	.v .review,
	.v .wrong {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .wrong {
		flex-direction: column;
		align-items: center;
	}

	.v .what {
		font-size: 1rem;
	}

	.v .arrow {
		padding-top: 0.25rem;
	}

	.v .cyr,
	.v .latin,
	.v .review :global(a),
	.v .review :global(time) {
		writing-mode: vertical-lr;
		white-space: nowrap;
		font-size: 0.9375rem;
	}

	.v .spelling {
		font-size: clamp(1rem, calc(14rem / var(--length)), 1.625rem);
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}
</style>
