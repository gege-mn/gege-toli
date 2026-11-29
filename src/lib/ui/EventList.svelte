<script lang="ts" module>
	import type { EventType } from '#lib/events/event.ts';
	import type { FullName } from '#lib/people.ts';
	import type { Role } from '#lib/session.ts';

	type Who = { id: number; name?: FullName | null };

	/** One event as a line of a list: what happened, to what, by whom and when. */
	export interface ListedEvent {
		id: number;
		at: string;
		type: EventType;
		/** Who did it; left out on a list of one person's work. */
		actor?: Who;
		entry?: { id: number; bichig: string; cyrillic: string } | null;
		/** Whom it was about: the person whose role changed, or whose changes were undone. */
		person?: Who | null;
		role?: { from: Role; to: Role } | null;
		suggestion?: number | null;
		/** Shown small at the end of the line, for those who check the chain. */
		hash?: string;
	}
</script>

<script lang="ts">
	// Events as a readable list, as titem lists its names: a line each with the
	// word it changed, in bichig and Cyrillic, what happened in plain words,
	// who did it and when, and its number in the log, small, at the end.
	// Across, rows that stack on a phone; on the bichig canvas, a strip of
	// columns each, read from the left: the word, large, then what happened,
	// who and when, dim, and the number and hash last and smallest; strips
	// stand two or three high where the page has the height, their columns
	// lined up one under another.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import { EVENT_ICON, EVENT_LABEL, shortHash } from './events.ts';
	import { roleLabel } from './format.ts';
	import Icon from './Icon.svelte';
	import Byline from './Byline.svelte';
	import { letterLength } from './length.ts';
	import PersonName from './PersonName.svelte';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		events: readonly ListedEvent[];
		/** What the list is, read out. */
		label: Label;
	};

	let { events, label }: Props = $props();

	const vertical = isVertical();
	const tone = (type: EventType) => type.split('.')[0];
</script>

