<script lang="ts">
	// The frame of the pages about one word. At the left the word itself, large, with the one thing
	// most come for, a button that copies it; at the right what it is called, what it is and the
	// words written like it, and under them what is known of it. Of a word with much to say that
	// stands in tabs, each with its own address: what it means, its set phrases, how it is written
	// and its history. Of any other all of it stands on one page. At the end is the shelf it
	// stands on. On the bichig site what names the word stands under it, and the tabs, one under
	// another, between that and what they open.
	import { tick, type Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import type { CreditedDefinition } from '#lib/definitions.ts';
	import { errorText, type Refused } from '#lib/editorial/errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { EntryPage } from '#lib/server/entry-page.ts';
	import { atLeast, type SessionUser } from '#lib/session.ts';
	import Shelf from '#lib/shelf/Shelf.svelte';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Copy from '#lib/ui/Copy.svelte';
	import { longestPart } from '#lib/ui/hyphen.ts';
	import { lengthOf } from '#lib/ui/length.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say, spoken } from '#lib/ui/words.ts';
	import { FEW, toldApart } from './alike.ts';
	import { citation } from './cite.ts';
	import CopyRow from './CopyRow.svelte';
	import MeaningEdits from './MeaningEdits.svelte';
	import Meanings from './Meanings.svelte';
	import Phrases from './Phrases.svelte';
	import { creditOf, groupsOf, isTabbed, lettered, meaningsOf, phrasesOf } from './senses.ts';
	import { tabOf, tabPath, type Tab } from './tabs.ts';
	import Title from './Title.svelte';
	import Vouch from './Vouch.svelte';
	import Which from './Which.svelte';
	import Written from './Written.svelte';

	type Props = {
		data: EntryPage & {
			user: SessionUser | null;
			/** The definition that what another word says of this one is from. */
			saidIn?: Pick<CreditedDefinition, 'n' | 'writers'> | null;
		};
		/** What its page was asked for; a word without tabs has all but its history in one. */
		tab: Tab;
		/** What came of vouching for it. */
		refused?: Refused | null;
		/** Its history. */
		children?: Snippet;
	};

	let { data, tab, refused, children }: Props = $props();

	const vertical = isVertical();
	const word = $derived(data.word);
	const rejected = $derived(word.status === 'rejected');
	/** The spelling a rejected one was replaced by, at the end of the chain. */
	const right = $derived(rejected ? (data.onward ?? data.replacement) : null);

	const groups = $derived(groupsOf(data.definitions));
	const meanings = $derived(meaningsOf(groups));
	const tabbed = $derived(!rejected && isTabbed(groups));
	const open = $derived(tabbed || tab === 'history' ? tab : 'meanings');
	const tabs = $derived(
		(
			[
				['meanings', m.entry_meaning, meanings.length],
				['phrases', m.entry_phrases, phrasesOf(groups).length],
				['spelling', m.entry_spelling],
				['history', m.word_history]
			] as const
		).map(([name, label, count]) => ({
			href: localize(tabPath(word.id, name)),
			label,
			count,
			current: name === open
		}))
	);
	/** What another word's phrase says this one means, where the dictionary does not define it. */
	const borrowed = $derived(
		data.said?.phrase.meaning
			? [
					{
						form: word.cyrillic[0],
						senses: lettered(data.said.phrase.meaning).map((text) => ({
							text,
							...(data.saidIn && { credit: creditOf(data.saidIn) })
						}))
					}
				]
			: []
	);

	const others = $derived([...data.alike, ...data.homographs]);
	const which = $derived(
		others.length > 0 && others.length < FEW
			? toldApart([{ ...word, gist: meanings[0]?.sense.text }, ...others])
			: []
	);
	/** A short phrase stands in one column, as it is read; a long one in as many as it takes. */
	const columns = $derived(lengthOf(word.bichig) <= 3.6 ? 1 : 4);
	/** Whether its name would be small beside the button on a phone. */
	const long = $derived(longestPart(word.cyrillic[0]) > 11);

	/** An editor changes an entry at once, where others suggest a change to it. */
	const editor = $derived(!!data.user && atLeast(data.user.role, 'editor'));
	const unchecked = $derived(word.status === 'unchecked');
	/** Whether what can be done about a spelling nobody has checked stands with the news of it. */
	const asks = $derived(unchecked && (editor || (!tabbed && !word.names?.includes('person'))));
	const cited = $derived(citation(word));

	let body = $state<HTMLElement>();

	// Another tab begins at its top, and the keyboard goes on from the one that was pressed, also
	// where that is another page, which begins without a place for it.
	afterNavigate(({ from, to, type }) => {
		if (type === 'enter' || type === 'popstate' || !from || !to || !tabbed) return;
		const same = from.params?.id === to.params?.id && from.route.id?.startsWith('/w/[id]');
		if (!same || (from.route.id === to.route.id && tabOf(from.url) === tabOf(to.url))) return;
		void tick().then(() => {
			if (body && body.getBoundingClientRect().top < 0) body.scrollIntoView();
			if (document.activeElement === document.body)
				body?.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
		});
	});
</script>

{#snippet edits()}
	{#if editor}
		{#if unchecked && tabbed && open !== 'spelling'}
			<a href={localize(tabPath(word.id, 'spelling'))}><Text of={m.word_check} /></a>
		{/if}
		<a href={localize(`/admin/entry/${word.id}`)}><Text of={m.admin_editTitle} /></a>
		{#if !rejected && word.cyrillic.length > 1}
			<a href={localize(`/w/${word.id}/split`)}><Text of={m.ed_splitTitle} /></a>
		{/if}
		{#if data.waiting}
			{@const { count, tab } = data.waiting}
			<a href={localize(`/suggestions?entry=${word.id}${tab === 'open' ? '' : `&tab=${tab}`}`)}>
				<Text of={m.word_openSuggestions} /><span class="figure">{count}</span>
			</a>
		{/if}
	{:else if !rejected && !asks}
		<a href={localize(`/w/${word.id}/suggest`)}><Text of={m.word_suggest} /></a>
	{/if}
{/snippet}

{#snippet meaningEdits()}
	{#if !rejected}<MeaningEdits id={word.id} definitions={data.definitions} />{/if}
{/snippet}

{#snippet asked()}
	{#if editor}
		<Vouch
			version={data.version}
			fresh={!!data.user?.passkeyFresh}
			here={localize(tabPath(word.id, open))}
			shows={() => document.getElementById('trust')}
			{refused}
		/>
	{:else}
		<Button label={m.word_suggest} href={localize(`/w/${word.id}/suggest`)} />
	{/if}
{/snippet}

{#snippet written()}
	{#if refused?.errors?.form && !asks}
		<Notice tone="error" text={errorText(refused.errors.form)} />
	{/if}
	<Written page={data} {editor} act={asks ? asked : undefined} />
{/snippet}

<article
	class={['entry', vertical ? 'v' : 'h', tabbed ? 'tabbed' : 'light', open, long && 'long']}
	aria-labelledby="headword"
>
	<div class="about">
		<div class="side">
			<div class={['word', rejected && 'wrong']}><Spelling text={word.bichig} {columns} /></div>
			<div class="act">
				{#if right}
					<Button
						label={m.word_goRight}
						href={localize(`/w/${right.id}`)}
						variant="primary"
						class="main"
					/>
				{:else}
					<Copy text={word.bichig} label={m.word_copyBichig} filled class="main" />
					{#if open === 'phrases'}
						<Copy text={word.bichig} what={m.word_copyBichig} class="small" />
					{/if}
				{/if}
			</div>
		</div>
		<div class="top">
			<div class="name">
				<Title {word} places={data.places} over={rejected ? m.word_saidRejected : undefined} />
			</div>
			{#if which.length > 0}
				<div class="alike"><Which words={which} current={word.id} /></div>
			{/if}
		</div>
	</div>

	<div class="body" bind:this={body}>
		{#if tabbed}
			<div class="tabs" data-sveltekit-reset="false">
				<TabLinks label={m.entry_about} {tabs} large />
			</div>
			<div class="acts">{@render edits()}</div>
		{/if}
		<div class="content">
			{#if children}
				{#if tabbed}
					<h2 class="vh">{spoken(m.history_title)}</h2>
				{:else}
					<div class="heading">
						<h2><Text of={m.history_title} /></h2>
						<a href={localize(`/w/${word.id}`)}><Text of={m.history_back} /></a>
					</div>
				{/if}
				{@render children()}
				<CopyRow label={m.word_cite} text={cited.text} lang={cited.lang} />
			{:else if open === 'phrases'}
				<Phrases id={word.id} {groups} entries={data.phraseEntries} people={data.people} />
			{:else if open === 'spelling'}
				<div class="parts">
					{@render written()}
					<CopyRow label={m.word_roman} text={word.roman} lang="mn-Latn" what={m.word_copyRoman} />
				</div>
			{:else if tabbed}
				<Meanings
					{groups}
					headword={word.cyrillic[0]}
					phrasesAt={(of) => localize(tabPath(word.id, 'phrases', { of: String(of) }))}
					people={data.people}
				/>
				<div class="quiet">{@render meaningEdits()}</div>
			{:else}
				{#if groups.length > 0}
					<Meanings
						{groups}
						headword={word.cyrillic[0]}
						entries={data.phraseEntries}
						people={data.people}
					/>
				{:else if data.said}
					<div class="borrowed">
						<Meanings groups={borrowed} headword={word.cyrillic[0]} people={data.people} />
						<a
							class={['source', borrowed[0]?.senses.length > 1 && 'inset']}
							href={localize(tabPath(data.said.by.id, 'phrases'))}
						>
							<Text
								of={say(m.entry_saidBy, {
									word: vertical ? data.said.by.bichig : data.said.by.cyrillic[0]
								})}
							/>
							<Icon name="arrow-right" size={16} />
						</a>
					</div>
				{/if}
				<div class="parts">
					{@render written()}
					{#if vertical}
						<CopyRow
							label={m.word_roman}
							text={word.roman}
							lang="mn-Latn"
							what={m.word_copyRoman}
						/>
					{/if}
					<div class="quiet">
						{@render edits()}
						{@render meaningEdits()}
						{#if !vertical}<Copy text={word.roman} label={m.word_copyRoman} />{/if}
						<Copy text={cited.text} label={m.word_cite} />
						<a href={localize(tabPath(word.id, 'history'))}><Text of={m.word_history} /></a>
					</div>
				</div>
			{/if}
		</div>
	</div>
</article>

{#if data.shelf}
	<div class="foot"><Shelf shelf={data.shelf} current={word.id} at={right?.id} /></div>
{/if}

<style>
	h2 {
		margin: 0;
	}

	.entry {
		display: grid;
		flex: 1;
		grid-template:
			'side top' auto
			'side body' 1fr / clamp(15rem, 26vw, 26.875rem) minmax(0, 1fr);
		column-gap: clamp(2rem, 6.6vw, 6rem);
		width: 100%;
		max-width: calc(var(--page) + 2 * var(--gutter));
		padding: 1.75rem var(--gutter) 3.5rem;
	}

	.h .about {
		display: contents;
	}

	/* Beside much to read the word stays in sight, and the way to copy it. */
	.side {
		--across: clamp(15rem, 26vw, 25rem);
		position: sticky;
		top: 1.75rem;
		grid-area: side;
		align-self: start;
		display: grid;
		justify-items: center;
		gap: 2rem;
	}

	/* The face hangs its spine left of a column's middle; the spine is what stands in the middle
	   here. The word has its room before its face has come. */
	.word {
		--max: 11.5rem;
		--room: clamp(16rem, calc(100dvh - var(--head) - 10rem), 34rem);
	}

	.word :global(.spelling) {
		min-height: calc(var(--length) * var(--stretch) * 1.02em);
		translate: calc(-1 * var(--vui-spine)) 0;
	}

	.wrong {
		color: var(--color-danger);
	}

	.act :global(.main) {
		min-width: 12.75rem;
		min-height: 3.25rem;
		font-size: 1.0625rem;
		font-weight: 600;
	}

	.act :global(.small) {
		display: none;
	}

	.top {
		grid-area: top;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem 2.5rem;
		min-width: 0;
	}

	.name {
		flex: 1 1 18rem;
		min-width: 0;
	}

	.body {
		grid-area: body;
		min-width: 0;
	}

	.content {
		display: grid;
		align-content: start;
		gap: 1.75rem;
		min-width: 0;
	}

	.parts {
		display: grid;
		gap: 1.75rem;
	}

	.light .body {
		margin-top: 1.625rem;
		padding-top: 0.875rem;
		border-top: 1px solid var(--color-hairline);
	}

	.tabbed .body {
		display: grid;
		grid-template: 'tabs acts' auto 'content content' 1fr / auto minmax(0, 1fr);
		margin-top: 1.25rem;
	}

	.tabs {
		grid-area: tabs;
		display: grid;
		align-items: end;
	}

	.acts {
		grid-area: acts;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0 1.5rem;
	}

	.h :is(.tabs, .acts) {
		border-bottom: 1px solid var(--color-hairline);
	}

	.tabbed .content {
		grid-area: content;
		padding-top: 0.875rem;
	}

	:is(.phrases, .spelling, .history).tabbed .content {
		padding-top: 1.25rem;
	}

	.phrases .content {
		gap: 0.875rem;
	}

	.acts > a,
	.quiet > :global(:is(a, .copy)),
	.heading a {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-weight: 550;
		text-decoration: none;
	}

	:is(.acts, .quiet, .heading) > :global(:is(a, .copy):hover) {
		color: var(--color-acc);
	}

	.quiet {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.75rem;
	}

	.quiet > :global(.copy) {
		display: inline-grid;
		align-content: center;
	}

	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 2rem;
	}

	.heading h2 {
		--weight: var(--bold);
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	/* Under the meanings it is the source of, in line with them. */
	.source {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-weight: 550;
		text-decoration: none;
	}

	.source:hover {
		color: var(--color-ink);
	}

	.inset {
		margin-left: 3.5rem;
	}

	.v :is(.acts, .quiet, .heading, .source) :global(.mongol) {
		--leading: 1.3;
		font-size: 1.25rem;
		font-weight: 400;
	}

	/* On the bichig site the word and what names it are one column at the left. */
	.v {
		grid-template: 'about body' 1fr / clamp(16rem, 24vw, 20.125rem) minmax(0, 1fr);
		column-gap: clamp(1.5rem, 3vw, 2.75rem);
	}

	.v .about {
		position: sticky;
		top: 1.75rem;
		grid-area: about;
		align-self: start;
		display: grid;
		grid-template: 'side' auto 'top' auto / minmax(0, 1fr);
		gap: 1.625rem;
		min-width: 0;
	}

	/* As wide as its column leaves it beside the button. */
	.v .side {
		--across: clamp(11.125rem, 24vw - 4.875rem, 14rem);
		position: static;
		display: flex;
		align-items: flex-start;
		gap: 1.375rem;
	}

	.v .word {
		--room: clamp(14rem, calc(100dvh - var(--head) - 19rem), 26rem);
	}

	.v .act :global(.main) {
		min-width: 3.5rem;
		min-height: 11rem;
		font-size: 1.375rem;
		font-weight: 400;
	}

	.v .top {
		display: grid;
		gap: 1.625rem;
	}

	.v.light .body {
		margin: 0;
		padding: 0;
		border: 0;
	}

	.v.tabbed .body {
		grid-template: 'tabs content' 1fr 'acts content' auto / 3.5rem minmax(0, 1fr);
		column-gap: 0;
		margin-top: 0;
	}

	.v .tabs {
		position: sticky;
		top: 1.75rem;
		align-self: start;
	}

	/* At their right, where the reading ends. */
	.v .borrowed {
		display: flex;
		align-items: flex-start;
		gap: 2.5rem;
	}

	.v .borrowed .source {
		margin: 0.6875rem 0 0;
	}

	.v .quiet,
	.v .quiet > :global(:is(a, .copy)) {
		align-items: flex-start;
	}

	.v .quiet > :global(.copy) {
		align-content: start;
	}

	.v .acts {
		flex-flow: column nowrap;
		align-items: flex-start;
		gap: 1.25rem;
		padding-top: 2.5rem;
	}

	.v.tabbed .content {
		min-height: 37.5rem;
		padding: 0 0 0 clamp(1.25rem, 3vw, 2.75rem);
		border-left: 1px solid var(--color-hairline);
	}

	/* Where it is narrow the tabs have their line to themselves, and what can be done follows. */
	@media (width < 64rem) {
		.h.tabbed .body {
			display: flex;
			flex-direction: column;
		}

		.h .acts {
			order: 1;
			justify-content: flex-start;
			margin-top: 1.25rem;
			border: 0;
		}
	}

	/* A phone: the word beside its name and the button, and the rest under them. */
	@media (width < 48rem) {
		.entry {
			grid-template:
				'word name' auto
				'word act' 1fr
				'alike alike' auto
				'body body' auto / 7.625rem minmax(0, 1fr);
			flex: none;
			column-gap: 1.125rem;
			padding: 1.375rem var(--gutter) 1.5rem;
		}

		/* At the foot of the window where the page is shorter. */
		.foot {
			margin-top: auto;
		}

		.v {
			grid-template: 'about' auto 'body' auto / minmax(0, 1fr);
		}

		.v .about {
			position: static;
			grid-template: 'word act name' auto 'alike alike alike' auto / 7.625rem auto minmax(0, 1fr);
			gap: 1rem 1.125rem;
		}

		/* A name too long to stand beside the button stands over it. */
		.v.long .about {
			grid-template: 'word name' auto 'word act' 1fr 'alike alike' auto / 7.625rem minmax(0, 1fr);
		}

		:is(.h, .v) :is(.side, .top) {
			display: contents;
		}

		.word {
			--max: 6.5rem;
			--room: 15.5rem;
			--across: 7.625rem;
			grid-area: word;
			display: grid;
			justify-items: center;
			align-content: start;
		}

		.name {
			grid-area: name;
		}

		.act {
			grid-area: act;
		}

		.h .act {
			margin-top: 0.875rem;
		}

		.h .act :global(.main) {
			width: 100%;
			min-width: 0;
		}

		.alike {
			grid-area: alike;
		}

		.h .alike {
			margin-top: 0.75rem;
		}

		.h.tabbed .body {
			margin-top: 0.5rem;
		}

		.v.tabbed .body {
			display: flex;
			flex-direction: column;
			margin-top: 0.5rem;
		}

		.v.light .body {
			margin-top: 1.25rem;
			padding-top: 0.875rem;
			border-top: 1px solid var(--color-hairline);
		}

		.v .tabs {
			position: static;
			padding-block: 0.75rem 1.25rem;
		}

		.v .borrowed {
			display: block;
		}

		.v .borrowed .source {
			margin: 0 0 0 1.625rem;
		}

		.v.phrases .alike {
			display: none;
		}

		.v.tabbed .content {
			min-height: 0;
			padding: 0.875rem 0 0;
			border-top: 1px solid var(--color-hairline);
			border-left: 0;
		}

		.v .acts {
			order: 1;
			flex-flow: row wrap;
		}

		/* Long lists run on under them. */
		.h .tabs {
			position: sticky;
			top: 0;
			z-index: 5;
			margin-inline: calc(-1 * var(--gutter));
			padding-inline: var(--gutter);
			background: var(--color-paper);
		}

		/* Beside its phrases the word is only a reminder of whose they are. */
		.h.phrases {
			grid-template:
				'word name act' auto
				'body body body' auto / auto minmax(0, 1fr) auto;
			align-items: center;
		}

		.h.phrases .word {
			--max: 2.875rem;
			--room: 5.25rem;
			--across: 3.5rem;
		}

		.h.phrases .act {
			margin: 0;
		}

		.h.phrases .act :global(.small) {
			display: inline-grid;
			align-content: center;
			justify-items: end;
			min-height: 2.75rem;
		}

		.h.phrases .name :global(.headword) {
			--size: 1.75rem;
		}

		.h.phrases :is(.alike, .act :global(.main), .name :global(.trust)) {
			display: none;
		}

		.inset {
			margin-left: 1.625rem;
		}
	}

	/* The narrowest phones have no room for any name there. */
	@media (width < 24rem) {
		.v .about {
			grid-template: 'word name' auto 'word act' 1fr 'alike alike' auto / 7.625rem minmax(0, 1fr);
		}
	}
</style>
