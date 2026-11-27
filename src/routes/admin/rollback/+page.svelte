<script lang="ts">
	// Rolling back one person's changes over a time window, in two steps that
	// work without JavaScript: the dry run (a GET, so it has an address) shows
	// exactly what would happen, and only its own signed plan can be run, with
	// a reason. A plan that moved since it was shown is refused and shown again.
	import Confirm from '#lib/admin/Confirm.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { clock, formatDate, sayFigures, sayNumbered, termLabel } from '#lib/ui/format.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import Refusal from '#lib/admin/Refusal.svelte';
	import Section from '#lib/admin/Section.svelte';
	import Stat from '#lib/admin/Stat.svelte';
	import { REASONS } from '#lib/content/reasons.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { EntryLook } from '#lib/server/admin/rollback.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const span = (from: string, to: string) =>
		sayFigures((l) => `${formatDate(from, l)} ${clock(from)} – ${formatDate(to, l)} ${clock(to)}`);
	const fresh = $derived(data.viewer.passkeyFresh && data.viewer.ready);
	const plan = $derived(data.plan);
	const view = $derived(plan?.view);
	const field = (iso: string) => iso.slice(0, 16);
	const query = (p: { of: number | string; from: string; to: string }) =>
		new URLSearchParams({ of: String(p.of), from: p.from, to: p.to }).toString();
	const runAction = $derived(plan ? `?${query(plan)}&/run` : '?/run');
	const nothing = $derived(
		!!view &&
			view.restore.length === 0 &&
			view.suggestions.length === 0 &&
			view.comments === 0 &&
			view.requests === 0
	);
	const failed = $derived(form && form.form === 'run' ? form : null);

	const reasons = REASONS.map((r) => ({ value: r.code, label: termLabel(r) }));
</script>

<Seo title={m.seo_adminRollbackTitle()} path="/admin/rollback" index={false} />

