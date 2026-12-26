<script lang="ts">
	// What a suggestion proposes, large: a new word as an entry shows one, a correction as what the
	// spelling was and what it becomes, a split as what stays and what goes; under it what else
	// changes, field by field, and what the person wrote for it.
	import type { Snippet } from 'svelte';
	import type { Definition } from '#lib/definitions.ts';
	import { facts } from '#lib/entry/facts.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { SuggestionView } from '#lib/server/editorial/suggestions.ts';
	import { isBichig } from '#lib/shell/locale.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import { langOf } from '#lib/ui/html.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Word } from '#lib/words.ts';
	import { spellingIn, subjectOf, type SplitProposal } from './diff.ts';
	import DiffView from './DiffView.svelte';
	import LargeWord from './LargeWord.svelte';
	import Line from './Line.svelte';
	import type { PersonView } from './types.ts';
	import { KIND_LABEL, STATE_LABEL, STATE_TONE } from './words.ts';

	type Props = {
		view: Pick<SuggestionView, 'suggestion' | 'diff' | 'split' | 'stale' | 'current' | 'was'>;
		people: Readonly<Record<number, PersonView>>;
		/** Of the headword's heading. */
		level?: 1 | 2;
		/** Says its state, unless the list it stands in does. */
		state?: boolean;
		definitions?: readonly Definition[];
		aside?: Snippet;
		/** After what the person wrote. */
		children?: Snippet;
		/** What people say of it, after all of that. */
		more?: Snippet;
	};

	let {
		view,
		people,
		level = 1,
		state = true,
		definitions,
		aside,
		children,
		more
	}: Props = $props();

	const s = $derived(view.suggestion);
	const fresh = $derived(s.kind === 'new');
	const word = $derived(subjectOf(s));
	const respelled = $derived(view.diff.some((d) => d.field === 'bichig' && d.change === 'changed'));
	const was = $derived(respelled ? spellingIn(view.diff, 'before') : undefined);
	// Letters drawn alike are told apart by the romanization, on the bichig site too.
	const roman = $derived({ text: word.roman, lang: 'mn-Latn' });
	const line = $derived.by(() => {
		if (fresh) return [roman];
		const said = facts(word as Word);
		return isBichig() ? [roman, ...said] : said;
	});
	const restores = $derived(view.was === 'rejected');
	const SHOWN = ['lang', 'roman', 'bichig'];
	const others = $derived(view.diff.some((d) => d.change !== 'same' && !SHOWN.includes(d.field)));
</script>

<LargeWord {word} {was} facts={line} {level} {definitions} {aside} {more}>
	{#snippet over()}
		<span><Text of={KIND_LABEL[s.kind]} /></span>
		{#if state}
			<span class={STATE_TONE[s.state]}><Text of={STATE_LABEL[s.state]} /></span>
		{/if}
	{/snippet}

	{#if view.stale}
		<Notice tone="warning" title={m.ed_staleTitle} text={m.ed_staleText} />
	{/if}
	{#if view.split}
		<DiffView diff={view.split.keep} title={m.ed_splitKeep} fresh skip={['bichig']} />
		<DiffView
			diff={view.split.into}
			title={m.ed_splitInto}
			fresh
			skip={(s.proposal as SplitProposal).into.bichig === word.bichig ? ['bichig'] : []}
		/>
	{:else}
		{#if restores}<p><Text of={m.ed_restores} /></p>{/if}
		{#if others || !(was || restores)}
			<DiffView
				diff={view.diff}
				title={view.current ? m.ed_againstThen : undefined}
				{fresh}
				skip={fresh ? ['bichig', 'cyrillic'] : ['bichig']}
				empty={m.ed_changesNothing}
			/>
		{/if}
		{#if view.current}<DiffView
				diff={view.current}
				title={m.ed_againstNow}
				empty={m.ed_changesNothing}
			/>{/if}
	{/if}

	<dl class="lines">
		<Line label={m.ed_evidence}>
			{#if s.evidence}<p class="quoted" lang={langOf(s.evidence)}>{s.evidence}</p>
			{:else}<p class="none"><Text of={m.ed_noEvidence} /></p>{/if}
		</Line>
		{#if s.comment}
			<Line label={m.ed_fieldComment}>
				<p class="quoted" lang={langOf(s.comment)}>{s.comment}</p>
			</Line>
		{/if}
		<Line label={m.ed_author}>
			<Byline person={people[s.actor] ?? { id: s.actor, name: null }} at={s.createdAt} />
		</Line>
	</dl>

	{@render children?.()}
</LargeWord>

<style>
	p {
		margin: 0;
	}

	.none {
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
</style>
