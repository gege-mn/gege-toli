<script lang="ts">
	// Rolling back one person's changes over a time window, in three steps down the page that work
	// without JavaScript: whose changes and when; the dry run (a GET, so it has an address), which
	// shows exactly what would happen; and running it. Only the dry run's own signed plan can be
	// run, with a reason. A plan that moved since it was shown is refused and shown again.
	import { afterNavigate } from '$app/navigation';
	import Confirm from '#lib/admin/Confirm.svelte';
	import Facts from '#lib/admin/Facts.svelte';
	import PersonName from '#lib/admin/PersonName.svelte';
	import PlanItem from '#lib/admin/PlanItem.svelte';
	import Refusal from '#lib/admin/Refusal.svelte';
	import Rows from '#lib/admin/Rows.svelte';
	import { ulaanbaatarField } from '#lib/admin/time.ts';
	import { REASONS } from '#lib/content/reasons.ts';
	import SensesDiff from '#lib/editorial/SensesDiff.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { FullName } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { moment, sayFigures, sayNumber, sayNumbered, termLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { show } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const span = (from: string, to: string) =>
		sayFigures((l) => `${moment(from, l)} – ${moment(to, l)}`);
	const fresh = $derived(data.viewer.passkeyFresh && data.viewer.ready);
	const plan = $derived(data.plan);
	const view = $derived(plan?.view);
	const query = (p: { of: number | string; from: string; to: string }) =>
		new URLSearchParams({ of: String(p.of), from: p.from, to: p.to }).toString();
	const runAction = $derived(plan ? `?${query(plan)}&/run` : '?/run');
	const failed = $derived(form && form.form === 'run' ? form : null);

	/** What of a plan there is to see, each a part of it. */
	const parts = $derived(
		view
			? [
					{ id: 'restore', label: m.admin_rollbackRestore, count: view.restore.length },
					{
						id: 'meanings',
						label: m.admin_rollbackMeanings,
						count: view.definitions.restore.length
					},
					{
						id: 'skipped',
						label: m.admin_rollbackSkipped,
						count: view.skipped.length + view.definitions.skipped.length
					},
					{
						id: 'unchanged',
						label: m.admin_rollbackUnchanged,
						count: view.unchanged.length + view.definitions.unchanged.length
					},
					{ id: 'suggestions', label: m.admin_rollbackSuggestions, count: view.suggestions.length },
					{ id: 'comments', label: m.admin_rollbackComments, count: view.comments },
					{ id: 'requests', label: m.admin_rollbackRequests, count: view.requests }
				]
					.filter((part) => part.count > 0)
					.map((part) => ({ ...part, href: `#${part.id}-title` }))
			: []
	);
	const nothing = $derived(parts.every((part) => part.id === 'skipped' || part.id === 'unchanged'));
	const runnable = $derived(!!view && !nothing && view.problems.length === 0);

	// Asking is a GET, which no form's answer brings into the window.
	afterNavigate(({ type }) => {
		if (type !== 'form') return;
		const answer = document.querySelector<HTMLElement>('.ask ~ .notice, #plan-title');
		if (answer) show(answer, answer.closest('section') ?? answer);
	});

	const reasons = REASONS.map((r) => ({ value: r.code, label: termLabel(r) }));
</script>

<Seo title={m.seo_adminRollbackTitle()} path="/admin/rollback" index={false} />

