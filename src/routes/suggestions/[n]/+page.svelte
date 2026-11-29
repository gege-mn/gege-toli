<script lang="ts">
	// One suggestion: the word it is about, what state it is in and what happens next, the
	// change, its evidence, the decision, then what the viewer may do (one decision form with
	// a button for each way it can go), the votes, the comments and its trail in the log.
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
		STATE_LABEL,
		STATE_NEXT,
		STATE_TONE
	} from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Byline from '#lib/ui/Byline.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber, sayNumbered, statusLabel, termLabel } from '#lib/ui/format.ts';
	import { langOf } from '#lib/ui/html.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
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
	const who = (id: number) => data.people[id] ?? { id, name: null };
	const headword = $derived(word.cyrillic[0] ?? '');
	const others = $derived(word.cyrillic.slice(1));
	const title = $derived(`${seoText(KIND_LABEL[s.kind])}: ${headword} ${numbered(s.id)}`);
	const failed = $derived(form as { action?: string; errors?: FieldErrors } | null);
	const errorsOf = (...actions: string[]): FieldErrors =>
		failed?.action && actions.includes(failed.action) ? (failed.errors ?? {}) : {};
	const err = (errors: FieldErrors, field: FieldName) => errorText(errors[field]);
	const done = $derived(data.done ? DONE[data.done] : undefined);
	const decided = $derived(s.decidedBy !== null || s.state === 'withdrawn');
	const reason = $derived(s.reasonCode ? reasonWords(s.reasonCode) : null);
	const reasons = $derived([
		{ value: '', label: '—' },
		...REASONS.filter((r) => data.editor || r.reviewer).map((r) => ({
			value: r.code,
			label: termLabel(r)
		}))
	]);
	const editorBlocked = $derived(data.editor && !data.passkeyFresh);

	// One decision form: the way forward the viewer may take (accept, agree or pass to an
	// editor) is its own action, and turning it down is the other button's.
	const acceptOk = $derived(data.may.accept && !editorBlocked);
	const agreeOk = $derived(data.may.agree && !editorBlocked);
	const rejectOk = $derived(data.may.reject && !(editorBlocked && data.editor));
	// An editor whose passkey check has run out is asked to check it again, not
	// offered a reviewer's step in place of their own.
	const forward = $derived(
		acceptOk ? 'accept' : agreeOk ? 'agree' : data.may.propose && !data.editor ? 'propose' : null
	);
	const FORWARD = {
		accept: { label: m.ed_accept, icon: 'done' },
		agree: { label: m.ed_agree, icon: 'done' },
		propose: { label: m.ed_markProposed, icon: 'review' }
	} as const;
	const decideErrors = $derived(errorsOf('accept', 'agree', 'propose', 'reject'));
	const stale = $derived(view.stale && (acceptOk || agreeOk));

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
	bgTitle={m.navSuggestions}
	bgDescription={m.ed_listLead}
	path={`/suggestions/${s.id}`}
	index={s.state !== 'rejected' && s.state !== 'withdrawn'}
/>

