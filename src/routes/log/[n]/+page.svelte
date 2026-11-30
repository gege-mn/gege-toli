<script lang="ts">
	// One event of the log, for anyone to read: the word first, as the pages of
	// suggestions have it, over it what happened and the event's number, then
	// who did it and when, and whether it still matches the chain. The line the
	// export holds for it and the exact text its hash was taken of are folded
	// away underneath, for whoever checks.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Byline from '#lib/ui/Byline.svelte';
	import Card from '#lib/ui/Card.svelte';
	import { EVENT_ICON, EVENT_LABEL } from '#lib/ui/events.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { roleLabel, sayNumbered } from '#lib/ui/format.ts';
	import { pieces } from '#lib/ui/html.ts';
	import { langOf } from '#lib/ui/html.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import PersonName from '#lib/ui/PersonName.svelte';
	import { ROLE_TONE } from '#lib/ui/roles.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import WordCanvas from '#lib/ui/WordCanvas.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import Verify from '../Verify.svelte';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const event = $derived(data.event);
	const NAMES = [
		'prev',
		'id',
		'at',
		'actor',
		'type',
		'word',
		'suggestion',
		'subject',
		'data',
		'reason'
	];
	// `data` is JSON and holds no newline, nor does any other field but a reason; whatever
	// follows the ninth newline is the reason, newlines and all.
	const lines = $derived.by(() => {
		const parts = data.input.split('\n');
		return [...parts.slice(0, 9), parts.slice(9).join('\n')].map((text, i) => ({
			name: NAMES[i],
			pieces: pieces(text)
		}));
	});
	const download = $derived('data:text/plain;charset=utf-8,' + encodeURIComponent(data.input));
	const who = (id: number) => data.people[id] ?? { id, name: null };
	const entry = $derived(event.wordId !== null ? data.entries[event.wordId] : undefined);
	const intact = $derived(data.hashMatches && (data.prevId === null || data.linkMatches));
	const tone = $derived(event.type.split('.')[0]);
	const what = $derived(event.type === 'word.import' ? m.log_imported : EVENT_LABEL[event.type]);
</script>

<Seo
	title={m.seo_logEventTitle({ n: event.id })}
	description={m.seo_logEventDescription({ n: event.id })}
	bgTitle={m.log_title}
	bgDescription={m.log_lead}
	path="/log/{event.id}"
/>

