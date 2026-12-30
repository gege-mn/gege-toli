<script lang="ts">
	// One suggestion: what it proposes, large, with what was written for it; the decision, taken or
	// to take; what people say of it; and its trail in the log.
	import { enhance } from '$app/forms';
	import Fold from '#lib/ui/Fold.svelte';
	import Decide from '#lib/editorial/Decide.svelte';
	import Decision from '#lib/editorial/Decision.svelte';
	import { subjectOf } from '#lib/editorial/diff.ts';
	import { errorText, type FieldErrors, type Refused } from '#lib/editorial/errors.ts';
	import Proposed from '#lib/editorial/Proposed.svelte';
	import {
		DONE,
		kindOfSuggestion,
		seoText,
		STATE_LABEL,
		STATE_NEXT
	} from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import Button from '#lib/ui/Button.svelte';
	import { EVENT_LABEL } from '#lib/ui/events.ts';
	import { langOf } from '#lib/ui/html.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const view = $derived(data.view);
	const s = $derived(view.suggestion);
	const who = (id: number) => data.people[id] ?? { id, name: null };
	const title = $derived(
		`${seoText(kindOfSuggestion(s))}: ${subjectOf(s, view.entry?.word).cyrillic[0] ?? ''} ${numbered(s.id)}`
	);
	const now = $derived(view.definition ? view.definition.version : view.entry?.version);
	const refused = $derived(form as Refused | null);
	const errorsOf = (action: string): FieldErrors =>
		refused?.action === action ? (refused.errors ?? {}) : {};
	const done = $derived(data.done ? DONE[data.done] : undefined);
	const votes = $derived([
		{ value: 1, act: m.ed_voteFor, cast: m.ed_votesFor, n: view.votes.up },
		{ value: -1, act: m.ed_voteAgainst, cast: m.ed_votesAgainst, n: view.votes.down }
	]);

	const EVENT: Record<string, Message> = {
		'suggestion.open': m.ed_evOpen,
		'suggestion.propose': STATE_LABEL.proposed,
		'suggestion.accept': STATE_LABEL.accepted,
		'suggestion.reject': STATE_LABEL.rejected,
		'suggestion.withdraw': STATE_LABEL.withdrawn,
		'definition.add': EVENT_LABEL['definition.add'],
		'definition.edit': EVENT_LABEL['definition.edit'],
		'definition.remove': EVENT_LABEL['definition.remove']
	};
	const lastComment = () => document.querySelector<HTMLElement>('.thread > li:last-child');
	const hiding = (id: number) => sent({ to: () => document.getElementById(`comment-${id}`) });
</script>

<Seo
	{title}
	description={seoText(m.ed_oneDescription)}
	bgTitle={m.navSuggestions}
	bgDescription={m.ed_listLead}
	path={`/suggestions/${s.id}`}
	index={s.state !== 'rejected' && s.state !== 'withdrawn'}
/>

