<script lang="ts">
	// One event of the log: what it was, the line the export holds for it, and
	// the exact text its hash was taken of, checked here against its hash and
	// against the event before it.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import EntryCard from '#lib/ui/EntryCard.svelte';
	import { EVENT_LABEL } from '#lib/ui/events.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import { pieces } from '#lib/ui/html.ts';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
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
</script>

<Seo
	title={m.seo_logEventTitle({ n: event.id })}
	description={m.seo_logEventDescription({ n: event.id })}
	path="/log/{event.id}"
/>

<div class={['event', vertical ? 'v' : 'h']}>
	<header class="top">
		<a class="back" href={localize('/log')}><Text of={m.log_title} /></a>
		<h1>
			<Text of={m.history_event} />
			<span class={['n', vertical && 'upright-number']}><Figure of={sayNumbered(event.id)} /></span>
		</h1>
		<p class="what"><Text of={EVENT_LABEL[event.type]} /></p>
		<p class="meta">
			<When at={event.at} time />
			<PersonName person={who(event.actor)} link />
		</p>
		<div class="checks">
			{#if data.hashMatches}
				<Badge label={m.log_matches} tone="ok" icon="success" />
			{:else}
				<Badge label={m.log_mismatch} tone="danger" look="outline" icon="error" />
			{/if}
			{#if data.prevId === null}
				<Badge label={m.log_first} icon="info" />
			{:else if data.linkMatches}
				<Badge label={m.log_linked} tone="ok" icon="success" />
			{:else}
				<Badge label={m.log_unlinked} tone="danger" look="outline" icon="error" />
			{/if}
		</div>
		{#if entry}<EntryCard {entry} size="md" />{/if}
		{#if event.subject !== null}
			<p class="meta">
				<span class="label"><Text of={m.log_subject} /></span>
				<PersonName person={who(event.subject)} link />
			</p>
		{/if}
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
		<a class="download" href={download} download="event-{event.id}.txt">
			<Text of={m.log_download} />
		</a>
	</Card>

	<Verify />
</div>

<style>
	h1,
	h2,
	p,
	ol,
	pre {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.back,
	.download {
		color: var(--color-acc);
		font-size: 0.9375rem;
		text-decoration: none;
	}

	.back:hover,
	.download:hover {
		text-decoration: underline;
	}

	h1 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
	}

	.n {
		font-variant-numeric: tabular-nums;
	}

	.what {
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.meta,
	.checks,
	.steps {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.75rem;
	}

	.meta,
	.label,
	.hint,
	.file {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	h2 {
		font-size: var(--text-lg);
		font-weight: 600;
	}

	pre,
	.input,
	.hash,
	.file {
		writing-mode: horizontal-tb;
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

	/* Across: the event, then its line and its hashed text, down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		max-width: 56rem;
	}

	.h .top {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	@media (width < 34rem) {
		.input li,
		.hash {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}

	/* In columns: the event stands as columns; what was hashed is data, and
	   lies across in cards as tall as the page. */
	.v {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .top {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1rem;
		height: 100%;
	}

	.v h1,
	.v .meta,
	.v .checks,
	.v .steps {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .what {
		font-weight: 400;
		font-size: 1.25rem;
	}

	.v .back {
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		max-height: 100%;
	}

	.v :global(.panel) {
		max-height: 100%;
	}

	.v pre,
	.v .input {
		width: 30rem;
		max-height: 100%;
		overflow: auto;
		align-self: flex-start;
	}

	.v .hash {
		width: 22rem;
		align-self: flex-start;
	}

	.v .hint,
	.v .file {
		max-height: 100%;
	}

	.v .file {
		writing-mode: vertical-lr;
	}
</style>
