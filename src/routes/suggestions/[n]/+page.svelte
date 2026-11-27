<script lang="ts">
	import { enhance } from '$app/forms';
	import { REASONS } from '#lib/content/reasons.ts';
	import type { Proposal } from '#lib/editorial/diff.ts';
	import DiffView from '#lib/editorial/DiffView.svelte';
	import { errorText, type FieldErrors, type FieldName } from '#lib/editorial/errors.ts';
	import Person from '#lib/editorial/Person.svelte';
	import {
		DONE,
		KIND_LABEL,
		reasonMeaning,
		reasonWords,
		seoText,
		STATE_LABEL
	} from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumber, sayNumbered, statusLabel, termLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const view = $derived(data.view);
	const s = $derived(view.suggestion);
	const word = $derived(
		s.kind === 'split' ? (s.proposal as { keep: Proposal }).keep : (s.proposal as Proposal)
	);
	const title = $derived(`${seoText(KIND_LABEL[s.kind])} ${numbered(s.id)}`);
	const failed = $derived(form as { action?: string; errors?: FieldErrors } | null);
	const errorsOf = (action: string): FieldErrors =>
		failed?.action === action ? (failed.errors ?? {}) : {};
	const err = (action: string, field: FieldName) => errorText(errorsOf(action)[field]);
	const done = $derived(data.done ? DONE[data.done] : undefined);
	const TONE = {
		open: 'neutral',
		proposed: 'info',
		pending: 'warn',
		accepted: 'ok',
		rejected: 'danger',
		withdrawn: 'neutral'
	} as const;
	const decided = $derived(s.decidedBy !== null || s.state === 'withdrawn');
	const reason = $derived(s.reasonCode ? reasonWords(s.reasonCode) : null);
	const reasons = $derived(
		REASONS.filter((r) => data.editor || r.reviewer).map((r) => ({
			value: r.code,
			label: termLabel(r)
		}))
	);
	const editorBlocked = $derived(data.editor && !data.passkeyFresh);

	const EVENT: Record<string, Message> = {
		'suggestion.open': m.ed_evOpen,
		'suggestion.propose': STATE_LABEL.proposed,
		'suggestion.accept': STATE_LABEL.accepted,
		'suggestion.reject': STATE_LABEL.rejected,
		'suggestion.withdraw': STATE_LABEL.withdrawn
	};
	const eventLabel = (type: string) => EVENT[type] ?? m.ed_evWord;
</script>

<Seo
	{title}
	description={seoText(m.ed_oneDescription)}
	path={`/suggestions/${s.id}`}
	index={s.state !== 'rejected' && s.state !== 'withdrawn'}
/>

