<script lang="ts">
	// One event of the dictionary: what happened, when and by whom, why, and
	// what it changed. The history of an entry shows each change in full; the
	// list of recent changes names the entry and the fields that changed.
	import { REASONS } from '#lib/content/reasons.ts';
	import type { Contributor } from '#lib/contributors.ts';
	import type { EntryLink, EventView } from '#lib/history.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from './Badge.svelte';
	import Byline from './Byline.svelte';
	import Card from './Card.svelte';
	import EntryCard from './EntryCard.svelte';
	import { EVENT_ICON, EVENT_LABEL, FIELD_LABEL } from './events.ts';
	import FieldChanges from './FieldChanges.svelte';
	import Figure from './Figure.svelte';
	import { roleLabel, sayNumbered, termLabel } from './format.ts';
	import Hash from './Hash.svelte';
	import { langOf } from './html.ts';
	import Icon from './Icon.svelte';
	import PersonName from './PersonName.svelte';
	import { ROLE_TONE } from './roles.ts';
	import Text from './Text.svelte';

	type People = Readonly<Record<number, { id: number; name: Contributor['name'] | null }>>;

	type Props = {
		event: EventView;
		people: People;
		entries: Readonly<Record<number, EntryLink>>;
		/** `full` shows every change; `summary` names the entry and the fields. */
		detail?: 'full' | 'summary';
		/** The level of its heading: 2 under a page's h1, 3 inside a section. */
		level?: 2 | 3;
		/** Shows the event's hash beside its number; by default only with `full`. */
		showHash?: boolean;
		class?: string;
	};

	let {
		event,
		people,
		entries,
		detail = 'full',
		level = 2,
		showHash,
		class: className
	}: Props = $props();

	const vertical = isVertical();
	const who = (id: number) => people[id] ?? { id, name: null };
	const reason = $derived(event.code ? REASONS.find((r) => r.code === event.code) : undefined);
	const entry = $derived(event.wordId !== null ? entries[event.wordId] : undefined);
	const related = $derived(
		event.into !== undefined
			? { label: m.history_splitInto, entry: entries[event.into] }
			: event.from !== undefined
				? { label: m.history_splitFrom, entry: entries[event.from] }
				: undefined
	);
	// The first state of an entry is every field it has, not a change of any.
	const fields = $derived(
		event.type === 'word.import' || event.type === 'word.create' ? [] : (event.changes ?? [])
	);
</script>

