<script lang="ts">
	// One person, for editors: who they are; what waits for a second editor, how near the next role
	// they stand and what they have done, and beside it what this editor may do about them; then
	// their role and block history. An action (`?do=`) opens its confirmation on a panel right under
	// who they are, which says what will happen and asks why, and works without JavaScript.
	import Confirm from '#lib/admin/Confirm.svelte';
	import OwnName from '#lib/account/OwnName.svelte';
	import {
		actionsOn,
		answersTo,
		answersToName,
		type Confirmation
	} from '#lib/admin/confirmations.ts';
	import Facts from '#lib/admin/Facts.svelte';
	import FreeText from '#lib/admin/FreeText.svelte';
	import { THRESHOLD, THRESHOLDS_FOR } from '#lib/admin/labels.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import Refusal from '#lib/admin/Refusal.svelte';
	import RequestItem from '#lib/admin/RequestItem.svelte';
	import RoleChangeItem from '#lib/admin/RoleChangeItem.svelte';
	import Rows from '#lib/admin/Rows.svelte';
	import type { Outcome, Step } from '#lib/admin/steps.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered, spokenName } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { formatNumber, roleLabel, sayFigures } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const d = $derived(data.detail);
	const p = $derived(d.person);
	const can = $derived(data.can);
	const fresh = $derived(data.viewer.passkeyFresh && data.viewer.ready);
	const here = $derived(localize(`/admin/people/${p.id}`));
	const open = (step: Step) => `${here}?do=${step}`;
	const actions = $derived(actionsOn(can, p));
	const answers = $derived(answersTo(can));
	const nameAnswers = $derived(
		can.decideName && d.nameRequest ? answersToName(d.nameRequest.id) : []
	);
	const asked = $derived(
		[...answers, ...nameAnswers, ...actions].find((it) => it.step === data.step)
	);

	const DONE: Record<Outcome, Message> = {
		promoted: m.admin_donePromoted,
		requested: m.admin_doneRequested,
		demoted: m.admin_doneDemoted,
		blocked: m.admin_doneBlocked,
		unblocked: m.admin_doneUnblocked,
		'role-set': m.admin_doneRoleSet,
		agreed: m.admin_doneAgreed,
		cancelled: m.admin_doneCancelled,
		'passkeys-cleared': m.admin_donePasskeysCleared,
		verified: m.admin_doneVerified,
		unverified: m.admin_doneUnverified,
		'name-changed': m.admin_doneNameChanged
	};

	const next = $derived(d.eligibility.next);
	const unmet = $derived(d.eligibility.next === null ? [] : d.eligibility.unmet);
	const work = $derived([
		{ label: m.admin_statSuggested, count: d.stats.suggested },
		...[
			{ label: m.admin_statAccepted, count: d.stats.accepted },
			{ label: m.admin_statRejected, count: d.stats.rejected },
			{ label: m.admin_statWithdrawn, count: d.stats.withdrawn },
			{ label: m.admin_statOpen, count: d.stats.open },
			{ label: m.admin_statDecisions, count: d.stats.decisions },
			{ label: m.admin_statVotes, count: d.stats.votes },
			{ label: m.admin_statComments, count: d.stats.comments }
		].filter((fact) => fact.count > 0)
	]);

	const title = $derived(p.name ? spokenName(p.name, p.id) : numbered(p.id));
</script>

<Seo title={m.seo_adminPersonTitle({ name: title })} path={`/admin/people/${p.id}`} index={false} />

