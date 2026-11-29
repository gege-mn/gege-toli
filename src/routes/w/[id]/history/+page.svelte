<script lang="ts">
	// The story of an entry, newest first, as a timeline: what happened, who
	// did it and when, why when they said, and what changed, in plain words.
	// The first state is shown as the word was then, not as a list of fields.
	// The log's own record of each event (with its hashes) is a link away.
	import { REASONS } from '#lib/content/reasons.ts';
	import type { FieldChange } from '#lib/diff.ts';
	import type { EventView } from '#lib/history.ts';
	import type { Status } from '#lib/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Byline from '#lib/ui/Byline.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { EVENT_ICON, EVENT_LABEL } from '#lib/ui/events.ts';
	import FieldChanges from '#lib/ui/FieldChanges.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered, termLabel } from '#lib/ui/format.ts';
	import { langOf } from '#lib/ui/html.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import WordCanvas from '#lib/ui/WordCanvas.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
	const who = (id: number) => data.people[id] ?? { id, name: null };

	/** An entry's first state: the word as it was then. */
	const firstState = (e: EventView) => e.type === 'word.import' || e.type === 'word.create';
	const pick = <F extends FieldChange['field']>(changes: FieldChange[], field: F) =>
		changes.find((c) => c.field === field) as (FieldChange & { field: F }) | undefined;
	const reasonOf = (e: EventView) => (e.code ? REASONS.find((r) => r.code === e.code) : undefined);
	const relatedOf = (e: EventView) =>
		e.into !== undefined
			? { label: m.history_splitInto, entry: data.entries[e.into] }
			: e.from !== undefined
				? { label: m.history_splitFrom, entry: data.entries[e.from] }
				: undefined;
</script>

<Seo
	title={m.seo_historyTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_historyDescription({ cyrillic: headword })}
	bgTitle={m.history_title}
	bgDescription={m.history_lead}
	path="/w/{word.id}/history"
/>