{#snippet failed(error: FieldErrors['form'])}
	{#if error}<Notice tone="error" text={errorText(error)} />{/if}
{/snippet}

<article class={['page', vertical ? 'v' : 'h']}>
	{#if done}<div class="done"><Notice tone="success" text={done} live /></div>{/if}

	<Proposed {view} people={data.people}>
		<Decision suggestion={s} people={data.people} />

		{#snippet aside()}
			<div class="aside">
				<div class="next">
					<p><Text of={STATE_NEXT[s.state]} /></p>
					{#if data.needsSecond}<p><Text of={m.ed_confirmedNote} /></p>{/if}
				</div>
				<Decide kind={s.kind} offer={data} version={view.stale ? (now ?? null) : null} {refused} />
				{@render failed(errorsOf('vote').form)}
				<div class="votes">
					{#if data.may.vote}
						<form
							method="POST"
							action="?/vote"
							use:enhance={sent({ to: ({ submitter }) => submitter })}
						>
							{#each votes as vote (vote.value)}
								{@const pressed = view.votes.mine === vote.value}
								<button
									type="submit"
									name="value"
									value={pressed ? 0 : vote.value}
									class="vote"
									aria-pressed={pressed}
									aria-label="{spoken(pressed ? m.ed_voteTakeBack : vote.act)}: {vote.n}"
								>
									<Text of={vote.act} />
									<span class="figure n">{vote.n}</span>
								</button>
							{/each}
						</form>
					{:else}
						{#each votes as vote (vote.value)}
							<span class="cast">
								<Text of={vote.cast} />
								<span class="figure n">{vote.n}</span>
							</span>
						{/each}
					{/if}
					{#if data.mine}<span class="cast"><Text of={m.ed_ownNoVote} /></span>{/if}
				</div>
				<p class="to">
					{#if !data.mine && !data.may.comment}
						<a href={data.signInHref}><Text of={m.ed_signInToJoin} /></a>
					{/if}
					{#if s.wordId !== null}
						<a href={localize(`/w/${s.wordId}`)}><Text of={m.ed_seeWord} /></a>
					{/if}
				</p>
			</div>
		{/snippet}

		{#snippet more()}
			{#if view.comments.length > 0 || data.may.comment}
				<Part title={m.ed_comments} id="comments">
					{@render failed(errorsOf('hide').form ?? errorsOf('hide').words)}
					{#if view.comments.length > 0}
						<ol class="thread">
							{#each view.comments as c (c.id)}
								<li id="comment-{c.id}">
									<Byline person={who(c.actor)} at={c.createdAt} />
									<div class="said">
										{#if c.hidden}
											<p class="away why">
												<Text of={m.ed_hidden} />
												{#if c.hiddenReason}
													<span class="quoted" lang={langOf(c.hiddenReason)}>{c.hiddenReason}</span>
												{/if}
											</p>
										{/if}
										{#if c.body !== null}
											<p class={['quoted', c.hidden && 'away']} lang={langOf(c.body)}>{c.body}</p>
										{/if}
										{#if data.may.hide && c.hidden}
											<form method="POST" action="?/hide" use:enhance={hiding(c.id)}>
												<input type="hidden" name="comment" value={c.id} />
												<input type="hidden" name="hidden" value="0" />
												<button type="submit" class="show"><Text of={m.ed_show} /></button>
											</form>
										{:else if data.may.hide}
											<Fold title={m.ed_hide}>
												<form
													method="POST"
													action="?/hide"
													use:enhance={hiding(c.id)}
													class="hiding"
												>
													<input type="hidden" name="comment" value={c.id} />
													<input type="hidden" name="hidden" value="1" />
													<TextField
														label={m.ed_reason}
														name="reason"
														lang="mn-Cyrl"
														required
														maxlength={1000}
													/>
													<Button label={m.ed_hide} type="submit" />
												</form>
											</Fold>
										{/if}
									</div>
								</li>
							{/each}
						</ol>
					{/if}
					{#if data.may.comment}
						<form
							method="POST"
							action="?/comment"
							use:enhance={sent({ to: lastComment })}
							class="write"
						>
							{@render failed(errorsOf('comment').form)}
							<TextArea
								label={m.ed_commentAdd}
								name="body"
								required
								rows={3}
								maxlength={2000}
								error={errorText(errorsOf('comment').comment)}
							/>
							<Button label={m.ed_commentSend} type="submit" />
						</form>
					{/if}
				</Part>
			{/if}

			<Part title={m.ed_events}>
				<ol class="log">
					{#each view.events as e (e.id)}
						<li>
							<a href={localize(`/log/${e.id}`)}><Text of={EVENT[e.type] ?? m.ed_evWord} /></a>
							<Byline person={who(e.actor)} at={e.at} />
						</li>
					{/each}
				</ol>
			</Part>
		{/snippet}
	</Proposed>
</article>

<style>
	.page {
		width: 100%;
		max-width: calc(var(--page) + 2 * var(--gutter));
		padding: 2rem var(--gutter) 4.5rem;
	}

	.v {
		max-width: none;
	}

	.done {
		margin-bottom: 2rem;
	}

	p,
	ol {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.aside,
	.next {
		display: grid;
		gap: 1rem;
	}

	.next {
		gap: 0.5rem;
		color: var(--color-dim);
		line-height: 1.5;
	}

	.votes,
	.votes form,
	.to {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	/* Those who may not vote read how others have. */
	.cast,
	.to a {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-dim);
		text-decoration: none;
	}

	.cast,
	.to a:not(:last-child) {
		margin-right: 1rem;
	}

	.to a {
		font-weight: 550;
	}

	.to a:hover {
		color: var(--color-acc);
	}

	.to:not(:has(a)) {
		display: none;
	}

	.vote {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-md);
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-weight: 500;
		line-height: 1.3;
		cursor: pointer;
	}

	.vote:hover {
		border-color: var(--color-acc);
		color: var(--color-acc);
	}

	.vote[aria-pressed='true'] {
		border-color: var(--color-acc);
		background: var(--color-acc-wash);
		color: var(--color-acc);
	}

	.n {
		font-weight: 400;
	}

	.vote:not(:hover, [aria-pressed='true']) .n {
		color: var(--color-dim);
	}

	.why {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0 0.75rem;
	}

	.away {
		color: var(--color-dim);
	}

	.thread {
		display: grid;
	}

	.thread li {
		display: grid;
		justify-items: start;
		gap: 0.25rem;
		padding-block: 1rem;
		border-top: 1px solid var(--color-hairline);
	}

	.thread li:first-child {
		padding-top: 0;
		border-top: 0;
	}

	.said {
		display: grid;
		gap: 0.25rem;
		min-width: 0;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.show {
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-dim);
		font: inherit;
		font-size: 1rem;
		font-weight: 550;
		cursor: pointer;
	}

	.show:hover {
		color: var(--color-acc);
	}

	.hiding,
	.write {
		display: grid;
		justify-items: start;
		gap: 1rem;
		max-width: 34rem;
	}

	.hiding > :global(.field),
	.write > :global(.field) {
		width: 100%;
	}

	.write {
		padding-top: 1.5rem;
	}

	.write:first-child {
		padding-top: 0;
	}

	.log {
		display: grid;
		gap: 0.5rem;
	}

	.log li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 1rem;
	}

	.log a {
		color: var(--color-ink);
		text-decoration: none;
	}

	.log a:hover {
		color: var(--color-acc);
	}

	.v .next {
		--down: 14rem;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.25rem;
	}

	.v .next :global(.mongol),
	.v .away > :global(.mongol) {
		--leading: 1.4;
		font-size: 1.1875rem;
	}

	.v .votes,
	.v .votes form,
	.v .to {
		align-items: flex-start;
	}

	.v :is(.vote, .cast, .to a) {
		--down: 13rem;
		flex-direction: column;
		font-size: 1.1875rem;
		font-weight: 400;
	}

	.v .vote {
		padding: 0.875rem 0.625rem;
	}

	.v .to a {
		min-width: 1.75rem;
	}

	.v :is(.vote, .cast, .to a) :global(.mongol) {
		--leading: 1.4;
	}

	.v .thread li {
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1rem;
	}

	.v .said {
		gap: 0.75rem;
	}

	.v .log {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 2.25rem;
	}

	.v .log li {
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 0.625rem;
		font-size: 1.125rem;
	}

	@media (width < 48rem) {
		.page {
			padding: 1.25rem var(--gutter) 3.5rem;
		}
	}
</style>