{#snippet confirm(it: Confirmation)}
	{@const failed = form && form.form === it.step ? form : null}
	<Confirm
		id={it.step}
		action="?do={it.step}&/{it.step}"
		points={it.points}
		submit={it.submit}
		tone={it.danger ? 'danger' : 'primary'}
		cancel={here}
		hidden={it.of}
		reason={it.reason !== undefined}
		reasonHint={it.reason?.hint}
		disabled={!fresh || it.barred}
		values={failed?.values}
		failure={failed}
	>
		{#snippet fields()}
			{#if it.step === 'verify'}<OwnName values={data.values} />{/if}
			{#if it.roles}
				<Select
					label={it.roles.label}
					name="to"
					options={it.roles.options.map((role) => ({ value: role, label: roleLabel(role) }))}
					value={it.roles.options.find((role) => role === failed?.values.to) ?? it.roles.options[0]}
				/>
			{/if}
		{/snippet}
	</Confirm>
{/snippet}

{#snippet by(label: Message, id: number)}
	<span class="by">
		<Text of={label} />
		<PersonName {id} name={d.names[id]} />
	</span>
{/snippet}

<div class={['about', vertical ? 'v' : 'h']}>
	<header>
		<h2><PersonName id={p.id} name={p.name} link={false} number /></h2>
		<div class="facts">
			<span class="role"><Text of={roleLabel(p.role)} /></span>
			{#if p.deleted}<span><Text of={m.admin_deleted} /></span>{/if}
			{#if p.verified}<span><Text of={m.admin_nameChecked} /></span>{/if}
			{#if p.display === 'numbered'}<span><Text of={m.admin_shownByNumber} /></span>{/if}
			<span class="fact"><Text of={m.admin_joined} /><When at={p.createdAt} /></span>
			<span class="fact">
				<Text of={m.admin_statPasskeys} /><span class="figure">{formatNumber(d.passkeys)}</span>
			</span>
		</div>
		<p class="links">
			<a href={localize(`/u/${p.id}`)}><Text of={m.admin_publicProfile} /></a>
			{#if can.rollback}
				<a href={localize(`/admin/rollback?of=${p.id}`)}><Text of={m.admin_rollbackThem} /></a>
			{/if}
		</p>
	</header>

	{#if data.done}<Notice tone="success" text={DONE[data.done]} live />{/if}

	{#if asked}
		<Panel title={asked.title} level={3} id="{asked.step}-title">{@render confirm(asked)}</Panel>
	{:else if form}
		<!-- It can no longer be done: somebody else did it, or it was taken back. -->
		<Refusal code={form.code} problems={form.problems} />
	{/if}

	<Panels small>
		{#if d.request}
			<Panel title={m.admin_waitingTitle} level={3} class="wide">
				<RequestItem request={d.request} names={d.names} subject={false}>
					{#if answers.length > 0}
						<div class="answers">
							{#each answers as it (it.step)}
								<Button
									label={it.submit}
									href={open(it.step)}
									variant={it.step === 'agree' && !asked ? 'primary' : undefined}
								/>
							{/each}
						</div>
					{/if}
				</RequestItem>
			</Panel>
		{/if}

		{#if d.nameRequest}
			{@const proof = `${here}/proof?of=${d.nameRequest.id}`}
			<Panel title={m.admin_requestName} level={3} class="wide with-proof">
				{#snippet aside()}
					<span class="dim"><When at={d.nameRequest!.createdAt} /></span>
				{/snippet}
				<div class="new-name">
					<OwnName values={d.nameRequest.values} />
					{#if nameAnswers.length > 0}
						{#if !fresh}
							<p class="dim"><Text of={m.admin_proofPasskey} /></p>
						{:else if d.nameRequest.type === 'application/pdf'}
							<Button label={m.admin_proofOpen} href={proof} target="_blank" icon="book" />
						{:else}
							<a class="proof" href={proof} target="_blank">
								<img src={proof} alt={spoken(m.admin_proofOpen)} />
							</a>
						{/if}
						<div class="answers">
							{#each nameAnswers as it (it.step)}
								<Button
									label={it.submit}
									href={open(it.step)}
									variant={it.step === 'acceptName' && !asked ? 'primary' : undefined}
								/>
							{/each}
						</div>
					{/if}
				</div>
			</Panel>
		{/if}

		{#if p.blockedAt}
			<Panel title={m.admin_blockedTitle} level={3} class="wide">
				{#snippet aside()}<span class="dim"><When at={p.blockedAt!} /></span>{/snippet}
				<div class="blocked">
					{#if p.blockedReason}<p><FreeText text={p.blockedReason} /></p>{/if}
					<p class="dim"><Text of={m.admin_reasonPrivate} /></p>
				</div>
			</Panel>
		{/if}

		{#if next}
			<Panel
				title={next === 'editor' ? m.admin_towardEditor : m.admin_towardReviewer}
				level={3}
				class="brief"
			>
				<ul class="thresholds">
					{#each THRESHOLDS_FOR[next] as t (t)}
						{@const met = !unmet.includes(t)}
						{@const stands = data.progress?.[t]}
						{@const unit = t === 'share' ? '%' : ''}
						<li class={[met && 'met']}>
							<span class="mark">
								{#if met}<Icon name="done" size={18} />{/if}
							</span>
							<Text of={THRESHOLD[t]} />
							{#if stands && t !== 'verified'}
								<Figure
									of={sayFigures(
										() =>
											`${formatNumber(stands.value)}${unit} / ${formatNumber(stands.target)}${unit}`
									)}
								/>
							{/if}
							<span class="vh"><Text of={met ? m.admin_met : m.admin_unmet} /></span>
						</li>
					{/each}
				</ul>
				{#if d.eligibility.next !== null && d.eligibility.eligible}
					<p class="ready"><Text of={m.admin_eligible} /></p>
				{/if}
			</Panel>
		{/if}

		<Panel title={m.admin_statsTitle} level={3} class="brief"><Facts facts={work} /></Panel>

		{#snippet beside()}
			<Panel title={m.admin_actionsTitle} level={3}>
				{#if actions.length > 0}
					<ul class="actions">
						{#each actions as it (it.step)}
							<li>
								<a href={open(it.step)} aria-current={it === asked ? 'step' : undefined}>
									<Text of={it.title} />
								</a>
								<p><Text of={it.does} /></p>
							</li>
						{/each}
					</ul>
				{:else if answers.length > 0}
					<EmptyState quiet title={m.admin_waitingTitle} />
				{:else}
					<EmptyState
						quiet
						title={p.id === data.viewer.id
							? m.admin_noActionsSelf
							: p.role === 'owner'
								? m.admin_noActionsOwner
								: m.admin_noActions}
					/>
				{/if}
			</Panel>
		{/snippet}
	</Panels>

	<Panels small>
		<Panel title={m.admin_roleHistory} level={3} class="past">
			{#if d.roles.length === 0}
				<EmptyState quiet title={m.admin_roleHistoryEmpty} />
			{:else}
				<Rows>
					{#each d.roles as change (change.event)}
						<li><RoleChangeItem {change} names={d.names} subject={false} /></li>
					{/each}
				</Rows>
			{/if}
		</Panel>

		{#if d.blocks.length > 0 || d.resets.length > 0}
			<Panel title={m.admin_privateHistory} level={3} class="past">
				<p class="hint dim"><Text of={m.admin_privateHistoryHint} /></p>
				<Rows>
					{#each d.blocks as b (`b${b.id}`)}
						<li class="event">
							<span><Text of={b.action === 'block' ? m.admin_blocked : m.admin_unblocked} /></span>
							<span class="dim"><When at={b.at} /></span>
							{@render by(m.admin_by, b.actor)}
							{#if b.first_by !== null}{@render by(m.admin_askedBy, b.first_by)}{/if}
							{#if b.reason}<p><FreeText text={b.reason} /></p>{/if}
						</li>
					{/each}
					{#each d.resets as r (`r${r.id}`)}
						<li class="event">
							<span><Text of={m.admin_passkeysCleared} /></span>
							<span class="dim"><When at={r.at} /></span>
							{@render by(m.admin_by, r.actor)}
							<p><FreeText text={r.reason} /></p>
						</li>
					{/each}
				</Rows>
			</Panel>
		{/if}
	</Panels>
</div>

<style>
	.about,
	header {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
	}

	header {
		gap: 0.5rem;
		padding-bottom: 0.75rem;
	}

	h2,
	p {
		margin: 0;
	}

	/* A name of seventeen letters stays whole on a phone. */
	h2 {
		font-size: clamp(1.25rem, 6.4vw, 2rem);
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	h2 :global(.beside) {
		font-size: 0.625em;
		letter-spacing: 0;
	}

	.dim,
	.facts,
	.by {
		color: var(--color-dim);
	}

	.facts,
	.fact,
	.by,
	.event {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1.25rem;
	}

	.fact,
	.by {
		gap: 0.375rem;
	}

	.by {
		font-size: 0.9375rem;
	}

	.role {
		color: var(--color-ink);
	}

	.links,
	.answers {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.75rem;
	}

	.links a {
		color: var(--color-dim);
		font-weight: 550;
		text-decoration: none;
	}

	.links {
		padding-top: 0.5rem;
	}

	.answers {
		gap: 0.5rem;
		padding-top: 0.5rem;
	}

	.actions a,
	.links a:hover {
		color: var(--color-acc);
	}

	.new-name {
		display: grid;
		justify-items: start;
		gap: 1.25rem;
	}

	/* As large before it has come as after, so nothing moves. */
	.proof img {
		display: block;
		width: 100%;
		height: 24rem;
		object-fit: contain;
		object-position: left top;
	}

	.blocked,
	.actions,
	.thresholds {
		display: grid;
		gap: 0.5rem;
		max-width: 40rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.actions {
		gap: 1.25rem;
	}

	.actions a {
		font-weight: 550;
		text-decoration: none;
	}

	.actions a:is(:hover, [aria-current]) {
		color: var(--color-ink);
	}

	.actions p {
		color: var(--color-dim);
		line-height: 1.5;
	}

	.thresholds li {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.625rem;
	}

	.mark {
		display: flex;
		align-items: center;
		width: 1.125rem;
		color: var(--color-ok);
	}

	.ready {
		margin-top: 0.75rem;
		color: var(--color-ok);
	}

	.hint {
		margin-bottom: 1rem;
	}

	.event p {
		max-width: 40rem;
		line-height: 1.5;
	}

	.h :global(.wide) {
		--basis: 100%;
	}

	/* In columns: the name, what is known of them and where to go, side by side. */
	.v header {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 2rem;
	}

	.v h2 {
		font-size: 2.25rem;
	}

	.v .facts,
	.v .event {
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
		font-size: 1.1875rem;
	}

	.v :is(.fact, .by) {
		flex-direction: column;
		align-items: center;
	}

	.v .links {
		gap: 1rem 1.25rem;
		padding: 0;
		font-size: 1.25rem;
	}

	.v .answers {
		padding: 0;
	}

	.v :global(:is(.wide, .past)) {
		--basis: 24rem;
		--share: 2;
	}

	.v :global(.with-proof) {
		--basis: 34rem;
	}

	.v :global(.brief) {
		--basis: 13rem;
	}

	.v :global(.panels) {
		--beside: 18rem;
		--beside-share: 2;
	}

	/* The document stands beside the name; what is pressed comes last, down at the right. */
	.v .new-name {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem 1.5rem;
	}

	.v .proof {
		width: 17rem;
	}

	.v .new-name .answers {
		align-self: flex-end;
		margin-left: auto;
	}

	.v .blocked,
	.v .thresholds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
		font-size: 1.1875rem;
	}

	.v .actions {
		--down: 16rem;
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 2.25rem;
		max-width: none;
		font-size: 1.1875rem;
	}

	.v .actions li {
		display: flex;
		gap: 0.625rem;
	}

	.v .actions a {
		font-size: 1.25rem;
	}

	.v .thresholds li {
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.v .mark {
		width: auto;
		height: 1.125rem;
	}

	.v .event p {
		font-size: 1rem;
	}

	.v .hint {
		--down: 14rem;
		font-size: 1.1875rem;
	}

	.v :is(.facts, .links, .blocked, .thresholds, .event, .hint) :global(.mongol) {
		--leading: 1.3;
	}

	.v .actions p :global(.mongol) {
		--leading: 1.4;
	}
</style>