{#snippet entry(e: EntryLook)}
	<a class="entry" href={localize(`/w/${e.id}`)}>
		<Bichig text={e.bichig} twin={e.cyrillic.join(', ')} size="md" />
		<span class="roman" lang="mn-Latn">{e.roman}</span>
		{#if !vertical}<span class="cyrillic" lang="mn-Cyrl">{e.cyrillic.join(', ')}</span>{/if}
		<span class="number upright-number"><Figure of={sayNumbered(e.id)} /></span>
	</a>
{/snippet}

{#snippet events(ids: number[])}
	<span class="events">
		{#each ids as id (id)}
			<a class="upright-number" href={localize(`/log/${id}`)}><Figure of={sayNumbered(id)} /></a>
		{/each}
	</span>
{/snippet}

<div class={['page', vertical ? 'v' : 'h']}>
	<header class="intro">
		<h1><Text of={m.admin_rollbackTitle} /></h1>
		<p class="lead"><Text of={m.admin_rollbackLead} /></p>
	</header>

	{#if data.done}
		{@const done = data.done}
		<Section id="done" title={m.admin_rollbackDoneTitle} tone="accent">
			<Notice tone="success" text={m.admin_rollbackDone} live />
			<p class="line">
				<PersonName id={done.of} name={data.names[done.of]} />
				<span class="upright-number">
					<Figure of={span(done.from, done.to)} />
				</span>
			</p>
			<Button label={m.admin_rollbackEvent} href={localize(`/log/${done.event}`)} icon="changes" />
			<div class="stats">
				<Stat value={done.entries.length} label={m.admin_rollbackEntriesChanged} />
				<Stat value={done.suggestions.length} label={m.admin_rollbackSuggestionsRejected} />
				{#if done.comments > 0}
					<Stat value={done.comments} label={m.admin_rollbackCommentsHidden} />
				{/if}
				{#if done.requests > 0}
					<Stat value={done.requests} label={m.admin_rollbackRequestsCancelled} />
				{/if}
				<Stat value={done.undone.length} label={m.admin_rollbackEventsUndone} />
				<Stat value={done.skipped.length} label={m.admin_rollbackEventsSkipped} />
			</div>
			{#if done.entries.length > 0}
				<ul class="links">
					{#each done.entries as e (e.id)}
						<li>
							<a href={localize(`/w/${e.id}`)} class="upright-number">
								<Figure of={sayNumbered(e.id)} />
							</a>
							<a href={localize(`/log/${e.event}`)} class="upright-number dim">
								<Figure of={sayNumbered(e.event)} />
							</a>
						</li>
					{/each}
				</ul>
			{/if}
			{#if done.suggestions.length > 0}
				<ul class="links">
					{#each done.suggestions as s (s)}
						<li>
							<a href={localize(`/suggestions/${s}`)} class="upright-number">
								<Figure of={sayNumbered(s)} />
							</a>
						</li>
					{/each}
				</ul>
			{/if}
			<Button label={m.admin_rollbackAnother} href={localize('/admin/rollback')} variant="quiet" />
		</Section>
	{:else}
		<form method="GET" action={localize('/admin/rollback')} class="ask">
			<TextField
				label={m.admin_rollbackWho}
				hint={m.admin_rollbackWhoHint}
				name="of"
				type="number"
				min="1"
				inputmode="numeric"
				required
				value={data.ask.of}
				error={data.invalid.includes('of') ? m.admin_rollbackWhoInvalid : undefined}
			/>
			<TextField
				label={m.admin_rollbackFrom}
				name="from"
				type="datetime-local"
				required
				value={field(data.ask.from)}
				error={data.invalid.includes('from') ? m.admin_rollbackTimeInvalid : undefined}
			/>
			<TextField
				label={m.admin_rollbackTo}
				name="to"
				type="datetime-local"
				required
				value={field(data.ask.to)}
				error={data.invalid.includes('to') ? m.admin_rollbackTimeInvalid : undefined}
			/>
			<p class="utc"><Text of={m.admin_rollbackUtc} /></p>
			<Button label={m.admin_rollbackDry} type="submit" variant="primary" icon="search" />
		</form>

		{#if data.locked}
			<Notice tone="warning" text={m.admin_rollbackLocked} />
		{/if}
		{#if data.refused}<Refusal code={data.refused.code} problems={data.refused.problems} />{/if}

		{#if plan && view}
			<Section id="plan" title={m.admin_rollbackPlanTitle} tone="wash">
				<p class="line">
					{#if data.subject}<PersonName id={data.subject.id} name={data.subject.name} />{/if}
					<span class="upright-number">
						<Figure of={span(plan.from, plan.to)} />
					</span>
				</p>
				<div class="stats">
					<Stat value={view.restore.length} label={m.admin_rollbackRestore} />
					<Stat
						value={view.skipped.length}
						label={m.admin_rollbackSkipped}
						tone={view.skipped.length > 0 ? 'warn' : 'plain'}
					/>
					<Stat value={view.unchanged.length} label={m.admin_rollbackUnchanged} />
					<Stat value={view.suggestions.length} label={m.admin_rollbackSuggestions} />
					<Stat value={view.comments} label={m.admin_rollbackComments} />
					<Stat value={view.requests} label={m.admin_rollbackRequests} />
				</div>
				{#if view.problems.length > 0}
					<Refusal code="invalid" problems={view.problems} />
				{/if}
			</Section>

			<Section
				id="restore"
				title={m.admin_rollbackRestore}
				hint={m.admin_rollbackRestoreHint}
				count={view.restore.length}
			>
				{#if view.restore.length === 0}
					<EmptyState title={m.admin_rollbackNoRestore} />
				{:else}
					<ul class="list">
						{#each view.restore as r (r.now.id)}
							<li class="row">
								<span class="pair">
									{@render entry(r.now)}
									<StatusBadge status={r.now.status} />
								</span>
								<Icon name={vertical ? 'chevron-down' : 'arrow-right'} size={18} />
								<span class="pair">
									{#if r.created}
										<Text of={m.admin_rollbackCreated} class="dim" />
									{:else}
										<Bichig text={r.after.bichig} twin={r.after.cyrillic.join(', ')} size="md" />
										<span class="roman" lang="mn-Latn">{r.after.roman}</span>
									{/if}
									<StatusBadge status={r.after.status} />
								</span>
								<span class="undone">
									<Text of={m.admin_rollbackUndoes} />{@render events(r.events)}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</Section>

			{#if view.skipped.length > 0}
				<Section
					id="skipped"
					title={m.admin_rollbackSkipped}
					hint={m.admin_rollbackSkippedHint}
					count={view.skipped.length}
				>
					<ul class="list">
						{#each view.skipped as s, i (i)}
							<li class="row">
								{#if s.now}{@render entry(s.now)}{/if}
								<Notice
									tone="warning"
									text={s.why === 'ruled' ? m.admin_rollbackWhyRuled : m.admin_rollbackWhyLater}
								/>
								<span class="undone">
									<Text of={m.admin_rollbackLeaves} />{@render events(s.events)}
								</span>
								{#if s.later.length > 0}
									<span class="undone">
										<Text of={m.admin_rollbackLater} />{@render events(s.later)}
									</span>
								{/if}
							</li>
						{/each}
					</ul>
				</Section>
			{/if}

			{#if view.unchanged.length > 0}
				<Section
					id="unchanged"
					title={m.admin_rollbackUnchanged}
					hint={m.admin_rollbackUnchangedHint}
					count={view.unchanged.length}
				>
					<ul class="list">
						{#each view.unchanged as u, i (i)}
							<li class="row">
								{#if u.now}{@render entry(u.now)}{/if}
								{@render events(u.events)}
							</li>
						{/each}
					</ul>
				</Section>
			{/if}

			{#if view.suggestions.length > 0}
				<Section
					id="suggestions"
					title={m.admin_rollbackSuggestions}
					hint={m.admin_rollbackSuggestionsHint}
					count={view.suggestions.length}
				>
					<ul class="links">
						{#each view.suggestions as s (s)}
							<li>
								<a href={localize(`/suggestions/${s}`)} class="upright-number">
									<Figure of={sayNumbered(s)} />
								</a>
							</li>
						{/each}
					</ul>
				</Section>
			{/if}

			{#if view.comments > 0}
				<Section id="comments" title={m.admin_rollbackComments} count={view.comments}>
					<p class="line"><Text of={m.admin_rollbackCommentsHint} /></p>
				</Section>
			{/if}

			{#if view.requests > 0}
				<Section id="requests" title={m.admin_rollbackRequests} count={view.requests}>
					<p class="line"><Text of={m.admin_rollbackRequestsHint} /></p>
				</Section>
			{/if}

			{#if nothing}
				<EmptyState title={m.admin_rollbackNothing} icon="done" />
			{:else if view.problems.length === 0}
				<Confirm
					id="run"
					action={runAction}
					title={m.admin_rollbackRunTitle}
					points={[
						m.admin_rollbackPointExact,
						m.admin_rollbackPointKept,
						m.admin_rollbackPointReason
					]}
					submit={m.admin_rollbackRun}
					tone="danger"
					cancel={localize('/admin/rollback')}
					hidden={{ of: plan.of, from: plan.from, to: plan.to, seal: plan.seal }}
					disabled={!fresh}
					values={failed?.values}
					failure={failed}
				>
					{#snippet fields()}
						{#if view.suggestions.length > 0}
							<Select
								label={m.admin_rollbackCode}
								name="code"
								options={reasons}
								value={(failed?.values.code as (typeof reasons)[number]['value']) ?? 'other'}
							/>
						{/if}
					{/snippet}
				</Confirm>
			{/if}
		{:else if failed}
			<Refusal code={failed.code} problems={failed.problems} />
		{/if}
	{/if}
</div>

<style>
	.page {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2rem);
	}

	.intro {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	h1 {
		margin: 0;
		font-weight: 400;
	}

	.lead,
	.utc {
		margin: 0;
		color: var(--color-dim);
	}

	.utc {
		font-size: 0.875rem;
	}

	.ask {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 1rem;
	}

	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		margin: 0;
	}

	.stats,
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.list {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-hairline);
	}

	.row:first-child {
		border-top: 0;
	}

	.entry,
	.pair,
	.undone,
	.events {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		color: inherit;
		text-decoration: none;
	}

	.entry:hover .roman {
		color: var(--color-acc);
	}

	.roman,
	.cyrillic,
	.number,
	.undone,
	.events a,
	.dim,
	.pair :global(.dim) {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.h {
		flex-direction: column;
	}

	.h h1 {
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	/* In columns: the question, then the plan, each part as tall as the canvas. */
	.v {
		flex-direction: row;
		align-items: stretch;
		height: 100%;
	}

	.v .intro,
	.v .ask,
	.v .stats,
	.v .links,
	.v .list {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: calc(100dvh - 6rem);
	}

	.v .line,
	.v .row,
	.v .entry,
	.v .pair,
	.v .undone,
	.v .events {
		flex-direction: column;
		flex-wrap: nowrap;
		max-height: 100%;
	}

	/* A long run of events goes on in the next column, not off the foot. */
	.v .events {
		flex-wrap: wrap;
		align-content: flex-start;
		max-height: calc(100dvh - 8rem);
	}

	.v .roman {
		writing-mode: vertical-lr;
	}

	.v .row {
		padding: 0 0.875rem;
		border-top: 0;
		border-left: 1px solid var(--color-hairline);
	}

	.v .row:first-child {
		border-left: 0;
		padding-left: 0;
	}
</style>