{#snippet snapshot(changes: FieldChange[], actor: number)}
	{@const bichig = pick(changes, 'bichig')}
	{@const cyrillic = pick(changes, 'cyrillic')}
	{@const status = pick(changes, 'status')}
	{@const wrong = pick(changes, 'misspellings')}
	{@const review = pick(changes, 'review')}
	<!-- The word as it was: its spelling and standing on the first line, how
	     it is mistyped and who checked it on the second. -->
	<div class="snapshot">
		{#if bichig}
			<span class="spelling" style:--length={letterLength(bichig.to.bichig)}>
				<Bichig text={bichig.to.bichig} twin={bichig.to.roman} twinLang="mn-Latn" size="1em" />
			</span>
		{/if}
		<span class="facts">
			{#if cyrillic}<span class="cyr" lang="mn-Cyrl">{cyrillic.to.join(', ')}</span>{/if}
			{#if status && typeof status.to === 'string'}
				<StatusBadge status={status.to as Status} />
			{/if}
		</span>
		{#if (wrong && wrong.added.length > 0) || review?.to}
			<div class="second">
				{#if wrong && wrong.added.length > 0}
					<div class="wrongs">
						<span class="label"><Text of={m.history_fieldMisspellings} /></span>
						<Misspellings wrong={wrong.added} right={bichig?.to ?? word} />
					</div>
				{/if}
				{#if review?.to}
					<!-- Checked by the one who brought it in: their name is said once, above. -->
					<span class="checked">
						{#if review.to.by === actor}
							<span class="label"><Text of={m.history_checked} /></span>
							<Byline at={review.to.date} />
						{:else}
							<span class="label"><Text of={m.history_reviewed} /></span>
							<Byline person={who(review.to.by)} at={review.to.date} />
						{/if}
					</span>
				{/if}
			</div>
		{/if}
	</div>
{/snippet}

<div class={['history', vertical ? 'v' : 'h']}>
	<ToolHead heading={m.history_title} about={m.history_lead}>
		{#if !vertical}
			<a class="back" href={localize(`/w/${word.id}`)}>
				<Icon name="arrow-left" size={18} />
				<span class="cyr" lang="mn-Cyrl">{headword}</span>
				<span class="vh"><Text of={m.history_back} /></span>
			</a>
		{/if}
	</ToolHead>
	{#if vertical}
		<WordCanvas {word} href={localize(`/w/${word.id}`)}>
			{#snippet action()}<Text of={m.history_back} />{/snippet}
		</WordCanvas>
	{/if}

	{#if data.events.length === 0}
		<EmptyState title={m.changes_emptyTitle} />
	{:else}
		<ol class="timeline">
			{#each data.events as event (event.id)}
				{@const reason = reasonOf(event)}
				{@const related = relatedOf(event)}
				<li class="event">
					<span class={['node', event.type.split('.')[0]]} aria-hidden="true">
						<Icon name={EVENT_ICON[event.type]} size={16} />
					</span>
					<div class="body">
						<h2 class="what"><Text of={EVENT_LABEL[event.type]} /></h2>
						<p class="meta">
							<Byline person={who(event.actor)} at={event.at} time />
						</p>

						{#if event.reason}
							<blockquote class="reason">
								<span class="vh"><Text of={m.history_reason} /></span>
								<p class="quoted" lang={langOf(event.reason)}>{event.reason}</p>
							</blockquote>
						{/if}
						{#if reason}<p class="term"><Text of={termLabel(reason)} /></p>{/if}

						{#if event.changes && event.changes.length > 0}
							{#if firstState(event)}
								{@render snapshot(event.changes, event.actor)}
							{:else}
								<FieldChanges changes={event.changes} people={data.people} right={word} />
							{/if}
						{/if}

						{#if related?.entry}
							<p class="related">
								<span class="label"><Text of={related.label} /></span>
								<a href={localize(`/w/${related.entry.id}`)}>
									<span class="spelling small" style:--length={letterLength(related.entry.bichig)}>
										<Bichig
											text={related.entry.bichig}
											twin={related.entry.cyrillic[0]}
											size="1em"
										/>
									</span>
									<span class="cyr" lang="mn-Cyrl" aria-hidden="true">
										{related.entry.cyrillic.join(', ')}
									</span>
								</a>
							</p>
						{/if}

						<p class="links">
							{#if event.suggestionId !== null}
								<a href={localize(`/suggestions/${event.suggestionId}`)}>
									<Text of={m.history_suggestion} />
									<Figure of={sayNumbered(event.suggestionId)} />
								</a>
							{/if}
							<a href={localize(`/log/${event.id}`)}>
								<Text of={m.history_inLog} />
								<Icon name="arrow-right" size={16} />
							</a>
						</p>
					</div>
				</li>
			{/each}
		</ol>
	{/if}
</div>

<style>
	p,
	h2,
	ol,
	blockquote {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.625rem;
		width: fit-content;
		padding: 0.375rem 1rem 0.375rem 0.75rem;
		border: 1px solid var(--color-hairline);
		border-radius: 999px;
		color: var(--color-ink);
		text-decoration: none;
		transition: border-color 0.15s;
	}

	.back:hover {
		border-color: var(--color-acc);
	}

	.back :global(svg) {
		flex: none;
		color: var(--color-dim);
	}

	.spelling {
		--leading: 1.4;
		--hyphen: currentColor;
		display: inline-flex;
		color: var(--color-ink);
		font-size: 2.25rem;
	}

	.spelling :global(.mongol) {
		max-height: none;
		white-space: nowrap;
	}

	.spelling.small {
		font-size: clamp(1rem, calc(9rem / var(--length)), 1.5rem);
	}

	.cyr {
		font-weight: 600;
	}

	.event {
		position: relative;
		display: flex;
		gap: 1rem;
	}

	.node {
		display: grid;
		flex: none;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 999px;
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-dim);
	}

	.node.word {
		background: color-mix(in srgb, var(--color-acc) 12%, var(--color-paper));
		box-shadow: none;
		color: var(--color-acc);
	}

	.node.suggestion {
		background: color-mix(in srgb, var(--color-info) 12%, var(--color-paper));
		box-shadow: none;
		color: var(--color-info);
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
		min-width: 0;
	}

	.what {
		font-size: 1.0625rem;
		font-weight: 600;
		line-height: 1.35;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.reason {
		padding: 0.5rem 0.875rem;
		border-left: 3px solid var(--color-hairline);
		color: var(--color-ink);
	}

	.term {
		color: var(--color-ink);
	}

	.snapshot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		width: fit-content;
		max-width: 100%;
		padding: 0.875rem 1.125rem;
		border-radius: 1.25rem;
	}

	.snapshot.dotted {
		background-size: 14px 14px;
	}

	.facts,
	.second,
	.wrongs,
	.checked,
	.related,
	.related a {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
	}

	.facts {
		flex-direction: column;
		align-items: flex-start;
	}

	.facts .cyr {
		font-size: 1.125rem;
	}

	.label {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.checked {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.related a {
		color: var(--color-ink);
		text-decoration: none;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		font-size: 0.875rem;
	}

	.links a {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-width: 1.5rem;
		min-height: 1.5rem;
		color: var(--color-acc);
		text-decoration: none;
	}

	.links a:hover {
		text-decoration: underline;
	}

	/* ---------- across ---------- */

	/* The heading, then the events down a line, each hanging from its dot. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	.h .reason {
		max-width: 46rem;
	}

	.h .timeline {
		display: flex;
		flex-direction: column;
	}

	.h .event {
		padding-bottom: 1.75rem;
	}

	/* The line from one dot to the next. */
	.h .event:not(:last-child)::before {
		content: '';
		position: absolute;
		top: 2.25rem;
		bottom: 0.25rem;
		left: calc(1rem - 0.5px);
		width: 1px;
		background: var(--color-hairline);
	}

	.h .body {
		flex: 1;
		padding-top: 0.25rem;
	}

	/* One card at every width: the spelling to the left, the line of its
	   Cyrillic and standing, and under it the line of its misspellings and
	   who checked it. */
	.h .snapshot {
		display: grid;
		grid-template-areas: 'spelling facts' 'spelling second';
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0.5rem 1.25rem;
		min-width: min(100%, 28rem);
		background: var(--color-sheet);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
	}

	.h .snapshot > .spelling {
		grid-area: spelling;
		align-self: start;
		font-size: clamp(1rem, calc(9rem / var(--length)), 2.25rem);
	}

	.h .snapshot .facts {
		grid-area: facts;
		flex-direction: row;
		align-items: center;
	}

	.h .snapshot .facts:last-child {
		grid-row: 1 / -1;
	}

	.h .snapshot .second {
		grid-area: second;
		flex-flow: column;
		align-items: stretch;
		gap: 0.625rem;
	}

	.h .wrongs {
		flex-flow: column;
		align-items: stretch;
	}

	@media (width < 40rem) {
		.h .snapshot {
			grid-template-areas: 'spelling facts' 'second second';
			padding: 0.875rem;
		}
	}

	/* ---------- in columns ---------- */

	/* The heading and the word on its canvas, then the events, newest first,
	   each a group of columns beside its dot and the line down from it, two
	   under one another where the column has the height. */
	.v {
		display: flex;
		flex: 1 0 auto;
		gap: clamp(1.5rem, 3vw, 2.75rem);
		height: 100%;
	}

	.v :global(.head) {
		flex-direction: row;
	}

	.v .cyr {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .timeline {
		display: grid;
		flex: none;
		grid-template-rows: repeat(auto-fit, minmax(min(19rem, 100%), 1fr));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		column-gap: 2.25rem;
		height: 100%;
		max-height: var(--room);
	}

	.v .event {
		min-height: 0;
		padding-bottom: 1.5rem;
	}

	.v .event::before {
		content: '';
		position: absolute;
		top: 2.25rem;
		bottom: 0.25rem;
		left: calc(1rem - 0.5px);
		width: 1px;
		background: var(--color-hairline);
	}

	@media (height < 34rem) {
		.v .event {
			padding-bottom: 0;
		}
	}

	.v .body,
	.v .meta,
	.v .snapshot,
	.v .second,
	.v .facts,
	.v .wrongs,
	.v .checked,
	.v .related,
	.v .related a,
	.v .links {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .facts,
	.v .checked {
		align-items: center;
	}

	/* Inside the card's edges, however many events stand in the column. */
	.v .body {
		--cards-room: min(var(--room) - 1.5rem, 16rem);
	}

	.v .event:only-child .body {
		--cards-room: calc(var(--room) - 4rem);
	}

	.v .what :global(.mongol) {
		max-height: min(var(--room), 17.5rem);
	}

	/* The word's standing beside its Cyrillic: under it, a long one's would
	   leave the card. */
	.v .facts {
		flex-direction: row;
		align-items: flex-start;
	}

	.v .what {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v .meta :global(a),
	.v .checked :global(a) {
		writing-mode: vertical-lr;
	}

	.v .reason {
		border-left: 0;
		border-top: 3px solid var(--color-hairline);
		padding: 0.75rem 0.5rem;
	}

	.v .reason p {
		max-height: min(var(--room) - 6rem, 15rem);
	}

	.v .snapshot {
		width: auto;
		padding: 0.75rem;
	}

	.v .snapshot > .spelling {
		font-size: clamp(1rem, calc(13.5rem / var(--length)), 2.25rem);
	}

	.v .snapshot {
		background: var(--color-sheet);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	.v .links a {
		flex-direction: column;
		align-items: center;
	}
</style>
