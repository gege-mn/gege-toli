<script lang="ts">
	// What waits for a reviewer or an editor, one at a time: the word large with all there is to
	// decide it by, the decision right beside it, and under them the rest of the queue on a shelf.
	// Enter ticks that it was read and, once more, goes forward with it, Delete opens what turning
	// it down asks for, the arrows go to the ones before and after it. Entries that nobody has
	// checked wait for an editor in a part of their own, where Enter says that a word is right and
	// the word stays: the one after it is always asked for.
	import { goto } from '$app/navigation';
	import Decide from '#lib/editorial/Decide.svelte';
	import Decision from '#lib/editorial/Decision.svelte';
	import { errorText, type Refused } from '#lib/editorial/errors.ts';
	import Older from '#lib/editorial/Older.svelte';
	import { listPath } from '#lib/editorial/paths.ts';
	import Proposed from '#lib/editorial/Proposed.svelte';
	import QuickCheck from '#lib/editorial/QuickCheck.svelte';
	import { DONE, seoText, STATE_LABEL, STATE_NEXT } from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Column from '#lib/shelf/Column.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { statusLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();

	type Query = { tab?: string; set?: string; before?: number | null; at?: number | null };
	const path = (q: Query) => listPath('/review', q);
	/** The address of one in this part of the queue. */
	const to = (at: number) => localize(path({ tab: data.tab, before: data.before, at }));

	const unchecked = $derived({
		href: localize(path({ tab: 'unchecked' })),
		label: statusLabel('unchecked'),
		current: data.tab === 'unchecked'
	});
	const tabs = $derived([
		...(
			[
				['open', STATE_LABEL.open],
				['proposed', STATE_LABEL.proposed],
				['pending', STATE_LABEL.pending],
				['split', m.ed_tabSplit]
			] as const
		).map(([tab, label]) => ({
			href: localize(path({ tab })),
			label,
			count: data.counts[tab],
			current: data.tab === tab
		})),
		...(data.editor ? [unchecked] : [])
	]);
	const part = $derived(tabs.find((tab) => tab.current)!);
	/** Each from its start; the tab itself goes on from the word confirmed last. */
	const sets = $derived(
		(
			[
				['words', m.set_words],
				['people', m.set_people],
				['names', m.set_others]
			] as const
		).map(([set, label]) => ({
			href: localize(path({ tab: 'unchecked', set })),
			label,
			current: data.set === set
		}))
	);

	const after = $derived(data.queue[data.rest]);
	const before = $derived(
		data.queue.slice(0, data.rest).findLast((one) => one.id !== data.at)?.id ?? data.back
	);
	const previous = $derived(before === null ? undefined : to(before));
	const older = $derived(
		data.next === null ? undefined : localize(path({ tab: data.tab, before: data.next }))
	);
	const next = $derived(after ? to(after.id) : older);

	const offer = $derived(data.suggestion?.offer);
	/** Whether there is anything this person may do with it. */
	const acts = $derived(
		offer &&
			(offer.may.accept ||
				offer.may.agree ||
				offer.may.propose ||
				offer.may.reject ||
				offer.may.withdraw)
	);
	const cast = $derived(
		[
			{ label: m.ed_votesFor, n: data.suggestion?.votes.up ?? 0 },
			{ label: m.ed_votesAgainst, n: data.suggestion?.votes.down ?? 0 }
		].filter((votes) => votes.n > 0)
	);
	// A form posts to the one it is about, so that without JavaScript a refusal comes back to it.
	const post = $derived(`${listPath('', { tab: data.tab, before: data.before, at: data.at })}&`);

	const done = $derived(data.done ? DONE[data.done] : undefined);
	// Without JavaScript a refusal may come back once another has decided the suggestion, and the
	// page has gone on to the next: it is not about that one.
	const refused = $derived(form as Refused | null);
	const here = $derived(refused?.n === data.at ? refused : null);

	let decide = $state<Record<'press' | 'decline', () => void>>();
	let quick = $state<Record<'confirm' | 'correct' | 'skip' | 'back', () => void>>();

	function go(href: string | undefined) {
		// Built by localize(), as every link is; resolve() takes only routes this build has.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		if (href) void goto(href);
	}

	const decline = () => (quick ? quick.correct() : decide?.decline());
	const KEYS: Record<string, () => void> = {
		Enter: () => (quick ? quick.confirm() : decide?.press()),
		Delete: decline,
		Backspace: decline,
		ArrowLeft: () => (quick ? quick.back() : go(previous)),
		ArrowRight: () => (quick ? quick.skip() : go(next))
	};

	/** The keys are the page's while nothing that has its own use for them holds the focus. */
	function keydown(event: KeyboardEvent) {
		const press = KEYS[event.key];
		if (!press || event.repeat || event.defaultPrevented) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const typed = 'input, select, textarea, dialog, [popover]';
		const pressed = `${typed}, a, button, summary`;
		const own = event.key === 'Enter' ? pressed : typed;
		if (event.target instanceof Element && event.target.closest(own)) return;
		event.preventDefault();
		press();
	}
