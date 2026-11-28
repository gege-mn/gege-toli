<script lang="ts">
	// The event log itself, for whoever wants to check it: every event, imports
	// too, newest first, with the hash before it and its own.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { EVENT_LABEL, shortHash } from '#lib/ui/events.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered, sayNumeral } from '#lib/ui/format.ts';
	import Hash from '#lib/ui/Hash.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import Verify from './Verify.svelte';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const page = (before?: number | null) => (before ? `/log?before=${before}` : '/log');
</script>

<Seo
	title={m.seo_logTitle()}
	description={m.seo_logDescription()}
	path={page(data.before)}
	index={!data.before}
/>

<div class={['log', vertical ? 'v' : 'h']}>
	<header class="top">
		<h1><Text of={m.log_title} /></h1>
		<p class="lead"><Text of={m.log_lead} /></p>
		{#if data.head.id > 0}
			<p class="head">
				<span class="label"><Text of={m.log_head} /></span>
				<a href={localize(`/log/${data.head.id}`)}>
					<span class="figure">
						<Figure of={sayNumbered(data.head.id)} />
					</span>
				</a>
				<Hash hash={data.head.hash} label={m.history_hash} />
			</p>
		{/if}
		<form class="jump" method="GET" action={localize('/log')}>
			<label for="log-event"><Text of={m.log_jump} /></label>
			<input
				id="log-event"
				name="event"
				type="number"
				inputmode="numeric"
				min="1"
				max={data.head.id || undefined}
				required
				lang="en"
			/>
			<Button label={m.log_go} type="submit" size="sm" />
		</form>
	</header>

	{#if data.events.length === 0}
		<EmptyState title={m.changes_emptyTitle} icon="changes" />
	{:else if vertical}
		<ol class="chain" aria-label={spoken(m.log_title)}>
			{#each data.events as event (event.id)}
				<li>
					<a class="n figure" href={localize(`/log/${event.id}`)}>
						<Figure of={sayNumeral(event.id)} />
					</a>
					<span class="type"><Text of={EVENT_LABEL[event.type]} /></span>
					<span class="side"><When at={event.at} time /></span>
					<span class="side mono" translate="no">{shortHash(event.hash)}</span>
					<span class="side mono dim" translate="no">{shortHash(event.prevHash)}</span>
				</li>
			{/each}
		</ol>
	{:else}
		<!-- A table wider than the window scrolls, and keys must reach it. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="rows" role="region" aria-label={spoken(m.log_title)} tabindex="0">
			<table>
				<thead>
					<tr>
						<th scope="col"><Text of={m.log_number} /></th>
						<th scope="col"><Text of={m.log_time} /></th>
						<th scope="col"><Text of={m.log_type} /></th>
						<th scope="col"><Text of={m.log_actor} /></th>
						<th scope="col"><Text of={m.log_entry} /></th>
						<th scope="col"><Text of={m.history_prevHash} /></th>
						<th scope="col"><Text of={m.history_hash} /></th>
					</tr>
				</thead>
				<tbody>
					{#each data.events as event (event.id)}
						<tr>
							<td class="n"><a href={localize(`/log/${event.id}`)}>{event.id}</a></td>
							<td class="when"><When at={event.at} time /></td>
							<td class="type"><Text of={EVENT_LABEL[event.type]} /></td>
							<td class="n"><a href={localize(`/u/${event.actor}`)}>{event.actor}</a></td>
							<td class="n">
								{#if event.wordId !== null}<a href={localize(`/w/${event.wordId}`)}>
										{event.wordId}
									</a>{/if}
							</td>
							<td class="mono dim">{shortHash(event.prevHash)}</td>
							<td class="mono">{shortHash(event.hash)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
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

	<Verify />
</div>

<style>
	h1,
	p {
		margin: 0;
	}

	.lead {
		max-width: 42rem;
		color: var(--color-dim);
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

	.head a,
	td a {
		color: var(--color-acc);
		font-variant-numeric: tabular-nums;
		text-decoration: none;
	}

	.head a:hover,
	td a:hover {
		text-decoration: underline;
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

	.jump input {
		width: 8rem;
		min-height: 2.25rem;
		padding: 0.25rem 0.625rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-sm);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
		writing-mode: horizontal-tb;
	}

	.rows {
		max-width: 100%;
		overflow-x: auto;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.875rem;
	}

	th,
	td {
		padding: 0.5rem 0.875rem;
		text-align: left;
		white-space: nowrap;
	}

	th {
		border-bottom: 1px solid var(--color-hairline);
		color: var(--color-dim);
		font-weight: 500;
	}

	tbody tr + tr td {
		border-top: 1px solid var(--color-wash);
	}

	.n {
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	/* A finger's size to the touch, though the number is small. */
	a.n {
		position: relative;
	}

	a.n::after {
		content: '';
		position: absolute;
		inset: 50% auto auto 50%;
		width: 2.75rem;
		height: 2.75rem;
		translate: -50% -50%;
	}

	.mono {
		font-family: var(--font-mono);
		font-size: 0.8125rem;
	}

	.dim {
		color: var(--color-dim);
	}

	.pager {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	/* Across: down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
	}

	.h .top {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.875rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	/* In columns: the title and how to read the log stand as columns; the
	   table is data and lies across, in a frame as tall as the page that
	   scrolls down by itself. */
	.v {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .top,
	.v .head,
	.v .jump,
	.v .pager {
		display: flex;
		flex: none;
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 1rem;
		height: 100%;
	}

	.v .head,
	.v .jump,
	.v .pager {
		flex-direction: column;
		align-items: center;
		height: auto;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .lead {
		max-width: none;
		max-height: var(--room);
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		max-height: var(--room);
	}

	.chain {
		display: flex;
		gap: 0.375rem;
		height: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Each event a column, the chain running left to right. */
	.chain li {
		position: relative;
		display: flex;
		flex-direction: column;
		flex-wrap: wrap;
		align-content: flex-start;
		align-items: center;
		gap: 0.625rem;
		max-height: 100%;
		padding: 0.75rem 0.5rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
	}

	.chain li + li::before {
		position: absolute;
		top: 1.6rem;
		left: calc(-0.375rem - 1px);
		width: 0.375rem;
		height: 1px;
		background: var(--color-hairline);
		content: '';
	}

	.chain .n {
		color: var(--color-acc);
		font-size: 0.875rem;
		font-weight: 600;
		text-decoration: none;
	}

	.chain .type {
		max-height: 12rem;
		font-size: 1rem;
	}

	.side {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}
</style>
