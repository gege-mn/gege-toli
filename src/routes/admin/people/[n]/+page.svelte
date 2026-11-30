<script lang="ts">
	// One person, for editors: who they are, what they have done, how near the
	// next role they stand, their role and block history, and what this editor
	// may do about them. Each action opens its confirmation here (`?do=`),
	// which says what will happen and asks why, and works without JavaScript.
	import Confirm from '#lib/admin/Confirm.svelte';
	import Stats from '#lib/ui/Stats.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { formatNumber, roleLabel, sayDate, sayFigures } from '#lib/ui/format.ts';
	import FreeText from '#lib/admin/FreeText.svelte';
	import { REQUEST, THRESHOLD, THRESHOLDS_FOR, type Threshold } from '#lib/admin/labels.ts';
	import { numbered, spokenName } from '#lib/people.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import RequestItem from '#lib/admin/RequestItem.svelte';
	import RoleBadge from '#lib/admin/RoleBadge.svelte';
	import RoleChangeItem from '#lib/admin/RoleChangeItem.svelte';
	import Section from '#lib/admin/Section.svelte';
	import type { Outcome, Step } from '#lib/admin/steps.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label, Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const d = $derived(data.detail);
	const p = $derived(d.person);
	const can = $derived(data.can);
	const fresh = $derived(data.viewer.passkeyFresh && data.viewer.ready);
	const here = $derived(localize(`/admin/people/${p.id}`));
	const open = (step: Step) => `${here}?do=${step}`;
	const post = (step: Step) => `?do=${step}&/${step}`;
	const failed = (step: Step) => (form && form.form === step ? form : null);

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
		unverified: m.admin_doneUnverified
	};

	const next = $derived(d.eligibility.next);
	const unmet = $derived(d.eligibility.next === null ? [] : d.eligibility.unmet);
	const thresholds = $derived<Threshold[]>(next ? THRESHOLDS_FOR[next] : []);

	/** Second-editor points, when the step waits for one. */
	const waits = (mode: 'direct' | 'request' | undefined): Label[] =>
		mode === 'request' ? [m.admin_pointRequest] : [];

	const title = $derived(p.name ? spokenName(p.name, p.id) : numbered(p.id));
</script>

<Seo title={m.seo_adminPersonTitle({ name: title })} path={`/admin/people/${p.id}`} index={false} />