<Card as="li" pad="md" class={['event', vertical ? 'v' : 'h', className].filter(Boolean).join(' ')}>
	<header class="head">
		<span class={['icon', `of-${event.type.split('.')[0]}`]}>
			<Icon name={EVENT_ICON[event.type]} size={18} />
		</span>
		<svelte:element this={`h${level}`} class="what">
			<Text of={EVENT_LABEL[event.type]} />
		</svelte:element>
		<p class="meta">
			<Byline person={who(event.actor)} at={event.at} time />
		</p>
	</header>

	{#if detail === 'summary' && entry}
		<EntryCard {entry} />
	{/if}

	{#if event.role && event.subject !== null}
		<p class="role">
			<PersonName person={who(event.subject)} link />
			<span class="turn">
				<Badge label={roleLabel(event.role.from)} tone={ROLE_TONE[event.role.from]} />
				<span class="arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></span>
				<Badge label={roleLabel(event.role.to)} tone={ROLE_TONE[event.role.to]} />
			</span>
		</p>
	{/if}

	{#if related?.entry}
		<div class="related">
			<p class="label"><Text of={related.label} /></p>
			<EntryCard entry={related.entry} />
		</div>
	{/if}

	{#if event.suggestionId !== null}
		<p class="suggestion">
			<a href={localize(`/suggestions/${event.suggestionId}`)}>
				<Text of={m.history_suggestion} />
				<span class="number figure">
					<Figure of={sayNumbered(event.suggestionId)} />
				</span>
			</a>
		</p>
	{/if}

	{#if reason}
		<p class="term reason-code"><Text of={termLabel(reason)} /></p>
	{/if}

	{#if event.reason}
		<blockquote class="reason">
			<p class="label"><Text of={m.history_reason} /></p>
			<p class="said quoted" lang={langOf(event.reason)}>{event.reason}</p>
		</blockquote>
	{/if}

	{#if detail === 'full' && event.changes && event.changes.length > 0}
		<FieldChanges changes={event.changes} {people} />
	{:else if detail === 'summary' && fields.length > 0}
		<p class="fields">
			<span class="label"><Text of={m.changes_changed} /></span>
			{#each fields as change (change.field)}<span class="field">
					<Text of={FIELD_LABEL[change.field]} />
				</span>{/each}
		</p>
	{/if}

	<footer class="foot">
		<a class="link" href={localize(`/log/${event.id}`)}>
			<span class="vh"><Text of={m.history_event} /></span>
			<span class="number figure">
				<Figure of={sayNumbered(event.id)} />
			</span>
		</a>
		{#if showHash ?? detail === 'full'}<Hash hash={event.hash} label={m.history_hash} />{/if}
	</footer>
</Card>

<style>
	p,
	.what,
	blockquote {
		margin: 0;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.75rem;
	}

	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 999px;
		background: var(--color-wash);
		color: var(--color-ink);
	}

	.icon.of-word {
		background: color-mix(in srgb, var(--color-acc) 12%, transparent);
		color: var(--color-acc);
	}

	.icon.of-suggestion {
		background: color-mix(in srgb, var(--color-info) 12%, transparent);
		color: var(--color-info);
	}

	.what {
		font-size: 1rem;
		font-weight: 600;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.625rem;
		margin-left: auto;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.label {
		color: var(--color-dim);
		font-size: 0.8125rem;
	}

	.turn,
	.role,
	.fields,
	.suggestion,
	.related {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
	}

	.arrow {
		display: inline-flex;
		color: var(--color-dim);
	}

	.strong {
		font-weight: 600;
	}

	.suggestion a {
		color: var(--color-acc);
		text-decoration: none;
	}

	.suggestion a:hover {
		text-decoration: underline;
	}

	/* The event's place in the log, quiet: for those who check the chain. */
	.link {
		position: relative;
		color: var(--color-dim);
		text-decoration: none;
	}

	.link:hover {
		color: var(--color-acc);
	}

	.link::after {
		content: '';
		position: absolute;
		inset: 50% auto auto 50%;
		width: 2.75rem;
		height: 2.75rem;
		translate: -50% -50%;
	}

	.reason {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.625rem 0.875rem;
		border-left: 3px solid var(--color-hairline);
		background: var(--color-wash);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
	}

	.field {
		padding: 0.125rem 0.5rem;
		border-radius: 999px;
		background: var(--color-wash);
		font-size: 0.8125rem;
	}

	.number {
		font-variant-numeric: tabular-nums;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem 0.875rem;
		font-size: 0.8125rem;
	}

	/* In columns: the event's parts stand side by side from one line at the
	   top, the icon first, then what happened and who did it when, each in the
	   same place on every card; its number stands at the card's far end. */
	:global(.event.v) {
		align-items: flex-start;
		min-height: 0;
		max-height: 100%;
	}

	:global(.event.v) .head {
		display: contents;
	}

	:global(.event.v) > :global(*) {
		flex: none;
	}

	:global(.event.v) .meta,
	:global(.event.v) .role,
	:global(.event.v) .fields,
	:global(.event.v) .suggestion,
	:global(.event.v) .related,
	:global(.event.v) .foot {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	:global(.event.v) .meta {
		margin: 0;
		margin-right: 0.25rem;
	}

	:global(.event.v) .suggestion a,
	:global(.event.v) .role {
		writing-mode: vertical-lr;
	}

	:global(.event.v) .suggestion a {
		display: block;
		line-height: 1.45;
	}

	:global(.event.v) .role {
		display: block;
		line-height: 1.45;
	}

	/* A length, as a text's below: the roles go on into a second column where the
	   card has no height for both. */
	@media (height < 34rem) {
		:global(.event.v) .role {
			max-height: calc(var(--room) - 2.5rem);
		}
	}

	:global(.event.v) .turn {
		display: inline-flex;
		gap: 0.375rem;
	}

	:global(.event.v) .arrow {
		rotate: 90deg;
		vertical-align: middle;
	}

	:global(.event.v) .what {
		font-size: 1.125rem;
		font-weight: 400;
	}

	:global(.event.v) .reason {
		flex-direction: row;
		max-height: 100%;
		border-left: 0;
		border-top: 3px solid var(--color-hairline);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
		padding: 0.75rem 0.625rem;
	}

	/* A length, not a share of the card: turned on its side, a text's width
	   is worked out from the height it is given before the card's is known. */
	:global(.event.v) .said {
		max-height: min(var(--room) - 5rem, 15rem);
	}

	/* The entry as tall as the card, so the cards of a column look alike. */
	:global(.event.v) :global(.entry-card) {
		height: 100%;
	}

	:global(.event.v) .foot {
		justify-content: flex-start;
		margin-left: auto;
	}

	:global(.event.v) :global(.mongol) {
		--leading: 1.45;
		max-height: 100%;
	}
</style>