{#snippet whose(id: number, name: FullName | null | undefined, from: string, to: string)}
	<p class="whose"><PersonName {id} {name} /><Figure of={span(from, to)} /></p>
{/snippet}

{#snippet numbers(ids: readonly number[], under: 'log' | 'suggestions' | 'w')}
	{#each ids as id (id)}
		<a href={localize(`/${under}/${id}`)}><Figure of={sayNumbered(id)} /></a>
	{/each}
{/snippet}

{#snippet events(label: Message, ids: readonly number[])}
	<p class="events"><Text of={label} />{@render numbers(ids, 'log')}</p>
{/snippet}

{#snippet left(theirs: readonly number[], later: readonly number[], why: Message)}
	<p><Text of={why} /></p>
	{@render events(m.admin_rollbackLeaves, theirs)}
	{#if later.length > 0}{@render events(m.admin_rollbackLater, later)}{/if}
{/snippet}

{#snippet hint(text: Message)}<p class="hint"><Text of={text} /></p>{/snippet}

<div class={['steps', vertical ? 'v' : 'h']}>
	{#if data.done}
		{@const done = data.done}
		<Panel title={m.admin_rollbackTitle}>
			<div class="step">
				<Notice tone="success" text={m.admin_rollbackDone} live />
				{@render whose(done.of, data.names[done.of], done.from, done.to)}
				<Facts
					facts={[
						{ label: m.admin_rollbackEntriesChanged, count: done.entries.length },
						{ label: m.admin_rollbackMeaningsChanged, count: done.definitions.length },
						{ label: m.admin_rollbackSuggestionsRejected, count: done.suggestions.length },
						{ label: m.admin_rollbackCommentsHidden, count: done.comments },
						{ label: m.admin_rollbackRequestsCancelled, count: done.requests },
						{ label: m.admin_rollbackEventsUndone, count: done.undone.length },
						{ label: m.admin_rollbackEventsSkipped, count: done.skipped.length }
					].filter((fact) => fact.count > 0)}
				/>
				{#if done.entries.length > 0}
					<Part title={m.admin_rollbackEntriesChanged} level={3} small>
						<ul class="numbers">
							{#each done.entries as e (e.id)}
								<li>
									{@render numbers([e.id], 'w')}
									{@render events(m.history_event, [e.event])}
								</li>
							{/each}
						</ul>
					</Part>
				{/if}
				{#if done.definitions.length > 0}
					<Part title={m.admin_rollbackMeaningsChanged} level={3} small>
						<ul class="numbers">
							{#each done.definitions as d (d.n)}
								<li>
									{@render numbers([d.entry], 'w')}
									{@render events(m.history_event, [d.event])}
								</li>
							{/each}
						</ul>
					</Part>
				{/if}
				{#if done.suggestions.length > 0}
					<Part title={m.admin_rollbackSuggestionsRejected} level={3} small>
						<p class="numbers">{@render numbers(done.suggestions, 'suggestions')}</p>
					</Part>
				{/if}
				<p class="links">
					<a href={localize(`/log/${done.event}`)}><Text of={m.admin_rollbackEvent} /></a>
					<a href={localize('/admin/rollback')}><Text of={m.admin_rollbackAnother} /></a>
				</p>
			</div>
		</Panel>
	{:else}
		<Panel title={m.admin_rollbackTitle} step={1}>
			<div class="step">
				{#if !plan}{@render hint(m.admin_rollbackLead)}{/if}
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
						hint={m.admin_rollbackTimeHint}
						name="from"
						type="datetime-local"
						required
						value={ulaanbaatarField(data.ask.from)}
						error={data.invalid.includes('from') ? m.admin_rollbackTimeInvalid : undefined}
					/>
					<TextField
						label={m.admin_rollbackTo}
						name="to"
						type="datetime-local"
						required
						value={ulaanbaatarField(data.ask.to)}
						error={data.invalid.includes('to') ? m.admin_rollbackTimeInvalid : undefined}
					/>
					<Button
						label={m.admin_rollbackDry}
						type="submit"
						variant={plan ? undefined : 'primary'}
					/>
				</form>
				{#if data.locked}<Notice tone="warning" text={m.admin_rollbackLocked} />{/if}
				{#if data.refused}
					<Refusal code={data.refused.code} problems={data.refused.problems} />
				{/if}
				{#if failed && !runnable}
					<Refusal code={failed.code} problems={failed.problems} />
				{/if}
			</div>
		</Panel>

		{#if plan && view}
			{#snippet run()}
				<Panel title={m.admin_rollbackRunTitle} id="run-title" step={3}>
					<Confirm
						id="run"
						action={runAction}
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
				</Panel>
			{/snippet}

			<Panels beside={runnable ? run : undefined}>
				<Panel title={m.admin_rollbackPlanTitle} id="plan-title" step={2} class="plan">
					<div class="step">
						<div class="sum">
							{#if data.subject}
								{@render whose(data.subject.id, data.subject.name, plan.from, plan.to)}
							{/if}
							{#if nothing}
								<EmptyState title={m.admin_rollbackNothing} />
							{:else}
								<Facts facts={parts} />
								{#if view.restore.length === 0}
									<EmptyState quiet title={m.admin_rollbackNoRestore} />
								{/if}
							{/if}
						</div>
						{#if view.problems.length > 0}
							<Refusal code="invalid" problems={view.problems} />
						{/if}

						{#each parts as part (part.id)}
							<Part title={part.label} level={3} small id="{part.id}-title">
								{#snippet aside()}<Figure of={sayNumber(part.count)} />{/snippet}
								{#if part.id === 'restore'}
									{@render hint(m.admin_rollbackRestoreHint)}
									<Rows beside>
										{#each view.restore as r (r.now.id)}
											<li>
												<PlanItem now={r.now} after={r.created ? undefined : r.after}>
													{#if r.created}<p><Text of={m.admin_rollbackCreated} /></p>{/if}
													{@render events(m.admin_rollbackUndoes, r.events)}
												</PlanItem>
											</li>
										{/each}
									</Rows>
								{:else if part.id === 'meanings'}
									{@render hint(m.admin_rollbackMeaningsHint)}
									<Rows beside>
										{#each view.definitions.restore as r (r.n)}
											<li>
												<PlanItem now={r.entry}>
													{#if r.created}<p><Text of={m.admin_rollbackMeaningCreated} /></p>{/if}
													<SensesDiff before={r.now} after={r.after} brief />
													{@render events(m.admin_rollbackUndoes, r.events)}
												</PlanItem>
											</li>
										{/each}
									</Rows>
								{:else if part.id === 'skipped'}
									{@render hint(m.admin_rollbackSkippedHint)}
									<Rows beside>
										{#each view.skipped as s, i (i)}
											<li>
												<PlanItem now={s.now}>
													{@render left(
														s.events,
														s.later,
														s.why === 'confirmed'
															? m.admin_rollbackWhyConfirmed
															: m.admin_rollbackWhyLater
													)}
												</PlanItem>
											</li>
										{/each}
										{#each view.definitions.skipped as s (s.n)}
											<li>
												<PlanItem now={s.entry}>
													<p><Text of={m.ed_meaning} /></p>
													{@render left(s.events, s.later, m.admin_rollbackWhyLater)}
												</PlanItem>
											</li>
										{/each}
									</Rows>
								{:else if part.id === 'unchanged'}
									{@render hint(m.admin_rollbackUnchangedHint)}
									<Rows beside>
										{#each view.unchanged as u, i (i)}
											<li>
												<PlanItem now={u.now}>
													<p class="events">{@render numbers(u.events, 'log')}</p>
												</PlanItem>
											</li>
										{/each}
										{#each view.definitions.unchanged as u (u.n)}
											<li>
												<PlanItem now={u.entry}>
													<p><Text of={m.ed_meaning} /></p>
													<p class="events">{@render numbers(u.events, 'log')}</p>
												</PlanItem>
											</li>
										{/each}
									</Rows>
								{:else if part.id === 'suggestions'}
									{@render hint(m.admin_rollbackSuggestionsHint)}
									<p class="numbers">{@render numbers(view.suggestions, 'suggestions')}</p>
								{:else if part.id === 'comments'}
									{@render hint(m.admin_rollbackCommentsHint)}
								{:else}
									{@render hint(m.admin_rollbackRequestsHint)}
								{/if}
							</Part>
						{/each}
					</div>
				</Panel>
			</Panels>
		{/if}
	{/if}
</div>

<style>
	.steps,
	.step {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
	}

	.step {
		gap: 1.5rem;
	}

	p {
		margin: 0;
	}

	a {
		color: var(--color-ink);
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.sum {
		display: grid;
		gap: 0.5rem;
	}

	.hint {
		max-width: 40rem;
		color: var(--color-dim);
		line-height: 1.5;
	}

	.hint + :global(ul),
	.hint + .numbers {
		margin-top: 1rem;
	}

	.ask {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: 1.25rem 1rem;
	}

	/* Level with the fields, under their labels. */
	.h .ask > :global(.button) {
		align-self: start;
		justify-self: start;
	}

	@media (width >= 64rem) {
		.ask {
			grid-template-columns: minmax(9rem, 1fr) repeat(2, minmax(15rem, 1fr)) auto;
		}

		.h .ask > :global(.button) {
			margin-top: calc(0.9375rem * 1.45 + 0.375rem);
		}
	}

	.whose,
	.events,
	.links,
	.numbers,
	.numbers li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
	}

	.whose {
		font-size: 1.125rem;
	}

	.events,
	.events a {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.events a:hover {
		color: var(--color-acc);
	}

	.links {
		gap: 0.75rem 1.75rem;
	}

	.links a {
		color: var(--color-dim);
		font-weight: 550;
	}

	.links a:first-child {
		color: var(--color-acc);
	}

	.numbers {
		gap: 0.5rem 1.5rem;
		padding: 0;
		list-style: none;
	}

	.v .hint {
		--down: 14rem;
		font-size: 1.1875rem;
	}

	.v .ask > :global(.button) {
		justify-self: start;
	}

	.v :global(.plan) {
		--basis: 34rem;
		--share: 3;
	}

	/* What a part is, then what is in it, beside it where there is room. */
	.v :global(.plan .part > .inside) {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem 1.75rem;
	}

	.v :global(.plan .part > .inside > ul) {
		flex: 1 1 min(100%, 24rem);
		margin: 0;
	}

	.v .hint + .numbers {
		margin: 0;
	}

	.v .sum {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem 2rem;
	}

	.v :global(.panels) {
		--beside: 20rem;
	}

	.v :is(.whose, .events, .links, .numbers, .numbers li) {
		align-items: flex-start;
		gap: 0.75rem 1rem;
	}

	.v :is(.events, .links) {
		font-size: 1.125rem;
	}

	/* Down the column, a long run of events going on in the next. */
	.v .events {
		writing-mode: vertical-lr;
		gap: 0.75rem 0.5rem;
		max-height: 11rem;
	}

	.v :is(.hint, .events, .links) :global(.mongol) {
		--leading: 1.35;
	}
</style>