{#snippet confirm(action: string, label: Message = m.ed_confirm)}
	<Checkbox {label} name="confirm" value="1" required error={err(action, 'confirm')} />
{/snippet}

{#snippet formError(action: string)}
	{#if errorsOf(action).form}<Notice tone="error" text={err(action, 'form')} />{/if}
{/snippet}

<article class={['page', vertical ? 'v' : 'h']}>
	<header class="head">
		<h1>
			<Text of={KIND_LABEL[s.kind]} />
			<span class="upright-number number"><Figure of={sayNumbered(s.id)} /></span>
		</h1>
		<div class="tags">
			<Badge label={STATE_LABEL[s.state]} tone={TONE[s.state]} />
			{#if s.wordId !== null}
				<a class="entry" href={localize(`/w/${s.wordId}`)}>
					<Bichig text={word.bichig} twin={word.cyrillic[0]} size="lg" />
					<span class="upright-number"><Figure of={sayNumbered(s.wordId)} /></span>
				</a>
			{:else}
				<Bichig text={word.bichig} twin={word.cyrillic[0]} size="lg" />
			{/if}
		</div>
		<p class="by">
			<span class="label"><Text of={m.ed_author} /></span>
			<Person id={s.actor} people={data.people} />
			<time datetime={s.createdAt}><Figure of={sayDate(s.createdAt)} /></time>
		</p>
	</header>

	{#if done}<Notice tone="success" text={done} live />{/if}

	<section class="part change" aria-labelledby="change-title">
		<h2 id="change-title"><Text of={m.ed_change} /></h2>
		{#if view.stale}
			<Notice tone="warning" title={m.ed_staleTitle} text={m.ed_staleText} />
		{/if}
		{#if view.split}
			<DiffView diff={view.split.keep} title={m.ed_splitKeep} />
			<DiffView diff={view.split.into} title={m.ed_splitInto} />
		{:else}
			<DiffView diff={view.diff} title={view.stale ? m.ed_againstThen : undefined} />
			{#if view.current}<DiffView diff={view.current} title={m.ed_againstNow} />{/if}
		{/if}
	</section>

	<section class="part" aria-labelledby="evidence-title">
		<h2 id="evidence-title"><Text of={m.ed_evidence} /></h2>
		{#if s.evidence}<p class="said">{s.evidence}</p>{:else}<p class="none">
				<Text of={m.ed_noEvidence} />
			</p>{/if}
		{#if s.comment}
			<h3><Text of={m.ed_fieldComment} /></h3>
			<p class="said">{s.comment}</p>
		{/if}
	</section>

	{#if decided || s.state === 'pending'}
		<section class="part" aria-labelledby="decision-title">
			<h2 id="decision-title"><Text of={m.ed_decision} /></h2>
			{#if s.state === 'pending'}<Notice tone="info" text={m.ed_pendingNote} />{/if}
			<dl class="facts">
				{#if s.decidedBy !== null}
					<div>
						<dt><Text of={m.ed_decidedBy} /></dt>
						<dd>
							<Person id={s.decidedBy} people={data.people} />
							{#if s.decidedAt}<time datetime={s.decidedAt}>
									<Figure of={sayDate(s.decidedAt)} />
								</time>{/if}
						</dd>
					</div>
				{/if}
				{#if s.secondBy !== null}
					<div>
						<dt><Text of={m.ed_secondBy} /></dt>
						<dd><Person id={s.secondBy} people={data.people} /></dd>
					</div>
				{/if}
				{#if s.acceptStatus}
					<div>
						<dt><Text of={m.ed_acceptedAs} /></dt>
						<dd><StatusBadge status={s.acceptStatus} /></dd>
					</div>
				{/if}
				{#if reason && s.reasonCode}
					<div>
						<dt><Text of={m.ed_reason} /></dt>
						<dd>
							<Badge label={reason} tone="danger" look="outline" />
							<span class="meaning">{reasonMeaning(s.reasonCode)}</span>
						</dd>
					</div>
				{/if}
				{#if s.decision}
					<div>
						<dt><Text of={m.ed_words} /></dt>
						<dd class="said">{s.decision}</dd>
					</div>
				{/if}
			</dl>
		</section>
	{/if}

	{#if data.may.withdraw || data.may.propose || data.may.reject || data.may.accept || data.may.agree || data.firstEditor || (data.mine && data.editor === false)}
		<section class="part actions" aria-labelledby="actions-title">
			<h2 id="actions-title"><Text of={m.ed_actions} /></h2>
			{#if data.firstEditor}<Notice text={m.ed_firstEditorNote} />{/if}
			{#if editorBlocked && (data.may.accept || data.may.agree)}
				<Notice tone="warning" text={m.ed_passkeyNeeded}>
					<Button
						label={m.ed_passkeyCheck}
						href={data.passkeyHref}
						icon="key"
						variant="primary"
						size="sm"
					/>
				</Notice>
			{/if}

			{#if data.may.accept && !editorBlocked}
				<Card as="section" class="action">
					<form method="POST" action="?/accept" use:enhance class="form">
						{@render formError('accept')}
						<Select
							label={m.ed_fieldStatus}
							name="status"
							value="ruled"
							options={[
								{ value: 'ruled', label: statusLabel('ruled') },
								{ value: 'proposed', label: statusLabel('proposed') }
							]}
							error={err('accept', 'status')}
						/>
						<TextArea
							label={m.ed_words}
							name="words"
							hint={m.ed_wordsHint}
							optional
							rows={2}
							maxlength={1000}
							error={err('accept', 'words')}
						/>
						{#if view.stale && view.entry}
							<input type="hidden" name="version" value={view.entry.version} />
							{@render confirm('accept', m.ed_confirmStale)}
						{:else}
							{@render confirm('accept')}
						{/if}
						<Button label={m.ed_accept} type="submit" variant="primary" icon="done" />
					</form>
				</Card>
			{/if}

			{#if data.may.agree && !editorBlocked}
				<Card as="section" class="action">
					<form method="POST" action="?/agree" use:enhance class="form">
						{@render formError('agree')}
						<TextArea
							label={m.ed_words}
							name="words"
							optional
							rows={2}
							maxlength={1000}
							error={err('agree', 'words')}
						/>
						{@render confirm('agree', view.stale ? m.ed_confirmStale : m.ed_confirm)}
						<Button label={m.ed_agree} type="submit" variant="primary" icon="done" />
					</form>
				</Card>
			{/if}

			{#if data.may.propose}
				<Card as="section" class="action">
					<form method="POST" action="?/propose" use:enhance class="form">
						{@render formError('propose')}
						<p class="hint"><Text of={m.ed_markProposedHint} /></p>
						<TextArea label={m.ed_words} name="words" optional rows={2} maxlength={1000} />
						{@render confirm('propose')}
						<Button label={m.ed_markProposed} type="submit" icon="review" />
					</form>
				</Card>
			{/if}

			{#if data.may.reject && !(editorBlocked && data.editor)}
				<Card as="section" class="action">
					<form method="POST" action="?/reject" use:enhance class="form">
						{@render formError('reject')}
						<Select
							label={m.ed_reason}
							name="code"
							options={reasons}
							required
							error={err('reject', 'code')}
						/>
						<TextArea
							label={m.ed_words}
							name="words"
							hint={m.ed_wordsHint}
							optional
							rows={2}
							maxlength={1000}
							error={err('reject', 'words')}
						/>
						{@render confirm('reject')}
						<Button label={m.ed_reject} type="submit" variant="danger" icon="close" />
					</form>
				</Card>
			{/if}

			{#if data.may.withdraw}
				<Card as="section" class="action">
					<form method="POST" action="?/withdraw" use:enhance class="form">
						{@render formError('withdraw')}
						<p class="hint"><Text of={m.ed_withdrawHint} /></p>
						{@render confirm('withdraw', m.ed_withdraw)}
						<Button label={m.ed_withdraw} type="submit" variant="danger" icon="arrow-left" />
					</form>
				</Card>
			{/if}
		</section>
	{/if}

	<section class="part votes" aria-labelledby="votes-title">
		<h2 id="votes-title"><Text of={m.ed_votes} /></h2>
		{@render formError('vote')}
		<form method="POST" action="?/vote" use:enhance class="vote">
			{#each [{ v: 1, label: m.ed_voteFor, n: view.votes.up, icon: 'chevron-up' as const }, { v: -1, label: m.ed_voteAgainst, n: view.votes.down, icon: 'chevron-down' as const }] as b (b.v)}
				{@const pressed = view.votes.mine === b.v}
				{#if data.may.vote}
					<button
						class="vote-button"
						type="submit"
						name="value"
						value={pressed ? 0 : b.v}
						aria-pressed={pressed}
						aria-label="{spoken(pressed ? m.ed_voteTakeBack : b.label)}: {b.n}"
					>
						<Text of={b.label} centre />
						<span class="upright-number"><Figure of={sayNumber(b.n)} /></span>
					</button>
				{:else}
					<span
						class="vote-count"
						aria-label="{spoken(b.v === 1 ? m.ed_votesFor : m.ed_votesAgainst)}: {b.n}"
					>
						<Text of={b.v === 1 ? m.ed_votesFor : m.ed_votesAgainst} centre />
						<span class="upright-number"><Figure of={sayNumber(b.n)} /></span>
					</span>
				{/if}
			{/each}
		</form>
		{#if !data.may.vote}
			{#if data.mine}
				<p class="hint"><Text of={m.ed_ownNoVote} /></p>
			{:else if !data.may.comment}
				<p class="hint">
					<a href={data.signInHref}><Text of={m.ed_signInToJoin} /></a>
				</p>
			{/if}
		{/if}
	</section>

	<section class="part comments" aria-labelledby="comments-title">
		<h2 id="comments-title"><Text of={m.ed_comments} /></h2>
		{@render formError('hide')}
		{#if view.comments.length === 0}
			<p class="none"><Text of={m.ed_commentsEmpty} /></p>
		{:else}
			<ol class="thread">
				{#each view.comments as c (c.id)}
					<li class={['comment', c.hidden && 'hidden']}>
						<p class="meta">
							<Person id={c.actor} people={data.people} />
							<time datetime={c.createdAt}><Figure of={sayDate(c.createdAt)} /></time>
						</p>
						{#if c.hidden}
							<p class="none"><Text of={m.ed_hidden} /></p>
							{#if c.hiddenReason}<p class="reason">{c.hiddenReason}</p>{/if}
						{/if}
						{#if c.body !== null}<p class="said">{c.body}</p>{/if}
						{#if data.may.hide}
							<form method="POST" action="?/hide" use:enhance class="hide">
								<input type="hidden" name="comment" value={c.id} />
								<input type="hidden" name="hidden" value={c.hidden ? '0' : '1'} />
								<label class="reason-field">
									<span class="vh"><Text of={m.ed_reason} /></span>
									<input
										name="reason"
										class="reason-input"
										required={!c.hidden}
										maxlength={1000}
										placeholder={spoken(m.ed_reason)}
										aria-label={spoken(m.ed_reason)}
									/>
								</label>
								<Button
									label={c.hidden ? m.ed_show : m.ed_hide}
									type="submit"
									size="sm"
									variant="quiet"
								/>
							</form>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
		{#if data.may.comment}
			<form method="POST" action="?/comment" use:enhance class="form">
				{@render formError('comment')}
				<TextArea
					label={m.ed_commentAdd}
					name="body"
					required
					rows={3}
					maxlength={2000}
					error={err('comment', 'comment')}
				/>
				<Button label={m.ed_commentSend} type="submit" icon="suggest" />
			</form>
		{/if}
	</section>

	<section class="part events" aria-labelledby="events-title">
		<h2 id="events-title"><Text of={m.ed_events} /></h2>
		<ol class="log">
			{#each view.events as e (e.id)}
				<li>
					<a href={localize(`/log/${e.id}`)}>
						<span class="upright-number">#{e.id}</span>
						<Text of={eventLabel(e.type)} />
					</a>
					<Person id={e.actor} people={data.people} />
					<time datetime={e.at}><Figure of={sayDate(e.at)} /></time>
				</li>
			{/each}
		</ol>
	</section>
</article>

<style>
	.page {
		display: flex;
		gap: 1.75rem;
	}

	h1,
	h2,
	h3,
	p {
		margin: 0;
	}

	h1 {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		font-weight: 400;
	}

	h2 {
		font-size: 1.125rem;
		font-weight: 600;
	}

	h3 {
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.number {
		color: var(--color-dim);
		font-size: 0.75em;
	}

	.head,
	.part,
	.tags,
	.by,
	.facts,
	.form,
	.thread,
	.log,
	.vote {
		display: flex;
		gap: 0.75rem;
	}

	.tags,
	.by {
		flex-wrap: wrap;
		align-items: center;
	}

	.entry {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: inherit;
		text-decoration: none;
	}

	.label,
	.hint,
	.none,
	time,
	.meaning,
	dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.said {
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	.facts {
		margin: 0;
	}

	.facts div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}

	dd {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
	}

	.thread,
	.log {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.comment {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		padding: 0.75rem 1rem;
		border-radius: var(--radius-md);
		background: var(--color-wash);
	}

	.comment.hidden .said {
		opacity: 0.6;
	}

	.meta,
	.hide {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.reason {
		font-size: 0.875rem;
		font-style: italic;
	}

	.reason-input {
		min-height: 2.25rem;
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-sm);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
	}

	.log li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.log a {
		display: inline-flex;
		gap: 0.375rem;
		color: inherit;
	}

	.vote-button,
	.vote-count {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-md);
		background: transparent;
		color: var(--color-ink);
		font: inherit;
	}

	.vote-button {
		cursor: pointer;
	}

	.vote-button:hover {
		border-color: var(--color-acc);
	}

	.vote-button[aria-pressed='true'] {
		border-color: var(--color-acc-fill);
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	/* Across: down the page. */
	.h {
		flex-direction: column;
		max-width: 52rem;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h .head,
	.h .part,
	.h .form,
	.h .thread,
	.h .log {
		flex-direction: column;
	}

	.h h1 {
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
	}

	.h .facts {
		flex-direction: column;
	}

	/* In columns: each part after the other, left to right. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2.25rem;
		height: 100%;
	}

	.v .head,
	.v .part,
	.v .form,
	.v .thread,
	.v .log,
	.v .facts,
	.v .vote,
	.v .tags,
	.v .by {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v h1 {
		flex-direction: column;
		align-items: center;
		font-size: clamp(1.75rem, min(3.5vw, 5vh), 2.5rem);
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: calc(100dvh - 5rem);
	}

	.v .said,
	.v .reason,
	.v .meaning,
	.v time {
		writing-mode: vertical-lr;
		max-height: calc(100dvh - 5rem);
	}

	.v .said {
		max-width: 20rem;
		overflow-x: auto;
	}

	.v .comment,
	.v .log li,
	.v .facts div,
	.v dd {
		flex-direction: row;
		align-items: flex-start;
	}

	.v .vote-button,
	.v .vote-count {
		flex-direction: column;
		padding: 1rem 0.5rem;
	}

	.v :global(.action) {
		height: 100%;
	}
</style>
