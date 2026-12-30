<script lang="ts">
	// Events as lines of a list under the day each came on: the word, what was done to it in plain
	// words, who did it and at what time, which leads to the event itself. Across, a line each
	// between hairlines, on a phone stacked beside the word. On the bichig site each hangs in
	// columns from the line over it, as words hang from a shelf, as many side by side as fit.
	import Fold from '#lib/ui/Fold.svelte';
	import { REASONS } from '#lib/content/reasons.ts';
	import { dayOf } from '#lib/day.ts';
	import SensesDiff from '#lib/editorial/SensesDiff.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import Column from '#lib/shelf/Column.svelte';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { EVENT_LABEL, type Entries, type ListedEvent, type People } from './events.ts';
	import FieldChanges from './FieldChanges.svelte';
	import { clock, day, roleLabel, termLabel } from './format.ts';
	import { langOf } from './html.ts';
	import { hyphenated } from './hyphen.ts';
	import Icon from './Icon.svelte';
	import Part from './Part.svelte';
	import PersonName from './PersonName.svelte';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		events: readonly ListedEvent[];
		/** What the list is, read out. */
		label: Label;
		/** Of the days' headings, one under the heading the list stands under. */
		level?: 2 | 3 | 4;
		/** Gives each its number in the log, for those who check it. */
		numbered?: boolean;
		/** The entry they are all about, which the page names: no line says it again. */
		about?: { bichig: string; roman: string };
		/** Whom and what the changes name by number. */
		people?: People;
		entries?: Entries;
		/** The page of the ones before these, and of the newest. */
		older?: string;
		newest?: string;
	};

	let {
		events,
		label,
		level = 3,
		numbered: counted = false,
		about,
		people,
		entries,
		older,
		newest
	}: Props = $props();

	const vertical = isVertical();

	const days = $derived.by(() => {
		const out: { on: string; events: ListedEvent[] }[] = [];
		for (const event of events) {
			const on = dayOf(event.at);
			const last = out.at(-1);
			if (last?.on === on) last.events.push(event);
			else out.push({ on, events: [event] });
		}
		return out;
	});

	const isSuggestion = (event: ListedEvent) => event.type.startsWith('suggestion.');
	/** Whether the line's first words are the suggestion itself, for want of a word. */
	const ledBySuggestion = (event: ListedEvent) => !about && !event.entry && !event.person;
	/** What says the change already: an edit's own lines. */
	const told = (event: ListedEvent) =>
		event.type === 'word.edit' && event.changes !== undefined && event.changes.length > 0;
	const changed = (event: ListedEvent) =>
		event.type === 'word.edit' || event.type === 'word.split' ? (event.changes ?? []) : [];
	const reasonOf = (event: ListedEvent) => REASONS.find((r) => r.code === event.code);
	/** Whether it says more than a word or two, which on the bichig site takes a row of its own. */
	const isLong = (event: ListedEvent) =>
		changed(event).some((change) => change.field !== 'reviews') ||
		Boolean(event.split || event.definition || event.state || event.reason);
	/** The word's own spelling, which its misspellings are marked against. */
	const rightOf = ({ entry }: ListedEvent) =>
		about ?? (entry?.roman ? { bichig: entry.bichig, roman: entry.roman } : undefined);
	const signed = $derived(events.some((event) => event.actor));
	/** Whether the page says what they are about, so that no line begins with it. */
	const known = $derived(
		about !== undefined || events.every((e) => !e.entry && !e.person && !e.suggestion)
	);
	const scripted = $derived(!known && events.some((event) => event.entry));
</script>

