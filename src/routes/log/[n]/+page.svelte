<script lang="ts">
	// One event of the log: what it was, to which word, by whom and when, what it changed, and
	// whether it still matches the chain. The line the files hold for it and the very text its
	// hash was taken of are folded under it, for whoever checks.
	import Fold from '#lib/ui/Fold.svelte';
	import Line from '#lib/editorial/Line.svelte';
	import SensesDiff from '#lib/editorial/SensesDiff.svelte';
	import { REASONS } from '#lib/content/reasons.ts';
	import { eventFile } from '#lib/events/event.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Copy from '#lib/ui/Copy.svelte';
	import { EVENT_LABEL, listed } from '#lib/ui/events.ts';
	import FieldChanges from '#lib/ui/FieldChanges.svelte';
	import { roleLabel, termLabel } from '#lib/ui/format.ts';
	import { langOf, pieces } from '#lib/ui/html.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import { FIELDS } from '../verify.ts';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const event = $derived(listed(data.event, data.people, data.entries));
	const reason = $derived(REASONS.find((r) => r.code === event.code));
	// An entry's first state is told as what it is; a later one as what changed.
	const first = $derived(event.type === 'word.import' || event.type === 'word.create');
	const intact = $derived(data.hashMatches && (data.prevId === null || data.linkMatches));

	// `data` is JSON and holds no newline, nor does any other field but a reason; whatever
	// follows the ninth newline is the reason, newlines and all.
	const hashed = $derived.by(() => {
		const parts = data.input.split('\n');
		return [...parts.slice(0, 9), parts.slice(9).join('\n')].map((text, i) => ({
			name: FIELDS[i],
			pieces: pieces(text)
		}));
	});
	const coded = $derived(hashed.some((line) => line.pieces.some((piece) => 'code' in piece)));
	const download = $derived('data:text/plain;charset=utf-8,' + encodeURIComponent(data.input));
</script>

<Seo
	title={m.seo_logEventTitle({ n: event.id })}
	description={m.seo_logEventDescription({ n: event.id })}
	bgTitle={m.log_title}
	bgDescription={m.log_lead}
	path="/log/{event.id}"
/>