<div class={['page', vertical ? 'v' : 'h']}>
	<header class="intro">
		<h1><PersonName id={p.id} name={p.name} link={false} number /></h1>
		<div class="badges">
			<RoleBadge role={p.role} />
			{#if p.blockedAt}<Badge label={m.admin_blocked} tone="danger" look="outline" />{/if}
			{#if p.deleted}<Badge label={m.admin_deleted} tone="neutral" look="dashed" />{/if}
			{#if p.display === 'numbered'}<Badge label={m.admin_shownByNumber} />{/if}
			{#if p.verified}<Badge label={m.admin_nameChecked} tone="ok" icon="done" />{/if}
			<span class="joined">
				<Text of={m.admin_joined} />
				<span class="figure"><Figure of={sayDate(p.createdAt)} /></span>
			</span>
		</div>
		<div class="links">
			<Button
				label={m.admin_publicProfile}
				href={localize(`/u/${p.id}`)}
				size="sm"
				variant="quiet"
			/>
			{#if can.rollback}
				<Button
					label={m.admin_rollbackThem}
					href={localize(`/admin/rollback?of=${p.id}`)}
					size="sm"
					variant="quiet"
					icon="changes"
				/>
			{/if}
		</div>
	</header>

	{#if data.done}
		<Notice tone="success" text={DONE[data.done]} live />
	{/if}

	{#if data.step === 'promote' && can.promote}
		{@const pr = can.promote}
		<Confirm
			id="promote"
			action={post('promote')}
			title={pr.to === 'editor' ? m.admin_promoteEditorTitle : m.admin_promoteReviewerTitle}
			points={[
				pr.to === 'editor' ? m.admin_pointEditor : m.admin_pointReviewer,
				...waits(pr.mode),
				m.admin_pointPublic,
				...(pr.eligible ? [] : [m.admin_pointNotEligible])
			]}
			submit={pr.mode === 'request' ? m.admin_askSecond : m.admin_promote}
			cancel={here}
			disabled={!fresh || !pr.eligible}
			values={failed('promote')?.values}
			failure={failed('promote')}
		/>
	{:else if data.step === 'demote' && can.demote}
		{@const dm = can.demote}
		<Confirm
			id="demote"
			action={post('demote')}
			title={m.admin_demoteTitle}
			points={[m.admin_pointDemote, ...waits(dm.mode), m.admin_pointPublic]}
			submit={dm.mode === 'request' ? m.admin_askSecond : m.admin_demote}
			tone="danger"
			cancel={here}
			disabled={!fresh}
			values={failed('demote')?.values}
			failure={failed('demote')}
		>
			{#snippet fields()}
				<Select
					label={m.admin_demoteTo}
					name="to"
					options={dm.to.map((r) => ({ value: r, label: roleLabel(r) }))}
					value={dm.to[dm.to.length - 1]}
				/>
			{/snippet}
		</Confirm>
	{:else if data.step === 'block' && can.block}
		<Confirm
			id="block"
			action={post('block')}
			title={m.admin_blockTitle}
			points={[m.admin_pointBlock, ...waits(can.block.mode), m.admin_pointPrivate]}
			submit={can.block.mode === 'request' ? m.admin_askSecond : m.admin_block}
			tone="danger"
			cancel={here}
			reasonHint={m.admin_blockReasonHint}
			disabled={!fresh}
			values={failed('block')?.values}
			failure={failed('block')}
		/>
	{:else if data.step === 'unblock' && can.unblock}
		<Confirm
			id="unblock"
			action={post('unblock')}
			title={m.admin_unblockTitle}
			points={[m.admin_pointUnblock, ...waits(can.unblock.mode), m.admin_pointPrivate]}
			submit={can.unblock.mode === 'request' ? m.admin_askSecond : m.admin_unblock}
			cancel={here}
			disabled={!fresh}
			values={failed('unblock')?.values}
			failure={failed('unblock')}
		/>
	{:else if data.step === 'setRole' && can.setRole}
		{@const roles = can.setRole}
		<Confirm
			id="setRole"
			action={post('setRole')}
			title={m.admin_setRoleTitle}
			points={[m.admin_pointSetRole, m.admin_pointPublic]}
			submit={m.admin_setRole}
			cancel={here}
			disabled={!fresh}
			values={failed('setRole')?.values}
			failure={failed('setRole')}
		>
			{#snippet fields()}
				<Select
					label={m.admin_setRoleTo}
					name="to"
					options={roles.map((r) => ({ value: r, label: roleLabel(r) }))}
					value={roles[0]}
				/>
			{/snippet}
		</Confirm>
	{:else if data.step === 'agree' && can.agree}
		<Confirm
			id="agree"
			action={post('agree')}
			title={m.admin_agreeTitle}
			points={[REQUEST[can.agree.action], m.admin_pointAgree]}
			submit={m.admin_agree}
			cancel={here}
			hidden={{ request: can.agree.id }}
			reason={false}
			disabled={!fresh}
			failure={failed('agree')}
		/>
	{:else if data.step === 'cancel' && can.cancel}
		<Confirm
			id="cancel"
			action={post('cancel')}
			title={can.cancel.own ? m.admin_withdrawTitle : m.admin_declineTitle}
			points={[REQUEST[can.cancel.request.action], m.admin_pointCancel]}
			submit={can.cancel.own ? m.admin_withdraw : m.admin_decline}
			tone="danger"
			cancel={here}
			hidden={{ request: can.cancel.request.id }}
			reason={false}
			disabled={!fresh}
			failure={failed('cancel')}
		/>
	{:else if data.step === 'clearPasskeys' && can.clearPasskeys}
		<Confirm
			id="clearPasskeys"
			action={post('clearPasskeys')}
			title={m.admin_clearTitle}
			points={[
				m.admin_pointClear,
				m.admin_pointClearAfter,
				m.admin_pointClearWho,
				m.admin_pointPrivate
			]}
			submit={m.admin_clear}
			tone="danger"
			cancel={here}
			reasonHint={m.admin_clearReasonHint}
			disabled={!fresh}
			values={failed('clearPasskeys')?.values}
			failure={failed('clearPasskeys')}
		/>
	{:else if data.step === 'verify' && can.verify}
		<Confirm
			id="verify"
			action={post('verify')}
			title={m.admin_verifyTitle}
			points={[m.admin_pointVerify, m.admin_pointVerifyWhy]}
			submit={m.admin_verify}
			cancel={here}
			reason={false}
			disabled={!fresh}
			failure={failed('verify')}
		/>
	{:else if data.step === 'unverify' && can.unverify}
		<Confirm
			id="unverify"
			action={post('unverify')}
			title={m.admin_unverifyTitle}
			points={[m.admin_pointUnverify]}
			submit={m.admin_unverify}
			tone="danger"
			cancel={here}
			reason={false}
			disabled={!fresh}
			failure={failed('unverify')}
		/>
	{/if}

	<Section id="actions" title={m.admin_actionsTitle}>
		{#if d.request}
			<div class="request">
				<RequestItem request={d.request} names={d.names} subject={false} />
				{#if can.agree || can.cancel}
					<div class="answer">
						{#if can.agree}<Button
								label={m.admin_agree}
								href={open('agree')}
								variant="primary"
								size="sm"
							/>{/if}
						{#if can.cancel}
							<Button
								label={can.cancel.own ? m.admin_withdraw : m.admin_decline}
								href={open('cancel')}
								size="sm"
							/>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if can.promote || can.demote || can.block || can.unblock || can.setRole || can.clearPasskeys || can.verify || can.unverify}
			<div class="actions">
				{#if can.promote}
					<Button
						label={can.promote.to === 'editor'
							? m.admin_promoteEditorTitle
							: m.admin_promoteReviewerTitle}
						href={open('promote')}
						icon="plus"
						variant={can.promote.eligible ? 'primary' : 'secondary'}
					/>
				{/if}
				{#if can.demote}<Button label={m.admin_demote} href={open('demote')} />{/if}
				{#if can.setRole}<Button label={m.admin_setRole} href={open('setRole')} />{/if}
				{#if can.verify}<Button label={m.admin_verify} href={open('verify')} icon="done" />{/if}
				{#if can.unverify}<Button
						label={m.admin_unverify}
						href={open('unverify')}
						variant="quiet"
					/>{/if}
				{#if can.unblock}<Button label={m.admin_unblock} href={open('unblock')} />{/if}
				{#if can.block || can.clearPasskeys}
					<span class="danger">
						{#if can.block}<Button
								label={m.admin_block}
								href={open('block')}
								variant="danger"
							/>{/if}
						{#if can.clearPasskeys}
							<Button
								label={m.admin_clear}
								href={open('clearPasskeys')}
								variant="danger"
								icon="key"
							/>
						{/if}
					</span>
				{/if}
			</div>
		{:else if !can.agree && !can.cancel}
			<EmptyState
				quiet
				title={m.admin_noActions}
				text={p.id === data.viewer.id
					? m.admin_noActionsSelf
					: p.role === 'owner'
						? m.admin_noActionsOwner
						: undefined}
				icon="info"
			/>
		{/if}
	</Section>

	{#if p.blockedAt}
		<Section id="block" title={m.admin_blockedTitle} tone="wash">
			<p class="line">
				<Text of={m.admin_blockedSince} />
				<span class="figure"><Figure of={sayDate(p.blockedAt)} /></span>
			</p>
			{#if p.blockedReason}<FreeText text={p.blockedReason} />{/if}
			<p class="private"><Icon name="info" size={16} /><Text of={m.admin_reasonPrivate} /></p>
		</Section>
	{/if}

	{#if next}
		<Section
			id="eligibility"
			title={next === 'editor' ? m.admin_towardEditor : m.admin_towardReviewer}
		>
			<ul class="list thresholds">
				{#each thresholds as t (t)}
					{@const met = !unmet.includes(t)}
					{@const prog = data.progress?.[t]}
					<li class={['threshold', met ? 'met' : 'unmet']}>
						<Icon name={met ? 'done' : 'unreviewed'} size={18} />
						<Text of={THRESHOLD[t]} />
						{#if prog && t !== 'verified'}
							{@const unit = t === 'share' ? '%' : ''}
							<span class="figure">
								<Figure
									of={sayFigures(
										() => `${formatNumber(prog.value)}${unit} / ${formatNumber(prog.target)}${unit}`
									)}
								/>
							</span>
						{/if}
						<span class="vh"><Text of={met ? m.admin_met : m.admin_unmet} /></span>
					</li>
				{/each}
			</ul>
			{#if d.eligibility.next !== null && d.eligibility.eligible}
				<Badge label={m.admin_eligible} tone="ok" icon="done" />
			{/if}
		</Section>
	{/if}

	<Section id="stats" title={m.admin_statsTitle}>
		<Stats
			class="work"
			items={[
				{ value: d.stats.suggested, label: m.admin_statSuggested },
				{ value: d.stats.accepted, label: m.admin_statAccepted },
				{ value: d.stats.rejected, label: m.admin_statRejected },
				{ value: d.stats.withdrawn, label: m.admin_statWithdrawn },
				{ value: d.stats.open, label: m.admin_statOpen },
				{ value: d.stats.decisions, label: m.admin_statDecisions },
				{ value: d.stats.votes, label: m.admin_statVotes },
				{ value: d.stats.comments, label: m.admin_statComments },
				{ value: d.passkeys, label: m.admin_statPasskeys }
			]}
		/>
	</Section>

	<Section id="roles" title={m.admin_roleHistory} count={d.roles.length}>
		{#if d.roles.length === 0}
			<EmptyState quiet title={m.admin_roleHistoryEmpty} icon="changes" />
		{:else}
			<ul class="list">
				{#each d.roles as change (change.event)}
					<li class="row"><RoleChangeItem {change} names={d.names} subject={false} /></li>
				{/each}
			</ul>
		{/if}
	</Section>

	{#if d.blocks.length > 0 || d.resets.length > 0}
		<Section
			id="private"
			title={m.admin_privateHistory}
			hint={m.admin_privateHistoryHint}
			tone="wash"
		>
			<ul class="list">
				{#each d.blocks as b (`b${b.id}`)}
					<li class="row">
						<span class="figure date"><Figure of={sayDate(b.at)} /></span>
						<Badge
							label={b.action === 'block' ? m.admin_blocked : m.admin_unblocked}
							tone={b.action === 'block' ? 'danger' : 'ok'}
							look="outline"
						/>
						<span class="meta">
							<Text of={m.admin_by} />
							<PersonName id={b.actor} name={d.names[b.actor]} />
							{#if b.first_by !== null}
								<Text of={m.admin_askedBy} />
								<PersonName id={b.first_by} name={d.names[b.first_by]} />
							{/if}
						</span>
						{#if b.reason}<FreeText text={b.reason} />{/if}
					</li>
				{/each}
				{#each d.resets as r (`r${r.id}`)}
					<li class="row">
						<span class="figure date"><Figure of={sayDate(r.at)} /></span>
						<Badge label={m.admin_passkeysCleared} tone="warn" icon="key" />
						<span class="meta">
							<Text of={m.admin_by} />
							<PersonName id={r.actor} name={d.names[r.actor]} />
						</span>
						<FreeText text={r.reason} />
					</li>
				{/each}
			</ul>
		</Section>
	{/if}
</div>

<style>
	.page {
		display: flex;
		gap: clamp(1.5rem, 3vw, 2.25rem);
		min-width: 0;
	}

	.intro {
		display: flex;
		gap: 0.625rem;
	}

	h1 {
		margin: 0;
		font-weight: 400;
	}

	.badges,
	.links,
	.actions,
	.danger,
	.answer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.joined,
	.line,
	.private {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.list {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.875rem;
	}

	.date {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.meta {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.375rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.threshold {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.threshold.met :global(svg) {
		color: var(--color-ok);
	}

	.threshold.unmet {
		color: var(--color-dim);
	}

	.threshold .figure {
		color: var(--color-ink);
		font-size: 0.9375rem;
	}

	/* The request that waits, with the answer to it beside it. */
	.request {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
		padding: 0.875rem 1rem;
		border-radius: 1rem;
		background: color-mix(in srgb, var(--color-warn) 9%, transparent);
	}

	/* Across: down the page. */
	.h {
		flex-direction: column;
	}

	.h .intro {
		flex-direction: column;
	}

	.h h1 {
		font-weight: 600;
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .joined {
		margin-left: 0.25rem;
	}

	.h .list {
		flex-direction: column;
	}

	.h .row {
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-hairline);
	}

	.h .row:first-child {
		padding-top: 0.25rem;
		border-top: 0;
	}

	.h .thresholds {
		gap: 0.5rem;
	}

	.h .request {
		flex-wrap: wrap;
		justify-content: space-between;
	}

	/* The dangerous ones at the far end of the row, set apart. */
	.h .danger {
		margin-left: auto;
	}

	@media (width < 40rem) {
		.h .danger {
			margin-left: 0;
		}
	}

	/* In columns: who they are, then each part along the canvas. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .intro,
	.v .actions,
	.v .list,
	.v .thresholds {
		flex: none;
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: var(--room);
	}

	.v h1 {
		font-size: 1.75rem;
	}

	/* The name in one column where it can be, so that its number is under it. */
	.v h1 :global(:is(.mongol, .script)) {
		max-height: calc(var(--room) - 6rem);
	}

	.v .badges,
	.v .links,
	.v .danger,
	.v .answer,
	.v .joined,
	.v .line,
	.v .private,
	.v .row,
	.v .meta,
	.v .threshold,
	.v .request {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v .request {
		flex-direction: row;
		align-items: flex-start;
	}

	/* A phone on its side: its number beside it, and the column is the name's. */
	@media (height < 34rem) {
		.v h1 :global(.person) {
			flex-direction: row;
			align-items: flex-start;
		}

		.v h1 :global(:is(.mongol, .script)) {
			max-height: calc(var(--room) - 1rem);
		}

		.v .links {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	.v .actions {
		gap: 0.5rem;
	}

	.v .danger {
		flex-direction: row;
		margin-left: 0.75rem;
		padding-left: 0.75rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .row {
		padding-left: 0.875rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .row:first-child {
		padding-left: 0;
		border-left: 0;
	}

	.v .thresholds {
		gap: 0.75rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
	}

	.v .joined :global(.mongol),
	.v .line :global(.mongol),
	.v .private :global(.mongol),
	.v .threshold :global(.mongol),
	.v .meta :global(.mongol) {
		max-height: 12rem;
	}

	/* Many badges, or a long line of facts, go on in the next column. */
	.v .badges,
	.v .meta {
		flex-wrap: wrap;
		align-content: flex-start;
		max-height: calc(var(--room) - 4rem);
	}
</style>
