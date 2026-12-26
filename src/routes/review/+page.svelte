<script lang="ts">
	// What waits for a reviewer or an editor, one at a time: the word large with all there is to
	// decide it by, the decision right beside it, and under them the rest of the queue on a shelf.
	// Enter ticks that it was read and, once more, goes forward with it, Delete opens what turning
	// it down asks for, the arrows go to the ones before and after it.
	import { goto } from '$app/navigation';
	import Decide from '#lib/editorial/Decide.svelte';
	import Decision from '#lib/editorial/Decision.svelte';
	import { errorText, type Refused } from '#lib/editorial/errors.ts';
	import LargeWord from '#lib/editorial/LargeWord.svelte';
	import Older from '#lib/editorial/Older.svelte';
	import { listPath } from '#lib/editorial/paths.ts';
	import Proposed from '#lib/editorial/Proposed.svelte';
	import { DONE, seoText, STATE_LABEL, STATE_NEXT } from '#lib/editorial/words.ts';
	import { facts } from '#lib/entry/facts.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Column from '#lib/shelf/Column.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Act from '#lib/ui/Act.svelte';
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

	type Query = { tab?: string; before?: number | null; at?: number };
	const path = (q: Query) => listPath('/review', q);
	/** The address of one in this part of the queue. */
	const to = (at: number) => localize(path({ tab: data.tab, before: data.before, at }));

	const tabs = $derived(
		(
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
		}))
	);
	const part = $derived(tabs.find((tab) => tab.current)!);

	const place = $derived(data.queue.findIndex((one) => one.id === data.at));
	const after = $derived(data.queue[place + 1]);
	const previous = $derived(place > 0 ? to(data.queue[place - 1].id) : undefined);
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

	let decide = $state<{ press: () => void; decline: () => void }>();

	function go(href: string | undefined) {
		// Built by localize(), as every link is; resolve() takes only routes this build has.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		if (href) void goto(href);
	}

	const KEYS: Record<string, () => void> = {
		Enter: () => decide?.press(),
		Delete: () => decide?.decline(),
		Backspace: () => decide?.decline(),
		ArrowLeft: () => go(previous),
		ArrowRight: () => go(next)
	};

	/** The keys are the page's while nothing that has its own use for them holds the focus. */
	function keydown(event: KeyboardEvent) {
		const press = KEYS[event.key];
		if (!press || event.repeat || event.defaultPrevented) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const busy = 'a, button, input, select, textarea, summary, dialog, [popover]';
		if (event.target instanceof Element && event.target.closest(busy)) return;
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
	path={path({ tab: data.tab, before: data.before })}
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
	{#snippet head()}<TabLinks label={m.ed_tabs} {tabs} />{/snippet}

	<div class={['queue', vertical ? 'v' : 'h']}>
		{#if done}<Notice tone="success" text={done} live />{/if}
		{#if refused && !here}<Notice tone="error" text={errorText(refused.errors?.form)} />{/if}

		{#key data.at}
			{#if data.suggestion}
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
							<Decide bind:this={decide} {offer} {version} refused={here} to={post} keys>
								{#snippet extra()}
									<input type="hidden" name="n" value={s.id} />
									{#if after}<input type="hidden" name="next" value={after.id} />{/if}
								{/snippet}
							</Decide>
							{@render around()}
						</div>
					{/snippet}
				</Proposed>
			{:else if data.entry}
				{@const { word, definitions } = data.entry}
				<LargeWord {word} facts={facts(word)} {definitions} level={2}>
					{#snippet over()}<Text of={statusLabel(word.status)} />{/snippet}
					<p class="more">
						<a href={localize(`/w/${word.id}`)}><Text of={m.ed_seeWord} /></a>
					</p>
					{#snippet aside()}
						<div class="aside">
							<p class="note"><Text of={m.ed_splitHint} /></p>
							{#if data.editor}
								<Button
									label={m.ed_splitTitle}
									href={localize(`/w/${word.id}/split`)}
									variant="primary"
								/>
							{/if}
							<Act label={m.ed_suggestTitle} href={localize(`/w/${word.id}/suggest`)} />
							{@render around()}
						</div>
					{/snippet}
				</LargeWord>
			{:else}
				<EmptyState title={m.ed_queueEmpty} text={m.ed_queueEmptyHint} />
			{/if}
		{/key}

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
		<Older newest={data.before === null ? undefined : localize(path({ tab: data.tab }))} {older} />
	</div>
</Page>

<style>
	.queue {
		display: grid;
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
