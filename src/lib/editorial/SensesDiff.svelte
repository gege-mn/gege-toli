<script lang="ts">
	// What a change does to a definition: each sense and set phrase that is new, gone, moved or put
	// differently, with the words that changed marked in it, and how many stay as they are. A new
	// definition is given as it will be, and one taken out as it was. In a list (`brief`) long texts
	// are cut to what changed, and only the first of many changes are shown.
	import type { Phrase, Sense } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Part from '#lib/ui/Part.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say, spoken, type Label } from '#lib/ui/words.ts';
	import {
		brief as shortened,
		diffPhrases,
		diffSenses,
		diffText,
		type Change
	} from './senses-diff.ts';

	type Props = {
		/** None for a new one. */
		before: readonly Sense[];
		/** None once it is taken out. */
		after: readonly Sense[];
		title?: Label;
		/** Said when nothing changes. */
		empty?: Label;
		brief?: boolean;
		class?: string;
	};

	let {
		before,
		after,
		title,
		empty = m.ed_changesNothing,
		brief = false,
		class: className
	}: Props = $props();

	const vertical = isVertical();
	/** How many changes a list shows, of the senses and of each one's phrases. */
	const FEW = 3;

	const fresh = $derived(before.length === 0);
	const numbered = $derived(Math.max(before.length, after.length) > 1);
	const senses = $derived(
		diffSenses(before, after).map((change) => ({
			...change,
			n: (change.after ? after.indexOf(change.after) : before.indexOf(change.before!)) + 1
		}))
	);
	const isKept = ({ change, moved }: Change<unknown>) => change === 'same' && !moved;
	const changed = $derived(senses.filter((sense) => !isKept(sense)));
	const kept = $derived(senses.length - changed.length);
	const few = <T,>(list: readonly T[]) => (brief ? list.slice(0, FEW) : list);

	const joined = (list: readonly string[] | undefined, by: string) => list?.join(by) ?? '';
	const pieces = (was: string, is: string) =>
		brief ? shortened(diffText(was, is)) : diffText(was, is);
</script>

<!-- What a text was and is stands without a space between its pieces but their own. -->
{#snippet text(was = '', is = '')}
	{#each pieces(was, is) as { change, text }, i (i)}{#if change === 'same' || (fresh && change === 'added')}{text}{:else if change === 'added'}<ins>
				<span class="vh">{spoken(m.history_added)}: </span>{text}
			</ins>{:else}<del>
				<span class="vh">{spoken(m.history_removed)}: </span>{text}
			</del>{/if}{/each}
{/snippet}

{#snippet dim(was: string, is: string)}
	{#if was || is}<span class="dim">{@render text(was, is)}</span>{/if}
{/snippet}

{#snippet movedMark()}
	<span class="moved"><Text of={m.ed_moved} /></span>
{/snippet}

{#snippet phrase({ before: was, after: is, moved }: Change<Phrase>)}
	<li>
		<b>{@render text(was?.text, is?.text)}</b>
		{#if was?.meaning || is?.meaning}<span>{@render text(was?.meaning, is?.meaning)}</span>{/if}
		{@render dim(joined(was?.examples, '; '), joined(is?.examples, '; '))}
		{#if moved}{@render movedMark()}{/if}
	</li>
{/snippet}

{#snippet sense({ before: was, after: is, moved, change, n }: (typeof senses)[number])}
	{@const phrases = change === 'same' ? [] : diffPhrases(was, is)}
	{@const others = phrases.filter((one) => !isKept(one))}
	<li class={[numbered && 'numbered']}>
		{#if numbered}<span class="n">{n}</span>{/if}
		<div class="sense">
			<p>
				{#if moved}{@render movedMark()}{/if}
				{@render dim(joined(was?.tags, ', '), joined(is?.tags, ', '))}
				{@render text(was?.text, is?.text)}
			</p>
			{#if was?.examples || is?.examples}
				<p>{@render dim(joined(was?.examples, '; '), joined(is?.examples, '; '))}</p>
			{/if}
			{#if others.length > 0}
				<ul>
					{#each few(others) as one, i (i)}{@render phrase(one)}{/each}
				</ul>
			{/if}
			{#if brief && others.length > FEW}
				<p class="rest"><Text of={say(m.entry_morePhrases, { count: others.length - FEW })} /></p>
			{:else if !brief && phrases.length > others.length}
				<p class="rest">
					<Text of={say(m.ed_samePhrases, { count: phrases.length - others.length })} />
				</p>
			{/if}
		</div>
	</li>
{/snippet}

{#snippet all()}
	{#if changed.length > 0}
		<ol>
			{#each few(changed) as one, i (i)}{@render sense(one)}{/each}
		</ol>
		{#if brief && changed.length > FEW}
			<p class="rest"><Text of={say(m.entry_moreMeanings, { count: changed.length - FEW })} /></p>
		{:else if !brief && kept > 0}
			<p class="rest"><Text of={say(m.ed_sameMeanings, { count: kept })} /></p>
		{/if}
	{:else}
		<p class="rest"><Text of={empty} /></p>
	{/if}
{/snippet}

<div class={['senses', vertical && 'v', brief && 'brief', className]} lang="mn-Cyrl">
	{#if title}<Part {title} small>{@render all()}</Part>{:else}{@render all()}{/if}
</div>

<style>
	.senses {
		min-width: 0;
		max-width: 44rem;
		font-size: 1.125rem;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.brief {
		font-size: 1rem;
	}

	ol,
	ul {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ul {
		gap: 0.375rem;
		margin-top: 0.375rem;
		font-size: 0.9em;
	}

	p {
		margin: 0;
	}

	.numbered {
		display: grid;
		grid-template-columns: 1.75rem minmax(0, 1fr);
	}

	.n,
	.dim,
	.rest,
	.moved {
		color: var(--color-dim);
	}

	.n {
		font-variant-numeric: tabular-nums;
	}

	.dim,
	.rest {
		font-size: 0.9em;
	}

	.rest {
		margin-top: 0.5rem;
	}

	.moved {
		font-size: 0.8125rem;
	}

	b {
		font-weight: 600;
	}

	ins {
		color: var(--color-acc);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
	}

	del {
		color: var(--color-dim);
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}

	/* What went and what came in its place are two words. */
	del + ins {
		margin-left: 0.25em;
	}

	.v :is(.rest, .moved) :global(.mongol) {
		--leading: 1.35;
		font-size: 1.125rem;
	}
</style>