<Page title={EVENT_LABEL[event.type]}>
	{#snippet head()}
		<div class={['head', vertical && 'v']}>
			<p class="number figure">{event.id}</p>
			<a class="act" href={localize('/log')}><Text of={m.log_title} /></a>
		</div>
	{/snippet}

	<div class={['event', vertical ? 'v' : 'h']}>
		<dl>
			{#if event.entry}
				<Line label={m.log_entry}>
					<a class="word" href={localize(`/w/${event.entry.id}`)}>
						<span aria-hidden="true"><Spelling text={event.entry.bichig} columns={3} /></span>
						<span lang="mn-Cyrl">{event.entry.cyrillic}</span>
					</a>
				</Line>
			{/if}
			{#if event.person}
				<Line label={m.log_subject}>
					<PersonName person={event.person} link />
					{#if event.role}
						<span class="role">
							<del><Text of={roleLabel(event.role.from)} /></del>
							<span class="arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></span>
							<ins><Text of={roleLabel(event.role.to)} /></ins>
						</span>
					{/if}
				</Line>
			{/if}
			{#if event.suggestion}
				<Line label={m.history_suggestion}>
					<a href={localize(`/suggestions/${event.suggestion}`)}>
						<span class="figure">{numbered(event.suggestion)}</span>
					</a>
				</Line>
			{/if}
			{#if data.changes.length > 0}
				<Line label={first ? m.history_state : m.history_event}>
					<FieldChanges
						changes={data.changes}
						state={first}
						people={data.people}
						entries={data.entries}
						right={data.entries[data.event.wordId ?? 0]}
						by={{ id: data.event.actor, at: event.at }}
					/>
				</Line>
			{/if}
			{#if event.definition}
				<Line label={m.ed_meaning}>
					<SensesDiff before={event.definition.before} after={event.definition.after} />
				</Line>
			{/if}
			<Line label={m.log_actor}>
				{#if event.actor}<PersonName person={event.actor} link />{/if}
			</Line>
			<Line label={m.log_time}><When at={event.at} time /></Line>
			{#if reason || event.reason}
				<Line label={m.history_reason}>
					<div class="reason">
						{#if reason}<p><Text of={termLabel(reason)} /></p>{/if}
						{#if event.reason}
							<p class="quoted" lang={langOf(event.reason)}>{event.reason}</p>
						{/if}
					</div>
				</Line>
			{/if}
		</dl>

		<div class="chain">
			{#if intact}
				<p class="ok"><Text of={data.prevId === null ? m.log_first : m.log_intact} /></p>
			{:else}
				{#if !data.hashMatches}<p class="wrong"><Text of={m.log_mismatch} /></p>{/if}
				{#if data.prevId !== null && !data.linkMatches}
					<p class="wrong"><Text of={m.log_unlinked} /></p>
				{/if}
			{/if}
			<nav aria-label={spoken(m.pages)}>
				{#if data.prevId !== null}
					<a class="act" href={localize(`/log/${data.prevId}`)} rel="prev">
						<Text of={m.previous} />
					</a>
				{/if}
				{#if data.nextId !== null}
					<a class="act" href={localize(`/log/${data.nextId}`)} rel="next"><Text of={m.next} /></a>
				{/if}
			</nav>
		</div>

		<Fold title={m.log_raw}>
			<div class="raw">
				<Part title={m.log_line} small>
					{#snippet aside()}<Copy text={data.line} />{/snippet}
					<p class="file" translate="no">data/events/{eventFile(event.id)}</p>
					<code translate="no">{data.line}</code>
				</Part>
				<Part title={m.log_hashed} small>
					{#snippet aside()}
						<Copy text={data.input} />
						<a class="act" href={download} download="event-{event.id}.txt">
							<Text of={m.log_download} />
						</a>
					{/snippet}
					<div class="hashed">
						{#if coded}<p class="dim"><Text of={m.log_hashedHint} /></p>{/if}
						<ol translate="no">
							{#each hashed as line (line.name)}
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
					</div>
				</Part>
				<Part title={m.history_hash} small>
					{#snippet aside()}<Copy text={data.event.hash} />{/snippet}
					<code translate="no">{data.event.hash}</code>
				</Part>
			</div>
		</Fold>
	</div>
</Page>

<style>
	.event {
		display: grid;
		gap: 2rem;
	}

	.head,
	.chain,
	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1.5rem;
	}

	dl {
		display: grid;
		gap: 0.75rem;
	}

	dl,
	p,
	ol {
		margin: 0;
	}

	.number,
	code,
	.file,
	.name {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}

	.number,
	.dim,
	.file,
	.name,
	del,
	.arrow {
		color: var(--color-dim);
	}

	a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	.act {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-weight: 550;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.word {
		--max: 1.75rem;
		--room: 9rem;
		--across: 12rem;
		display: inline-flex;
		align-items: flex-start;
		gap: 0.75rem;
		font-weight: 600;
		text-decoration: none;
	}

	.role {
		display: inline-flex;
		align-items: baseline;
		gap: 0.5rem;
		margin-left: 0.75rem;
	}

	.arrow {
		display: inline-flex;
		align-self: center;
	}

	del,
	ins {
		text-decoration: none;
	}

	.reason {
		display: flex;
		flex-direction: column;
	}

	.quoted {
		max-width: 40rem;
	}

	.ok {
		color: var(--color-ok);
	}

	.wrong {
		color: var(--color-danger);
	}

	.raw {
		display: grid;
		gap: 2rem;
		max-width: 52rem;
	}

	code,
	.file {
		font-size: 0.875rem;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	code {
		font-family: var(--font-mono), var(--font-mongol);
		white-space: pre-wrap;
	}

	.file {
		margin-bottom: 0.5rem;
	}

	.hashed {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.hashed ol {
		display: grid;
		flex: 1;
		gap: 0.25rem;
		min-width: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 6.5rem minmax(0, 1fr);
		gap: 0.75rem;
	}

	.name {
		font-size: 0.8125rem;
		line-height: 1.75;
	}

	mark {
		background: none;
		color: var(--color-acc);
	}

	@media (width < 48rem) {
		li {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}

	/* The fields stand beside one another, as columns do, and the raw record beside whether it
	   matches. */
	.v dl {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 2.25rem;
	}

	.v .chain {
		--down: 12rem;
	}

	@media (width >= 48rem) {
		.v.event {
			grid-template-columns: auto minmax(0, 1fr);
			gap: 2rem 3rem;
			align-items: start;
		}

		.v dl {
			grid-column: 1 / -1;
		}
	}

	:is(.head.v, .v .chain, .v nav, .v .act, .v .role) {
		align-items: flex-start;
	}

	:is(.head.v, .v .chain, .v .raw) :global(.mongol) {
		--leading: 1.35;
		font-size: 1.1875rem;
	}

	.v .arrow {
		align-self: flex-start;
		margin-top: 0.25rem;
	}

	.v :is(.reason, .hashed) {
		flex-direction: row;
		gap: 1.25rem;
	}
</style>