<div class={['event', vertical ? 'v' : 'h']}>
	<header class="top">
		<a class="back" href={localize('/log')}>
			<Icon name={vertical ? 'chevron-up' : 'chevron-left'} size={16} />
			<Text of={m.log_title} />
		</a>
		<div class="lead">
			{#if vertical}
				<WordCanvas word={entry} href={entry && localize(`/w/${entry.id}`)} as="h1">
					<h1><Text of={what} /></h1>
				</WordCanvas>
			{:else if entry}
				<a
					class="tile dotted"
					href={localize(`/w/${entry.id}`)}
					tabindex="-1"
					aria-hidden="true"
					style:--length={letterLength(entry.bichig)}
				>
					<Bichig text={entry.bichig} size="var(--glyph)" />
				</a>
			{/if}
			<div class="subject">
				<p class="kicker">
					<span class={['icon', `of-${tone}`]} aria-hidden="true">
						<Icon name={EVENT_ICON[event.type]} size={16} />
					</span>
					{#if entry}<Text of={what} />{/if}
					<span class="n"><Figure of={sayNumbered(event.id)} /></span>
				</p>
				{#if entry && !vertical}
					<h1>
						<a class="headword" href={localize(`/w/${entry.id}`)}>
							<span lang="mn-Cyrl">{entry.cyrillic[0]}</span>
						</a>
					</h1>
					<p class="forms">
						{#if entry.cyrillic.length > 1}
							<span lang="mn-Cyrl">{entry.cyrillic.slice(1).join(', ')}</span>
						{/if}
						<span lang="mn-Latn">{entry.roman}</span>
						{#if entry.status !== 'unreviewed'}<StatusBadge status={entry.status} />{/if}
					</p>
				{:else if !vertical}
					<h1><Text of={what} /></h1>
				{:else if entry && entry.status !== 'unreviewed'}
					<p class="forms"><StatusBadge status={entry.status} /></p>
				{/if}
				<p class="meta"><Byline person={who(event.actor)} at={event.at} time /></p>
			</div>
		</div>
		{#if event.subject !== null}
			<p class="about">
				<span class="label"><Text of={m.log_subject} /></span>
				<PersonName person={who(event.subject)} link />
				{#if event.role}
					<span class="role">
						<Badge label={roleLabel(event.role.from)} tone={ROLE_TONE[event.role.from]} />
						<span class="arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></span>
						<Badge label={roleLabel(event.role.to)} tone={ROLE_TONE[event.role.to]} />
					</span>
				{/if}
			</p>
		{/if}
		{#if event.suggestionId !== null}
			<p class="about">
				<a class="link" href={localize(`/suggestions/${event.suggestionId}`)}>
					<Text of={m.history_suggestion} />
					<Figure of={sayNumbered(event.suggestionId)} />
				</a>
			</p>
		{/if}
		{#if event.reason}
			<blockquote class="reason">
				<p class="label"><Text of={m.history_reason} /></p>
				<p class="said quoted" lang={langOf(event.reason)}>{event.reason}</p>
			</blockquote>
		{/if}
		<div class="checks">
			{#if intact}
				<p class="intact">
					<Icon name="success" size={18} />
					<Text of={data.prevId === null ? m.log_first : m.log_intact} />
				</p>
			{:else}
				{#if !data.hashMatches}
					<Badge label={m.log_mismatch} tone="danger" look="outline" icon="error" />
				{/if}
				{#if data.prevId !== null && !data.linkMatches}
					<Badge label={m.log_unlinked} tone="danger" look="outline" icon="error" />
				{/if}
			{/if}
		</div>
		<nav class="steps" aria-label={spoken(m.pages)}>
			{#if data.prevId !== null}
				<Button
					href={localize(`/log/${data.prevId}`)}
					label={m.previous}
					icon={vertical ? 'chevron-up' : 'chevron-left'}
					variant="quiet"
					size="sm"
					rel="prev"
				/>
			{/if}
			{#if data.nextId !== null}
				<Button
					href={localize(`/log/${data.nextId}`)}
					label={m.next}
					icon={vertical ? 'chevron-down' : 'chevron-right'}
					variant="quiet"
					size="sm"
					rel="next"
				/>
			{/if}
		</nav>
	</header>

	<details class="raw">
		<summary>
			<Icon name="review" size={18} />
			<Text of={m.log_raw} />
		</summary>
		<div class="panels">
			<Card as="section" class="panel" aria-labelledby="line" pad="lg">
				<h2 id="line"><Text of={m.log_line} /></h2>
				<p class="file" translate="no"><code>data/events/{event.at.slice(0, 7)}.jsonl</code></p>
				<pre class="json" translate="no"><code>{data.line}</code></pre>
			</Card>

			<Card as="section" class="panel" aria-labelledby="hashed" pad="lg">
				<h2 id="hashed"><Text of={m.log_hashed} /></h2>
				<p class="hint"><Text of={m.log_hashedHint} /></p>
				<ol class="input" translate="no">
					{#each lines as line (line.name)}
						<li>
							<span class="name">{line.name}</span>
							<code>
								{#each line.pieces as piece, i (i)}{#if 'code' in piece}<mark>
											{piece.code}
										</mark>{:else}{piece.text}{/if}{/each}
							</code>
						</li>
					{/each}
				</ol>
				<p class="hash" translate="no">
					<span class="name">sha256</span>
					<code>{event.hash}</code>
				</p>
				<a class="link" href={download} download="event-{event.id}.txt">
					<Text of={m.log_download} />
				</a>
			</Card>

			<Verify />
		</div>
	</details>
</div>

<style>
	h1,
	h2,
	p,
	ol,
	pre,
	blockquote {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.back,
	.link {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		color: var(--color-acc);
		font-size: 0.9375rem;
		text-decoration: none;
	}

	.back:hover,
	.link:hover {
		text-decoration: underline;
	}

	.lead {
		display: flex;
		gap: 1.5rem;
	}

	.subject {
		display: flex;
		gap: 0.625rem;
		min-width: 0;
	}

	.kicker {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	h1 {
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.headword,
	.tile {
		color: var(--color-ink);
		text-decoration: none;
	}

	.headword:hover {
		color: var(--color-acc);
	}

	.forms {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
		color: var(--color-dim);
	}

	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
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

	.about,
	.meta,
	.checks,
	.steps,
	.role {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.75rem;
	}

	.label,
	.hint,
	.file {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.arrow {
		display: inline-flex;
		color: var(--color-dim);
	}

	.intact {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-ok);
		font-size: 0.9375rem;
	}

	.n {
		font-weight: 400;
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

	.panels {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	h2 {
		font-size: var(--text-lg);
		font-weight: 600;
	}

	pre,
	.input {
		padding: 0.875rem 1rem;
		border-radius: var(--radius-sm);
		background: var(--color-wash);
		font-family: var(--font-mono), var(--font-mongol);
		font-size: 0.8125rem;
		line-height: 1.55;
	}

	.json {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.input {
		display: grid;
		gap: 0.25rem;
	}

	.input li,
	.hash {
		display: grid;
		grid-template-columns: 6.5rem minmax(0, 1fr);
		gap: 0.75rem;
	}

	.name {
		color: var(--color-dim);
		font-family: var(--font-mono);
		font-size: 0.75rem;
		line-height: 1.8;
	}

	code {
		font-family: var(--font-mono), var(--font-mongol);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	mark {
		padding: 0 0.125rem;
		border-radius: 0.25rem;
		background: color-mix(in srgb, var(--color-acc) 16%, transparent);
		color: var(--color-acc);
	}

	.hash {
		padding: 0 1rem;
		font-size: 0.8125rem;
	}

	/* Across: the event, then its raw record folded, down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		max-width: 52rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .top {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		overflow-wrap: anywhere;
	}

	.h .subject {
		flex-direction: column;
		justify-content: center;
	}

	/* The word on its canvas, as tall as a long one needs. */
	.tile {
		--glyph: clamp(1.25rem, calc(8rem / var(--length)), 2.75rem);
		display: grid;
		flex: none;
		place-items: center;
		align-self: flex-start;
		width: 7.5rem;
		min-height: 9rem;
		padding: 1rem;
	}

	.tile :global(.bichig) {
		max-height: none;
		line-height: 1.15;
		white-space: nowrap;
	}

	/* The quiet buttons' own padding stands outside the page's edge. */
	.h .steps {
		margin-left: -0.75rem;
	}

	@media (width < 30rem) {
		.lead {
			gap: 1rem;
		}

		.tile {
			--glyph: clamp(1.125rem, calc(6.5rem / var(--length)), 2rem);
			width: 5rem;
			min-height: 7rem;
			padding: 0.75rem;
			border-radius: 1.25rem;
		}
	}

	.h .raw {
		padding-top: 1rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h .panels {
		padding-top: 1rem;
	}

	@media (width < 34rem) {
		.input li,
		.hash {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}

	/* On the canvas: the event in columns, the raw record folded into one
	   column after it; opened, its panels stand side by side, and the data in
	   them is turned on its side as a page is, as every Latin letter and digit
	   is: the lines follow one another to the left. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .top {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1.25rem;
		height: 100%;
	}

	.v .lead,
	.v .subject {
		align-items: flex-start;
		max-height: 100%;
	}

	.v .lead {
		gap: clamp(1rem, 2vw, 1.75rem);
		height: 100%;
	}

	.v .subject {
		gap: 1rem;
	}

	.v .back,
	.v .kicker,
	.v .about,
	.v .forms,
	.v .checks,
	.v .steps,
	.v .role,
	.v .intact {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v h1 {
		--leading: 1.2;
		font-size: clamp(1.875rem, 3.4vw, 2.75rem);
		font-weight: 400;
	}

	.v .kicker {
		order: 1;
		font-size: 1.0625rem;
	}

	.v .meta {
		order: 2;
	}

	.v .back {
		font-size: 1.0625rem;
	}

	.v .about .link {
		flex-direction: column;
		gap: 0.5rem;
	}

	/* A phone on its side: whom it is about beside what it was. */
	@media (height < 34rem) {
		.v .about {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	.v .arrow {
		rotate: 90deg;
	}

	.v .reason {
		flex-direction: row;
		max-height: 100%;
		border-left: 0;
		border-top: 3px solid var(--color-hairline);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
	}

	.v .said {
		max-height: min(var(--room) - 2rem, 20rem);
	}

	.v .raw {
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

	.v .panels {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		max-height: var(--room);
	}

	.v :global(.panel) {
		max-height: 100%;
	}

	.v .panels :global(.mongol) {
		max-height: calc(var(--room) - 4.25rem);
	}

	.v pre,
	.v .input,
	.v .hash,
	.v .file {
		flex: none;
		align-self: flex-start;
		max-height: calc(var(--room) - 4rem);
		writing-mode: vertical-rl;
	}

	.v .input,
	.v .hash {
		height: calc(var(--room) - 4rem);
	}

	.v .input li,
	.v .hash {
		grid-template-columns: 5.5rem minmax(0, 1fr);
	}

	.v .hash {
		padding: 1rem 0;
	}

	/* Where a line is short, each name has one of its own. */
	@media (height < 34rem) {
		.v .input {
			gap: 0.625rem;
		}

		.v .input li,
		.v .hash {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}

	.v .panels .link {
		flex-direction: column;
	}
</style>