{#snippet suggestion(n: number)}
	<a class="suggestion" href={localize(`/suggestions/${n}`)}>
		<Text of={m.history_suggestion} />
		<span class="figure">{numbered(n)}</span>
	</a>
{/snippet}

{#snippet subject(event: ListedEvent)}
	{#if event.entry}
		{@const { id, bichig, cyrillic } = event.entry}
		{#if vertical}
			<a class="hung" href={localize(`/w/${id}`)}>
				<Column {bichig} caption={cyrillic} columns={3} />
			</a>
		{:else}
			<a class="script" href={localize(`/w/${id}`)} tabindex="-1" aria-hidden="true">
				<Spelling text={bichig} columns={3} />
			</a>
			<a class="name" href={localize(`/w/${id}`)} lang="mn-Cyrl">{hyphenated(cyrillic)}</a>
		{/if}
	{:else if event.person}
		<PersonName person={event.person} link class="name" />
	{:else if event.suggestion}
		<span class="name">{@render suggestion(event.suggestion)}</span>
	{/if}
{/snippet}

{#snippet done(event: ListedEvent)}
	{@const reason = reasonOf(event)}
	{#if !told(event)}
		<p class="did">
			{#if event.says}<a href={event.says.href}><Text of={event.says.text} /></a>
			{:else if event.suggestion && isSuggestion(event) && !ledBySuggestion(event)}
				<a href={localize(`/suggestions/${event.suggestion}`)}>
					<Text of={EVENT_LABEL[event.type]} />
				</a>
			{:else}<Text of={EVENT_LABEL[event.type]} />{/if}
			{#if event.role}
				<span class="role">
					<del><Text of={roleLabel(event.role.from)} /></del>
					<span class="arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></span>
					<ins><Text of={roleLabel(event.role.to)} /></ins>
				</span>
			{/if}
			{#if reason}<Text of={termLabel(reason)} />{/if}
		</p>
	{/if}
	{#if changed(event).length > 0}
		<FieldChanges
			changes={changed(event)}
			{people}
			{entries}
			right={rightOf(event)}
			by={event.actor && { id: event.actor.id, at: event.at }}
		/>
	{/if}
	{#if event.definition}
		<SensesDiff before={event.definition.before} after={event.definition.after} brief />
	{/if}
	{#if event.split}
		<p class="split">
			<span class="dim"><Text of={event.split.label} /></span>
			<a href={localize(`/w/${event.split.entry.id}`)}>
				<span aria-hidden="true"><Spelling text={event.split.entry.bichig} columns={3} /></span>
				<span lang="mn-Cyrl">{event.split.entry.cyrillic}</span>
			</a>
		</p>
	{/if}
	{#if event.suggestion && !isSuggestion(event)}
		<p class="dim">{@render suggestion(event.suggestion)}</p>
	{/if}
{/snippet}

<div
	class={[
		'events',
		vertical ? 'v' : 'h',
		counted && 'counted',
		scripted && 'scripted',
		known && 'one',
		signed && 'signed'
	]}
	role="group"
	aria-label={spoken(label)}
>
	{#each days as group (group.events[0].id)}
		<Part title={day(group.on)} {level} small>
			<ol>
				{#each group.events as event (event.id)}
					<li class={[isLong(event) && 'long', event.says && 'says']}>
						{#if counted}
							<a class="number" href={localize(`/log/${event.id}`)}>{event.id}</a>
						{/if}
						{#if !known && !event.says}
							<div class="subject">{@render subject(event)}</div>
						{/if}
						<div class="what">{@render done(event)}</div>
						{#if event.reason || event.state}
							<div class="more">
								{#if event.reason}
									<p class="quoted" lang={langOf(event.reason)}>{event.reason}</p>
								{/if}
								{#if event.state}
									<Fold title={m.history_state}>
										<FieldChanges changes={event.state} state {people} {entries} />
									</Fold>
								{/if}
							</div>
						{/if}
						<p class="by">
							{#if event.actor}<PersonName person={event.actor} link />{/if}
							<time datetime={event.at}>
								{#if counted || event.says}<span class="figure">{clock(event.at)}</span>
								{:else}
									<a class="figure" href={localize(`/log/${event.id}`)}>
										<span class="vh">{`${spoken(m.history_event)} `}</span>{clock(event.at)}
									</a>
								{/if}
							</time>
						</p>
					</li>
				{/each}
			</ol>
		</Part>
	{/each}
	{#if older || newest}
		<nav aria-label={spoken(m.pages)}>
			{#if older}<a class="older" href={older} rel="next"><Text of={m.changes_older} /></a>{/if}
			{#if newest}<a href={newest}><Text of={m.changes_newest} /></a>{/if}
		</nav>
	{/if}
</div>

<style>
	.events {
		display: grid;
		gap: 2.25rem;
	}

	ol,
	p {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	a,
	.subject :global(a) {
		color: inherit;
		text-decoration: none;
	}

	a:hover,
	.subject :global(a:hover) {
		color: var(--color-acc);
	}

	.what a {
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	.number {
		color: var(--color-dim);
		font-family: var(--font-mono);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	.dim,
	.by,
	.quoted,
	del,
	.arrow {
		color: var(--color-dim);
	}

	del,
	ins {
		text-decoration: none;
	}

	.did,
	.role,
	.split,
	.split a {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
	}

	.role {
		gap: 0.5rem;
	}

	.arrow {
		display: inline-flex;
		align-self: center;
	}

	.split,
	.split a {
		--max: 1.25rem;
		--room: 6rem;
		--across: 8rem;
		align-items: flex-start;
		text-decoration: none;
	}

	/* Under the Cyrillic alone: along the script it would stand as one more stroke. */
	.split a > :last-child {
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	.what,
	.more {
		min-width: 0;
	}

	.quoted {
		max-width: 40rem;
		font-size: 0.9375rem;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
	}

	nav a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-weight: 550;
	}

	nav .older {
		color: var(--color-acc);
	}

	nav a:hover {
		color: var(--color-ink);
	}

	/* Across: the word hangs from the line over it, and its line begins where it does. A column
	   that a list has nothing for takes no room, nor any gap beside it. */
	.h {
		--script: 0rem;
	}

	.h.scripted {
		--script: 4.25rem;
	}

	.h li {
		display: grid;
		grid-template-areas: 'script name name' 'script what what' 'script more more' 'script by number';
		grid-template-rows: auto auto auto 1fr;
		grid-template-columns: var(--script) minmax(0, 1fr) auto;
		padding-block: 0.875rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h.one li {
		grid-template-areas: 'script what what' 'script by number' 'script more more';
		grid-template-rows: auto auto 1fr;
	}

	.h .subject {
		display: contents;
	}

	.h .script {
		--max: 1.375rem;
		--room: 7.5rem;
		--across: 3.25rem;
		grid-area: script;
		justify-self: center;
		margin-right: 1rem;
	}

	.h :global(.name) {
		grid-area: name;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.h .what {
		display: grid;
		grid-area: what;
		gap: 0.5rem;
		align-content: start;
	}

	.h .more {
		grid-area: more;
		padding-top: 0.375rem;
	}

	.h .number {
		grid-area: number;
	}

	.h :is(.number, .by) {
		align-self: baseline;
	}

	.h .by {
		display: flex;
		flex-wrap: wrap;
		grid-area: by;
		align-items: baseline;
		gap: 0.125rem 0.875rem;
		padding-top: 0.25rem;
		font-size: 0.9375rem;
	}

	@media (width < 60rem) {
		.h .says {
			--script: 0rem;
		}
	}

	@media (width >= 60rem) {
		.h {
			--number: 0rem;
			--name: minmax(8rem, 16.25rem);
			--by: 3rem;
		}

		.h.counted {
			--number: 5.5rem;
		}

		.h.scripted {
			--script: 4rem;
		}

		.h.one {
			--name: 0rem;
		}

		.h.signed {
			--by: 18rem;
		}

		.h li,
		.h.one li {
			grid-template-areas: 'number script name what by' 'number script name more by';
			grid-template-rows: auto 1fr;
			grid-template-columns: var(--number) var(--script) var(--name) minmax(0, 1fr) var(--by);
		}

		.h .says .what {
			grid-column: name-start / what-end;
		}

		.h :is(.what, .more),
		.h :global(.name) {
			padding-right: 1.25rem;
		}

		.h :is(.number, .by) {
			align-self: start;
		}

		.h .number {
			line-height: 1.7;
		}

		.h .by {
			flex-wrap: nowrap;
			justify-content: space-between;
			padding-top: 0;
		}

		.h .by time {
			margin-left: auto;
		}
	}

	/* The bichig site: as many beside one another as fit, one that says more in a row of its own,
	   all of it hanging as far under the line as a word does under a shelf's edge. */
	.v ol {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		row-gap: 2rem;
		margin-left: -0.5rem;
		padding-left: 0.5rem;
		overflow-x: clip;
	}

	.v li {
		--down: 11rem;
		--hang: 1.375rem;
		position: relative;
		display: grid;
		grid-template-areas: 'number number number' 'subject what by' 'subject more more';
		grid-template-rows: auto auto 1fr;
		grid-template-columns: auto auto minmax(min-content, 1fr);
		column-gap: 0.75rem;
		padding-right: 1.25rem;
	}

	/* The line goes on over what stands empty at the end of a row, cut where the list ends. A
	   translucent one would show darker where two lie on one another. */
	.v li::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		width: 100vw;
		border-top: 1px solid color-mix(in srgb, var(--color-ink) 14%, var(--color-paper));
		pointer-events: none;
	}

	.v.one li,
	.v .says {
		grid-template-areas: 'number number' 'what by' 'more more';
		grid-template-columns: auto minmax(min-content, 1fr);
	}

	/* What an entry was then stands beside what was done to it: under it, the column of its own
	   title would make every line of the list twice as tall. */
	@media (width >= 48rem) {
		.v.one .long {
			grid-template-areas: 'number number number' 'what by more';
			grid-template-rows: auto 1fr;
			grid-template-columns: auto auto minmax(14rem, 1fr);
		}
	}

	.v.counted li {
		--hang: 0.375rem;
	}

	.v .long {
		grid-column: 1 / -1;
	}

	.v .number {
		grid-area: number;
		justify-self: start;
		padding-top: 0.5rem;
	}

	/* A shelf's column brings its own way down from the edge. */
	.v .subject {
		--column: 5.5rem;
		--script: 1.5rem;
		--hung: 8.5rem;
		grid-area: subject;
		padding-top: var(--hang);
	}

	.v.scripted .subject {
		width: var(--column);
	}

	.v .hung {
		display: block;
		margin-top: -1.375rem;
	}

	/* No shelf of captions to line up here: each stands close under its word. */
	.v .subject :global(.column > .hung) {
		min-height: 0;
		margin-bottom: 0.5rem;
	}

	.v :is(.what, .by) {
		display: flex;
		align-items: flex-start;
		padding-top: var(--hang);
	}

	.v .what {
		flex-wrap: wrap;
		grid-area: what;
		gap: 0.75rem 1rem;
	}

	.v .by {
		grid-area: by;
		gap: 0.5rem;
	}

	.v .more {
		display: grid;
		grid-area: more;
		gap: 0.75rem;
		align-content: start;
		padding-top: 1.25rem;
	}

	/* On a phone it stands under the last of the changes, apart from what they say. */
	.v.one .more {
		padding-top: 2rem;
	}

	@media (width >= 48rem) {
		.v.one .more {
			padding-top: var(--hang);
		}
	}

	.v :is(.did, .role, .split, .split a) {
		align-items: flex-start;
	}

	.v .arrow {
		align-self: flex-start;
		margin-top: 0.25rem;
	}

	/* A number runs on in the column of its word. */
	.v .suggestion {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
	}

	.v nav a {
		align-items: flex-start;
		min-width: 2.75rem;
		font-size: 1.1875rem;
	}

	.v nav :global(.mongol) {
		--leading: 1.3;
	}
</style>
