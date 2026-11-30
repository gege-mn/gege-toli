<script lang="ts">
	// The event log, for anyone to read: every event, imports too, newest
	// first, each a line saying what happened to which word, who did it and
	// when. Its number leads to the event itself; the hashes and how to check
	// the chain wait, folded, at the end.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList, { type ListedEvent } from '#lib/ui/EventList.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayFormatted, sayNumbered } from '#lib/ui/format.ts';
	import Hash from '#lib/ui/Hash.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import { ownWords } from '#lib/ui/validity.ts';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import Verify from './Verify.svelte';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	let wrong = $state<Message>();
	const page = (before?: number | null) => (before ? `/log?before=${before}` : '/log');
	const who = (id: number) => data.people[id] ?? { id, name: null };

	const rows = $derived(
		data.events.map((e): ListedEvent => {
			const entry = e.wordId !== null ? data.entries[e.wordId] : undefined;
			return {
				id: e.id,
				at: e.at,
				type: e.type,
				actor: who(e.actor),
				entry: entry
					? { id: entry.id, bichig: entry.bichig, cyrillic: entry.cyrillic[0] ?? '' }
					: null,
				person: e.subject !== null ? who(e.subject) : null,
				role: e.role ?? null,
				suggestion: e.suggestionId,
				hash: e.hash
			};
		})
	);
</script>

<Seo
	title={m.seo_logTitle()}
	description={m.seo_logDescription()}
	bgTitle={m.log_title}
	bgDescription={m.log_lead}
	path={page(data.before)}
	index={!data.before}
/>

<div class={['log', vertical ? 'v' : 'h']}>
	<ToolHead heading={m.log_title} about={m.log_lead} />

	<section class="list" aria-label={spoken(m.log_title)}>
		{#if data.head.id > 0}
			<p class="count">
				<span class="total">
					<Text of={sayFormatted(m.log_count, { count: { number: data.head.id } })} />
				</span>
				<span class="order"><Text of={m.log_newestFirst} /></span>
			</p>
		{/if}

		{#if data.events.length === 0}
			<EmptyState title={m.changes_emptyTitle} icon="changes" />
		{:else}
			<EventList events={rows} label={m.log_title} />
		{/if}

		{#if data.before || data.next}
			<nav class="pager" aria-label={spoken(m.pages)}>
				{#if data.before}
					<Button
						href={localize('/log')}
						label={m.log_newest}
						icon={vertical ? 'chevron-up' : 'chevron-left'}
						variant="quiet"
					/>
				{/if}
				{#if data.next}
					<Button
						href={localize(page(data.next))}
						label={m.log_older}
						icon={vertical ? 'chevron-down' : 'chevron-right'}
						rel="next"
					/>
				{/if}
			</nav>
		{/if}
	</section>

	<details class="check">
		<summary>
			<Icon name="review" size={18} />
			<Text of={m.log_check} />
		</summary>
		<div class="inside">
			{#if data.head.id > 0}
				<p class="head">
					<span class="label"><Text of={m.log_head} /></span>
					<a href={localize(`/log/${data.head.id}`)}>
						<Figure of={sayNumbered(data.head.id)} />
					</a>
					<Hash hash={data.head.hash} label={m.history_hash} />
				</p>
			{/if}
			<form class="jump" method="GET" action={localize('/log')}>
				<label for="log-event"><Text of={m.log_jump} /></label>
				<span class="field">
					<input
						id="log-event"
						name="event"
						type="number"
						inputmode="numeric"
						min="1"
						max={data.head.id || undefined}
						placeholder={data.head.id ? String(data.head.id) : undefined}
						required
						lang="en"
						aria-describedby={wrong ? 'log-event-error' : undefined}
						aria-invalid={wrong ? true : undefined}
						{@attach ownWords((text) => (wrong = text))}
					/>
					<Button label={m.log_go} type="submit" size="sm" />
				</span>
			</form>
			{#if wrong}
				<p id="log-event-error" class="wrong" role="alert">
					<Icon name="error" size={16} />
					<Text of={wrong} />
				</p>
			{/if}
			<Verify />
		</div>
	</details>
</div>

<style>
	p {
		margin: 0;
	}

	.count {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.total {
		color: var(--color-ink);
	}

	.pager {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	summary {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	.inside {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.label {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
	}

	.head a {
		color: var(--color-acc);
		text-decoration: none;
	}

	.jump {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
	}

	.jump label {
		font-size: 0.9375rem;
	}

	.field {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.wrong {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		margin: 0;
		color: var(--color-danger);
		font-size: 0.875rem;
	}

	.jump input[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	.v .wrong {
		flex-direction: column;
	}

	.jump input {
		width: 8rem;
		min-height: 2.5rem;
		padding: 0.25rem 0.75rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
		writing-mode: horizontal-tb;
	}

	/* Across: down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.h .pager {
		margin-top: 0.75rem;
	}

	.h .check {
		padding-top: 1rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h .inside {
		padding-top: 1rem;
	}

	/* On the canvas: the heading's columns, the list's strips, and the check
	   folded into one column at the end. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .list {
		display: flex;
		flex: none;
		gap: 0.75rem;
		height: 100%;
	}

	.v .count,
	.v .pager,
	.v .head,
	.v .jump,
	.v .field {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		justify-content: flex-start;
		max-height: 100%;
	}

	.v .count {
		font-size: 0.9375rem;
	}

	/* A phone on its side: the newer's button beside the older's. */
	@media (height < 34rem) {
		.v .pager {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	.v .check {
		display: flex;
		flex: none;
		gap: 1.25rem;
		height: 100%;
	}

	.v summary {
		flex-direction: column;
		align-self: flex-start;
		padding: 0.75rem 0.5rem;
		border: 1px solid var(--color-hairline);
		border-radius: 0.875rem;
		font-size: 1.0625rem;
	}

	.v .inside {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		max-height: var(--room);
	}

	/* A phone on its side: the last event, its number and its hash side by side. */
	@media (height < 34rem) {
		.v .inside > .head {
			flex-direction: row;
			align-items: flex-start;
		}
	}
</style>