{#snippet formError(errors: FieldErrors)}
	{#if errors.form}<Notice tone="error" text={errorText(errors.form)} />{/if}
{/snippet}

<article class={['page', vertical ? 'v' : 'h']}>
	<header class="head">
		{#if vertical}
			<h1 class="word-v">
				<Bichig text={word.bichig} twin={headword} size="clamp(2.25rem, min(5vw, 7vh), 3.5rem)" />
			</h1>
			<p class="caption" lang="mn-Cyrl" aria-hidden="true">{word.cyrillic.join(', ')}</p>
		{:else}
			<div class="tile dotted" aria-hidden="true">
				<Bichig text={word.bichig} size="clamp(1.75rem, 4vw, 2.75rem)" />
			</div>
		{/if}
		<div class="facts-head">
			<p class="kicker">
				<Text of={KIND_LABEL[s.kind]} />
				<span class="figure number"><Figure of={sayNumbered(s.id)} /></span>
			</p>
			{#if !vertical}
				<h1>
					<span lang="mn-Cyrl">{headword}</span>
					{#if others.length > 0}<span class="others" lang="mn-Cyrl">{others.join(', ')}</span>{/if}
				</h1>
			{/if}
			<p class="state">
				<Badge label={STATE_LABEL[s.state]} tone={STATE_TONE[s.state]} />
				<span class="next"><Text of={STATE_NEXT[s.state]} /></span>
			</p>
			<p class="by">
				<span class="label"><Text of={m.ed_author} /></span>
				<Byline person={who(s.actor)} at={s.createdAt} />
			</p>
			{#if s.wordId !== null}
				<a class="see" href={localize(`/w/${s.wordId}`)}>
					<Text of={m.ed_seeWord} />
					<Icon name={vertical ? 'chevron-down' : 'arrow-right'} size={16} />
				</a>
			{/if}
		</div>
	</header>

	{#if done}<Notice tone="success" text={done} live />{/if}

	<section class="part change" aria-labelledby="change-title">
		<h2 id="change-title"><Text of={m.ed_change} /></h2>
		{#if view.stale}
			<Notice tone="warning" title={m.ed_staleTitle} text={m.ed_staleText} />
		{/if}
		{#if view.split}
			<DiffView diff={view.split.keep} title={m.ed_splitKeep} />
			<DiffView diff={view.split.into} title={m.ed_splitInto} fresh />
		{:else}
			<DiffView
				diff={view.diff}
				title={view.stale ? m.ed_againstThen : undefined}
				fresh={s.kind === 'new'}
			/>
			{#if view.current}<DiffView diff={view.current} title={m.ed_againstNow} />{/if}
		{/if}
	</section>

	<section class="part evidence" aria-labelledby="evidence-title">
		<h2 id="evidence-title"><Text of={m.ed_evidence} /></h2>
		{#if s.evidence}<p class="said" lang={langOf(s.evidence)}>{s.evidence}</p>{:else}<p
				class="none"
			>
				<Text of={m.ed_noEvidence} />
			</p>{/if}
		{#if s.comment}
			<h3><Text of={m.ed_fieldComment} /></h3>
			<p class="said" lang={langOf(s.comment)}>{s.comment}</p>
		{/if}
	</section>

	{#if decided || s.state === 'pending'}
		<section class="part" aria-labelledby="decision-title">
			<h2 id="decision-title"><Text of={m.ed_decision} /></h2>
			<dl class="facts">
				{#if s.decidedBy !== null}
					<div>
						<dt><Text of={m.ed_decidedBy} /></dt>
						<dd>
							{#if s.decidedAt}
								<Byline person={who(s.decidedBy)} at={s.decidedAt} />
							{:else}
								<Person id={s.decidedBy} people={data.people} />
							{/if}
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
							{#if !vertical}<span class="meaning">{reasonMeaning(s.reasonCode)}</span>{/if}
						</dd>
					</div>
				{/if}
				{#if s.decision}
					<div>
						<dt><Text of={m.ed_words} /></dt>
						<dd class="said" lang={langOf(s.decision)}>{s.decision}</dd>
					</div>
				{/if}
			</dl>
		</section>
	{/if}

	{#if forward || rejectOk || data.firstEditor || (editorBlocked && (data.may.accept || data.may.agree))}
		<section class="part decide" aria-labelledby="decide-title">
			<h2 id="decide-title"><Text of={m.ed_decideTitle} /></h2>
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

			{#if forward || rejectOk}
				<form
					method="POST"
					action={forward ? `?/${forward}` : '?/reject'}
					use:enhance={() =>
						async ({ update }) =>
							update({ reset: false })}
					class="form panel"
				>
					{@render formError(decideErrors)}
					{#if forward === 'propose'}
						<p class="hint"><Text of={m.ed_markProposedHint} /></p>
					{/if}
					{#if acceptOk}
						<RadioGroup
							label={m.ed_acceptAs}
							name="status"
							value="ruled"
							options={[
								{ value: 'ruled', label: statusLabel('ruled') },
								{ value: 'proposed', label: statusLabel('proposed') }
							]}
							error={err(decideErrors, 'status')}
							class="statuses"
						/>
					{/if}
					{#if rejectOk}
						<Select
							label={forward ? m.ed_rejectReason : m.ed_reason}
							name="code"
							value=""
							options={reasons}
							error={err(decideErrors, 'code')}
						/>
					{/if}
					<TextArea
						label={m.ed_words}
						name="words"
						hint={rejectOk ? m.ed_wordsHint : undefined}
						optional
						rows={2}
						maxlength={1000}
						error={err(decideErrors, 'words')}
					/>
					{#if stale && view.entry}
						<input type="hidden" name="version" value={view.entry.version} />
					{/if}
					<Checkbox
						label={stale ? m.ed_confirmStale : m.ed_confirm}
						name="confirm"
						value="1"
						required
						error={err(decideErrors, 'confirm')}
					/>
					<div class="buttons">
						{#if forward}
							<Button
								label={FORWARD[forward].label}
								type="submit"
								variant="primary"
								icon={FORWARD[forward].icon}
							/>
						{/if}
						{#if rejectOk}
							<Button
								label={m.ed_reject}
								type="submit"
								variant="danger"
								icon="close"
								formaction={forward ? '?/reject' : undefined}
							/>
						{/if}
					</div>
				</form>
			{/if}
		</section>
	{/if}

	{#if data.may.withdraw}
		<section class="part withdraw" aria-labelledby="withdraw-title">
			<h2 id="withdraw-title" class="vh"><Text of={m.ed_withdraw} /></h2>
			<form method="POST" action="?/withdraw" use:enhance class="form">
				{@render formError(errorsOf('withdraw'))}
				<p class="hint"><Text of={m.ed_withdrawHint} /></p>
				<Checkbox
					label={m.ed_withdraw}
					name="confirm"
					value="1"
					required
					error={err(errorsOf('withdraw'), 'confirm')}
				/>
				<div class="buttons">
					<Button label={m.ed_withdraw} type="submit" variant="danger" icon="arrow-left" />
				</div>
			</form>
		</section>
	{/if}

	<section class="part votes" aria-labelledby="votes-title">
		<h2 id="votes-title"><Text of={m.ed_votes} /></h2>
		{@render formError(errorsOf('vote'))}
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
						<Icon name={b.icon} size={18} />
						<Text of={b.label} centre />
						<span class="figure count"><Figure of={sayNumber(b.n)} /></span>
					</button>
				{:else}
					<span
						class="vote-count"
						aria-label="{spoken(b.v === 1 ? m.ed_votesFor : m.ed_votesAgainst)}: {b.n}"
					>
						<Icon name={b.icon} size={18} />
						<Text of={b.v === 1 ? m.ed_votesFor : m.ed_votesAgainst} centre />
						<span class="figure count"><Figure of={sayNumber(b.n)} /></span>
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
		<h2 id="comments-title">
			<Text of={m.ed_comments} />
			{#if view.comments.length > 0}<span class="figure count">
					<Figure of={sayNumber(view.comments.length)} />
				</span>{/if}
		</h2>
		{@render formError(errorsOf('hide'))}
		{#if view.comments.length === 0}
			<p class="none"><Text of={m.ed_commentsEmpty} /></p>
		{:else}
			<ol class="thread">
				{#each view.comments as c (c.id)}
					<li class={['comment', c.hidden && 'hidden']}>
						<p class="meta">
							<Byline person={who(c.actor)} at={c.createdAt} />
						</p>
						{#if c.hidden}
							<p class="none"><Text of={m.ed_hidden} /></p>
							{#if c.hiddenReason}<p class="reason" lang={langOf(c.hiddenReason)}>
									{c.hiddenReason}
								</p>{/if}
						{/if}
						{#if c.body !== null}<p class="said" lang={langOf(c.body)}>{c.body}</p>{/if}
						{#if data.may.hide}
							{#if c.hidden}
								<form method="POST" action="?/hide" use:enhance class="hide">
									<input type="hidden" name="comment" value={c.id} />
									<input type="hidden" name="hidden" value="0" />
									<Button label={m.ed_show} type="submit" size="sm" variant="quiet" />
								</form>
							{:else}
								<details class="hiding">
									<summary><Text of={m.ed_hide} /></summary>
									<form method="POST" action="?/hide" use:enhance class="hide">
										<input type="hidden" name="comment" value={c.id} />
										<input type="hidden" name="hidden" value="1" />
										<label class="reason-field">
											<span class="vh"><Text of={m.ed_reason} /></span>
											<input
												name="reason"
												class="reason-input"
												lang="mn-Cyrl"
												required
												maxlength={1000}
												placeholder={spoken(m.ed_reason)}
											/>
										</label>
										<Button label={m.ed_hide} type="submit" size="sm" />
									</form>
								</details>
							{/if}
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
		{#if data.may.comment}
			<form method="POST" action="?/comment" use:enhance class="form">
				{@render formError(errorsOf('comment'))}
				<TextArea
					label={m.ed_commentAdd}
					name="body"
					required
					rows={3}
					maxlength={2000}
					error={err(errorsOf('comment'), 'comment')}
				/>
				<div class="buttons">
					<Button label={m.ed_commentSend} type="submit" icon="suggest" />
				</div>
			</form>
		{/if}
	</section>

	<section class="part events" aria-labelledby="events-title">
		<h2 id="events-title"><Text of={m.ed_events} /></h2>
		<ol class="log">
			{#each view.events as e (e.id)}
				<li>
					<a href={localize(`/log/${e.id}`)}><Text of={eventLabel(e.type)} /></a>
					<Byline person={who(e.actor)} at={e.at} />
				</li>
			{/each}
		</ol>
	</section>
</article>

<style>
	.page {
		display: flex;
		gap: 2rem;
	}

	h1,
	h2,
	h3,
	p {
		margin: 0;
	}

	h1 {
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	h2 {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 1.125rem;
		font-weight: 600;
	}

	h3 {
		font-size: 0.9375rem;
		font-weight: 600;
	}

	h2 .count {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 400;
	}

	.head,
	.facts-head,
	.part,
	.facts,
	.form,
	.thread,
	.log,
	.vote,
	.buttons {
		display: flex;
		gap: 0.75rem;
	}

	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 7.5rem;
		min-height: 9rem;
		padding: 1rem;
		color: var(--color-ink);
	}

	.tile :global(.mongol) {
		--leading: 1.15;
		max-height: none;
	}

	.kicker {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	.number {
		font-size: 0.875rem;
		font-weight: 400;
	}

	.others {
		margin-left: 0.5rem;
		color: var(--color-dim);
		font-size: 0.55em;
		font-weight: 400;
		letter-spacing: 0;
	}

	.state,
	.by {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
	}

	.next {
		color: var(--color-ink);
	}

	.see {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 0.375rem;
		color: var(--color-acc);
		font-weight: 500;
		text-decoration: none;
	}

	.see:hover {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.label,
	.hint,
	.none,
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

	.panel {
		padding: 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
	}

	.buttons {
		flex-wrap: wrap;
		align-items: flex-start;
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

	.hiding summary {
		display: inline-flex;
		align-items: center;
		min-height: 2.25rem;
		color: var(--color-dim);
		font-size: 0.875rem;
		cursor: pointer;
		list-style: none;
	}

	.hiding summary::-webkit-details-marker {
		display: none;
	}

	.hiding summary:hover {
		color: var(--color-acc);
	}

	.reason {
		font-size: 0.875rem;
		font-style: italic;
	}

	.reason-input {
		min-height: 2.25rem;
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
	}

	.log li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
	}

	.log a {
		color: inherit;
		font-weight: 500;
	}

	.vote-button,
	.vote-count {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: 0.875rem;
		background: transparent;
		color: var(--color-ink);
		font: inherit;
	}

	.vote-button {
		cursor: pointer;
		transition:
			border-color 0.18s,
			background-color 0.18s;
	}

	.vote-button:hover {
		border-color: var(--color-acc);
	}

	.vote-button[aria-pressed='true'] {
		border-color: var(--color-acc-fill);
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.vote .count {
		font-weight: 600;
	}

	/* Across: down the page, held to a reading width. */
	.h {
		flex-direction: column;
		max-width: 52rem;
		padding-block: clamp(1rem, 4vh, 2.5rem) 2rem;
	}

	.h .head {
		align-items: flex-start;
		gap: 1.5rem;
	}

	.h .facts-head,
	.h .part,
	.h .form,
	.h .thread,
	.h .log,
	.h .facts {
		flex-direction: column;
	}

	.h .facts-head {
		gap: 0.625rem;
		min-width: 0;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		overflow-wrap: anywhere;
	}

	.h .vote {
		flex-wrap: wrap;
	}

	.h :global(.statuses .choices) {
		flex-direction: row;
		flex-wrap: wrap;
	}

	.h :global(.statuses .choice) {
		flex: 1 1 12rem;
	}

	@media (width < 30rem) {
		.h .head {
			gap: 1rem;
		}

		.h .tile {
			width: 5rem;
			min-height: 7rem;
			padding: 0.75rem;
			border-radius: 1.25rem;
		}
	}

	/* In columns: the parts one after the other, left to right, each its columns. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2.5rem;
		height: 100%;
	}

	.v .head,
	.v .facts-head,
	.v .part,
	.v .form,
	.v .thread,
	.v .log,
	.v .facts,
	.v .vote,
	.v .state,
	.v .by,
	.v .buttons,
	.v .kicker {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .head {
		gap: 1rem;
	}

	.v .word-v {
		font-weight: 400;
	}

	.v .word-v :global(.mongol) {
		--leading: 1.15;
		max-height: var(--room);
	}

	.v .caption {
		max-height: var(--room);
		color: var(--color-dim);
		font-size: 0.9375rem;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .facts-head {
		gap: 0.875rem;
	}

	.v h2 {
		flex-direction: column;
		align-items: center;
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: var(--room);
	}

	.v .said,
	.v .reason {
		max-height: var(--room);
		writing-mode: vertical-lr;
	}

	.v .said {
		max-width: 16rem;
		overflow-x: auto;
	}

	.v .comment,
	.v .log li,
	.v .facts div,
	.v dd,
	.v .meta,
	.v .hide {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	.v .comment {
		max-height: 100%;
	}

	.v .comment .said {
		max-height: calc(var(--room) - 2rem);
	}

	.v .see {
		flex-direction: column;
	}

	.v .vote-button,
	.v .vote-count {
		flex-direction: column;
		padding: 1rem 0.5rem;
	}

	.v .hiding summary {
		min-width: 2.75rem;
		justify-content: center;
	}

	.v .reason-input {
		width: 10rem;
	}

	.v .panel {
		height: 100%;
		max-height: var(--room);
	}
</style>