</script>

<svelte:window onkeydown={keydown} />

<Seo
	title={seoText(m.review)}
	description={seoText(m.ed_reviewDescription)}
	bgTitle={m.review}
	bgDescription={m.ed_reviewLead}
	path={path({ tab: data.tab, set: data.set ?? undefined, before: data.before })}
	index={false}
/>

{#snippet around()}
	{#if previous || next}
		<p class="around">
			{#if previous}
				<a href={previous} rel="prev" aria-keyshortcuts="ArrowLeft">
					<kbd aria-hidden="true">←</kbd><Text of={m.previous} />
				</a>
			{/if}
			{#if next}
				<a href={next} rel="next" aria-keyshortcuts="ArrowRight">
					<Text of={m.next} /><kbd aria-hidden="true">→</kbd>
				</a>
			{/if}
		</p>
	{/if}
{/snippet}

<Page title={m.review} quiet>
	{#snippet head()}
		<div class={['parts', vertical && 'v']}>
			<TabLinks label={m.ed_tabs} {tabs} />
			{#if data.tab === 'unchecked'}<TabLinks label={m.part_all} tabs={sets} />{/if}
		</div>
	{/snippet}

	<div class={['queue', vertical ? 'v' : 'h']}>
		{#if done}<Notice tone="success" text={done} live />{/if}
		{#if refused && !here}<Notice tone="error" text={errorText(refused.errors?.form)} />{/if}

		{#if data.suggestion}
			{#key data.at}
				{@const { view, people, definitions, comments, version, offer } = data.suggestion}
				{@const s = view.suggestion}
				<Proposed {view} {people} {definitions} level={2} state={false}>
					<Decision suggestion={s} {people} />
					<p class="more">
						{#each cast as votes (votes.label)}
							<span class="cast">
								<Text of={votes.label} />
								<span class="figure">{formatCount(votes.n)}</span>
							</span>
						{/each}
						<a href={localize(`/suggestions/${s.id}#comments`)}>
							<Text of={m.ed_comments} />
							{#if comments > 0}<span class="figure">{formatCount(comments)}</span>{/if}
						</a>
						{#if s.wordId !== null}
							<a href={localize(`/w/${s.wordId}`)}><Text of={m.ed_seeWord} /></a>
						{/if}
					</p>

					{#snippet aside()}
						<div class="aside">
							{#if offer.needsSecond && offer.may.accept}
								<p class="note"><Text of={m.ed_confirmedNote} /></p>
							{:else if !acts}
								<p class="note"><Text of={STATE_NEXT[s.state]} /></p>
							{/if}
							<Decide
								bind:this={decide}
								kind={s.kind}
								{offer}
								{version}
								refused={here}
								to={post}
								keys
							>
								{#snippet extra()}
									<input type="hidden" name="n" value={s.id} />
									{#if after}<input type="hidden" name="next" value={after.id} />{/if}
								{/snippet}
							</Decide>
							{@render around()}
						</div>
					{/snippet}
				</Proposed>
			{/key}
		{:else if data.entry}
			<QuickCheck
				bind:this={quick}
				{...data.entry}
				to={post}
				here={to(data.entry.one.word.id)}
				{previous}
				{next}
				several={data.tab === 'split'}
				editor={data.editor}
				refused={here}
			/>
		{:else}
			<EmptyState title={m.ed_queueEmpty} text={m.ed_queueEmptyHint}>
				{#snippet action()}
					{#if data.editor && data.tab !== 'unchecked'}
						<Button label={m.ed_checkWords} href={unchecked.href} variant="primary" />
					{/if}
				{/snippet}
			</EmptyState>
		{/if}

		<!-- Under a word that is seen to no other is held out: the next one is asked for. -->
		{#if !data.entry?.settled}
			{#if data.queue.length > 1}
				<nav aria-label={spoken(part.label)}>
					<ol>
						{#each data.queue as one (one.id)}
							<li>
								<a href={to(one.id)} aria-current={one.id === data.at ? 'true' : undefined}>
									<Column
										bichig={one.bichig}
										caption={one.cyrillic}
										columns={2}
										marked={one.id === data.at}
									/>
								</a>
							</li>
						{/each}
					</ol>
				</nav>
			{/if}
			<Older
				newest={data.before === null ? undefined : localize(path({ tab: data.tab }))}
				{older}
			/>
		{/if}
	</div>
</Page>

<style>
	.queue {
		display: grid;
		gap: 2rem;
	}

	.parts {
		display: grid;
		gap: 0.25rem;
	}

	.parts.v {
		gap: 2rem;
	}

	p,
	ol {
		margin: 0;
	}

	/* As a `Rack` stands: a row is as deep as its longest word. */
	ol {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--column), 1fr));
		padding: 0;
		list-style: none;
	}

	li,
	li a,
	li :global(.column) {
		display: grid;
		grid-row: span 2;
		grid-template-rows: subgrid;
	}

	li {
		padding-bottom: 0.875rem;
		border-top: 1px solid var(--color-hairline);
	}

	li a {
		color: inherit;
		text-decoration: none;
	}

	li :global(.column) {
		justify-items: center;
		align-items: start;
	}

	li :global(.hung) {
		--hung: 7.5rem;
		min-height: 0;
		padding-bottom: 0.5rem;
	}

	li a:hover :global(:is(.column, .caption)) {
		color: var(--color-acc);
	}

	li a:focus-visible {
		outline-offset: -4px;
	}

	.aside {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
	}

	.note {
		line-height: 1.5;
	}

	.more,
	.around {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
	}

	/* The one before at the left, the one after at the right, as they stand in the queue. */
	.around {
		justify-content: space-between;
		width: 100%;
	}

	.around [rel='next'] {
		margin-left: auto;
	}

	:is(.more, .around) :is(a, .cast) {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		color: var(--color-dim);
		text-decoration: none;
	}

	.h :is(.more, .around) a {
		font-weight: 550;
	}

	:is(.more, .around) a:hover {
		color: var(--color-acc);
	}

	a > .figure {
		font-weight: 400;
	}

	kbd {
		font-family: inherit;
		font-weight: 400;
	}

	.v .note {
		--down: 16rem;
		font-size: 1.1875rem;
	}

	.v :is(.more, .around) :is(a, .cast) {
		flex-direction: column;
		min-width: 2rem;
		font-size: 1.1875rem;
	}

	.v :is(.more, .around) :global(.mongol) {
		--leading: 1.3;
	}

	/* A key is of use to who has one. */
	@media not ((hover: hover) and (pointer: fine)) {
		kbd {
			display: none;
		}
	}
</style>