<ol class={['events', vertical ? 'v' : 'h']} aria-label={spoken(label)}>
	{#each events as event (event.id)}
		<li class="event" style:--length={event.entry ? letterLength(event.entry.bichig) : undefined}>
			<span class={['icon', `of-${tone(event.type)}`]} aria-hidden="true">
				<Icon name={EVENT_ICON[event.type]} size={16} />
			</span>
			{#if event.entry && !vertical}
				<a class="script" href={localize(`/w/${event.entry.id}`)} tabindex="-1" aria-hidden="true">
					<Bichig text={event.entry.bichig} size="var(--glyph)" />
				</a>
			{/if}
			<span class="subject">
				{#if event.entry}
					<a class="word" href={localize(`/w/${event.entry.id}`)}>
						{#if vertical}
							<Bichig text={event.entry.bichig} twin={event.entry.cyrillic} size="var(--glyph)" />
						{:else}
							<span lang="mn-Cyrl">{event.entry.cyrillic}</span>
						{/if}
					</a>
				{:else if event.person}
					<PersonName person={event.person} link class="word" />
				{:else if event.suggestion}
					<a class="word" href={localize(`/suggestions/${event.suggestion}`)}>
						<Text of={m.history_suggestion} />
						<span class="figure">{event.suggestion}</span>
					</a>
				{/if}
			</span>
			<span class="what">
				<Text of={event.type === 'word.import' ? m.log_imported : EVENT_LABEL[event.type]} />
				{#if event.suggestion && (event.entry || event.person)}
					<a class="suggestion" href={localize(`/suggestions/${event.suggestion}`)}>
						<Text of={m.history_suggestion} />
						<span class="figure">{event.suggestion}</span>
					</a>
				{/if}
				{#if event.role}
					<span class="role">
						<Text of={roleLabel(event.role.from)} />
						<span class="arrow" aria-hidden="true">
							<Icon name="arrow-right" size={14} />
						</span>
						<Text of={roleLabel(event.role.to)} />
					</span>
				{/if}
			</span>
			<span class="meta">
				<Byline person={event.actor} at={event.at} time />
			</span>
			<span class="chain">
				<a class="n figure" href={localize(`/log/${event.id}`)}>
					<span class="vh"><Text of={m.history_event} /></span>
					{event.id}
				</a>
				{#if event.hash}<code class="hash" translate="no">{shortHash(event.hash)}</code>{/if}
			</span>
		</li>
	{/each}
</ol>

<style>
	.events {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 999px;
		background: var(--color-wash);
		color: var(--color-dim);
	}

	.icon.of-word {
		background: color-mix(in srgb, var(--color-acc) 12%, transparent);
		color: var(--color-acc);
	}

	.icon.of-suggestion {
		background: color-mix(in srgb, var(--color-info) 12%, transparent);
		color: var(--color-info);
	}

	.word,
	.subject :global(a.word) {
		color: var(--color-ink);
		font-weight: 600;
		text-decoration: none;
	}

	.word:hover,
	.subject :global(a.word:hover) {
		color: var(--color-acc);
	}

	.what {
		color: var(--color-ink);
	}

	.suggestion {
		color: var(--color-acc);
		text-decoration: none;
	}

	.suggestion:hover {
		text-decoration: underline;
	}

	.role,
	.arrow {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-dim);
	}

	.meta {
		color: var(--color-dim);
	}

	.n {
		position: relative;
		color: var(--color-dim);
		font-size: 0.8125rem;
		text-decoration: none;
	}

	.n:hover {
		color: var(--color-acc);
	}

	/* A finger's size to the touch, though the number is small. */
	.n::after {
		content: '';
		position: absolute;
		inset: 50% auto auto 50%;
		width: 2.75rem;
		height: 2.75rem;
		translate: -50% -50%;
	}

	.hash {
		color: var(--color-dim);
		font-family: var(--font-mono);
		font-size: 0.75rem;
		opacity: 0.8;
	}

	/* Across: a row each. On a phone the word and what happened on the first
	   line, who and when under them, the number at the right; wider, a column
	   each, the number first, as a ranked list has its rank. */
	.h .event {
		display: grid;
		grid-template-areas:
			'icon script subject chain'
			'icon script what what'
			'icon script meta meta';
		grid-template-columns: auto 2rem minmax(0, 1fr) auto;
		align-items: center;
		column-gap: 0.875rem;
		row-gap: 0.125rem;
		padding: 0.625rem 0.25rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .event:first-child {
		border-top: 1px solid var(--color-hairline);
	}

	.h .icon {
		grid-area: icon;
		align-self: start;
		margin-top: 0.125rem;
	}

	.h .subject {
		grid-area: subject;
		min-width: 0;
		font-size: 1.0625rem;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}

	/* The word's script in a slot of its own beside every line of the row, sized
	   to stand in it; a long word is never set too small to read: its row grows. */
	.h .script {
		--glyph: clamp(0.875rem, calc(3.25rem / var(--length, 3)), 1.5rem);
		display: flex;
		grid-area: script;
		align-self: center;
		justify-content: center;
		color: var(--color-ink);
		text-decoration: none;
	}

	.h .script :global(.bichig) {
		line-height: 1.15;
		max-height: none;
		white-space: nowrap;
	}

	.h .what {
		grid-area: what;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.625rem;
		font-size: 0.9375rem;
	}

	.h .meta {
		grid-area: meta;
		min-width: 0;
		overflow-wrap: anywhere;
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.625rem;
		font-size: 0.875rem;
	}

	.h .chain {
		grid-area: chain;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		align-self: start;
		gap: 0.125rem;
		margin-top: 0.25rem;
	}

	.h .hash {
		display: none;
	}

	.h .subject:empty {
		display: none;
	}

	@media (width >= 60rem) {
		.h .event {
			grid-template-areas: 'icon script subject what meta chain';
			grid-template-columns:
				auto 2rem minmax(10.5rem, 1.1fr) minmax(8.5rem, 1fr) minmax(12rem, 1.3fr)
				7rem;
			min-height: 4rem;
			padding-block: 0.5rem;
		}

		.h .icon {
			align-self: center;
			margin: 0;
		}

		.h .subject:empty {
			display: block;
		}

		.h .chain {
			align-self: center;
			margin: 0;
		}
	}

	@media (width >= 64rem) {
		.h .hash {
			display: block;
		}
	}

	/* On the canvas: a strip each, its parts in columns side by side, the strips
	   running on sideways two or three high where the page has the height. The
	   word leads, large; what happened follows with its mark at its head, then
	   who and when, dim; the number and hash close the strip, smallest. */
	.v {
		display: grid;
		flex: none;
		grid-template-rows: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		height: 100%;
		max-height: var(--room);
	}

	.v .event {
		--glyph: clamp(1.375rem, calc(11.5rem / var(--length, 4)), 2.125rem);
		display: grid;
		grid-template-areas: 'subject icon what meta chain';
		grid-template-rows: minmax(0, 1fr);
		grid-template-columns: subgrid;
		grid-column: span 5;
		align-items: start;
		justify-items: start;
		column-gap: 0.625rem;
		min-height: 0;
		padding: 0.875rem 1rem 0.875rem 0.875rem;
		border-left: 1px solid var(--color-hairline);
		overflow: hidden;
	}

	/* The only one has the column to itself. */
	.v .event:only-child {
		--glyph: clamp(1.375rem, calc((var(--room) - 4rem) / var(--length, 4)), 2.75rem);
	}

	.v .subject {
		grid-area: subject;
		margin-right: 0.25rem;
	}

	.v .what {
		grid-area: what;
	}

	.v .meta {
		grid-area: meta;
	}

	.v .chain {
		grid-area: chain;
	}

	.v .subject :global(.bichig) {
		line-height: 1.1;
	}

	.v .icon {
		grid-area: icon;
		width: 1.75rem;
		height: 1.75rem;
	}

	.v .subject,
	.v .chain {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		max-height: 100%;
	}

	/* A line of what happened is one run down its column: the words and their
	   number, or one role, the arrow and the other. */
	.v .what,
	.v .word,
	.v .subject :global(a.word) {
		max-height: 100%;
		line-height: 1.4;
		writing-mode: vertical-lr;
	}

	.v .what {
		font-size: 1rem;
	}

	.v .suggestion,
	.v .role {
		display: inline-block;
		white-space: nowrap;
	}

	.v .meta {
		display: flex;
		gap: 0.375rem;
		max-height: 100%;
		font-size: 0.875rem;
	}

	.v .meta :global(.who) {
		color: var(--color-dim);
	}

	.v .chain {
		gap: 0.375rem;
		padding-left: 0.125rem;
	}

	.v .n {
		font-size: 0.75rem;
	}

	.v .hash {
		font-size: 0.6875rem;
		opacity: 0.7;
		writing-mode: vertical-lr;
	}

	.v .arrow {
		rotate: 90deg;
		vertical-align: middle;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}
</style>
