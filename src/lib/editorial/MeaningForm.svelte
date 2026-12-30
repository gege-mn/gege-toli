<script lang="ts">
	// All that a definition says, for one who suggests it or a change to it and for an editor who
	// changes it at once (`direct`): a panel to each sense, with what it says, its kinds, its
	// examples and its set phrases, every one of them in sight; and beside them what changes, how
	// they know, the licence it is given under and the way to send it. Without JavaScript the
	// buttons that add, move and take out post the form and get it back so arranged.
	import { onMount, tick, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { licenceOf, type Sense } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, MEANINGS } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import { say, spoken, type Label } from '#lib/ui/words.ts';
	import { errorText } from './errors.ts';
	import KindPicks from './KindPicks.svelte';
	import {
		arrange,
		errorsIn,
		fieldOf,
		landing,
		sensesFrom,
		valueIn,
		type MeaningErrors,
		type Order,
		type SenseForm
	} from './meaning.ts';
	import PhraseRows from './PhraseRows.svelte';
	import SensesDiff from './SensesDiff.svelte';

	type Props = {
		/** The entry it is of. */
		id: number;
		/** The definition it changes; null for a new one. */
		n: number | null;
		/** The version of it that the form was made of. */
		version: number | null;
		/** What it says now. */
		before: readonly Sense[];
		/** What the fields start with. */
		start: readonly SenseForm[];
		/** How they know, or an editor's reason. */
		why?: string;
		errors?: MeaningErrors;
		/** By the field, the definition that says the same already. */
		repeats?: Partial<Record<string, number>>;
		/** An editor's own change, made at once. */
		direct?: boolean;
	};

	let {
		id,
		n,
		version,
		before,
		start,
		why: given = '',
		errors = {},
		repeats = {},
		direct = false
	}: Props = $props();

	const vertical = isVertical();
	const to = (action: string) => `?/${action}${n === null ? '' : `&n=${n}`}`;
	const theirs = $derived(n !== null && licenceOf(n) !== 'CC-BY-4.0');
	const licence = $derived(theirs ? MEANINGS.licence : DATA_LICENCE);

	let js = $state(false);
	onMount(() => (js = true));

	// The fields keep what is typed; a failed post without JavaScript starts again from `start`.
	let senses = $state(untrack(() => start.map((sense) => ({ ...sense }))));
	let why = $state(untrack(() => given));
	const after = $derived(sensesFrom(senses));

	// What a field was refused for is said until something else is put in it.
	const refusal = (said: MeaningErrors, same: typeof repeats = {}) => ({
		errors: said,
		repeats: same,
		senses: $state.snapshot(senses),
		why
	});
	let refused = $state.raw(untrack(() => refusal(errors, repeats)));
	const errorOf = (field: string) => {
		const same =
			field === 'why'
				? why === refused.why
				: valueIn(senses, field) === valueIn(refused.senses, field);
		return same ? errorText(refused.errors[field]) : undefined;
	};

	/** What sets a sense's own things apart from the others', for a screen reader. */
	const nameOf = (i: number) =>
		senses.length > 1 ? `${spoken(m.ed_meaning)} ${i + 1}` : undefined;
	const ofSense = (label: Label, i: number) => `${spoken(label)}: ${nameOf(i)}`;

	function complete(): boolean {
		const wrong = errorsIn(senses, before);
		if (why.trim() === '') wrong.why = 'required';
		refused = refusal(wrong);
		return Object.keys(wrong).length === 0;
	}

	async function rearrange(order: Order) {
		const field = arrange(senses, order);
		refused = refusal({});
		await tick();
		document.getElementById(field)?.focus();
	}

	/** What makes a button do this with the rows. */
	const asks = (order: Order) => ({
		type: 'submit' as const,
		name: 'do',
		value: order,
		formnovalidate: true,
		formaction: js ? to('arrange') : `${to('arrange')}#${landing(senses, order)}`,
		onclick: (event: MouseEvent) => {
			event.preventDefault();
			void rearrange(order);
		}
	});
</script>

{#snippet move(i: number)}
	<div class="move">
		<Button
			label={ofSense(m.ed_moveUp, i)}
			icon="chevron-up"
			iconOnly
			size="sm"
			variant="quiet"
			disabled={i === 0}
			{...asks(`sense-up-${i}`)}
		/>
		<Button
			label={ofSense(m.ed_moveDown, i)}
			icon="chevron-down"
			iconOnly
			size="sm"
			variant="quiet"
			disabled={i === senses.length - 1}
			{...asks(`sense-down-${i}`)}
		/>
		<Button
			label={ofSense(m.ed_remove, i)}
			icon="close"
			iconOnly
			size="sm"
			variant="quiet"
			{...asks(`sense-out-${i}`)}
		/>
	</div>
{/snippet}

<form
	method="POST"
	action={to(direct ? 'change' : 'suggest')}
	novalidate={js}
	class={[vertical ? 'v' : 'h']}
	use:enhance={sent({
		before: complete,
		// Somebody else has changed it: it is shown as it is now, for the next sending.
		after: async ({ result }) => {
			if (result.type !== 'failure') return;
			const said = result.data as { errors?: MeaningErrors; repeats?: typeof repeats };
			refused = refusal(said.errors ?? {}, said.repeats);
			if (said.errors?.form === 'stale') await refreshAll();
		}
	})}
>
	<!-- What Enter in a field presses, which is the first button of a form. -->
	<button type="submit" class="vh" tabindex="-1" aria-hidden="true"></button>
	{#if errorOf('form')}<Notice tone="error" text={errorOf('form')} />{/if}
	{#if version !== null}<input type="hidden" name="version" value={version} />{/if}

	<Panels>
		{#each senses as sense, i (sense)}
			{@const text = fieldOf('text', i)}
			{@const same = errorOf(text) && refused.repeats[text]}
			{#snippet moves()}{@render move(i)}{/snippet}
			<Panel
				title={m.ed_meaning}
				step={senses.length > 1 ? i + 1 : undefined}
				counted
				aside={senses.length > 1 ? moves : undefined}
				class="one"
			>
				<div class="fields">
					<TextArea
						label={nameOf(i) ?? m.ed_meaning}
						titled
						id={text}
						name={text}
						bind:value={sense.text}
						lang="mn-Cyrl"
						hint={m.ed_senseHint}
						error={errorOf(text)}
						rows={Math.max(2, Math.ceil(sense.text.length / 60))}
					/>
					{#if same}
						<a class="same" href={localize(`/w/${id}/meaning?n=${same}`)}>
							<Text of={m.entry_changeMeaning} />
						</a>
					{/if}
					<KindPicks
						name={fieldOf('tag', i)}
						bind:value={sense.tags}
						error={errorOf(fieldOf('tag', i))}
					/>
					<TextArea
						label={m.ed_examples}
						id={fieldOf('examples', i)}
						name={fieldOf('examples', i)}
						bind:value={sense.examples}
						lang="mn-Cyrl"
						hint={m.ed_examplesHint}
						error={errorOf(fieldOf('examples', i))}
						optional
						rows={Math.max(2, sense.examples.split('\n').length)}
					/>
					<PhraseRows bind:rows={sense.phrases} sense={i} of={nameOf(i)} {errorOf} {asks} />
				</div>
			</Panel>
		{/each}
		<div class="add"><Button label={m.ed_addSense} icon="plus" {...asks('sense-add')} /></div>

		{#snippet beside()}
			<Panel
				title={before.length > 0 ? m.ed_preview : direct ? m.admin_reason : m.ed_meaningEvidence}
			>
				<div class="fields given">
					{#if before.length > 0}
						<SensesDiff {before} {after} empty={m.ed_previewEmpty} brief />
					{/if}
					{#if direct}
						<TextArea
							label={m.admin_reason}
							name="why"
							bind:value={why}
							hint={m.admin_reasonHint}
							error={errorOf('why')}
							titled={before.length === 0}
							required
							rows={2}
							maxlength={1000}
						/>
					{:else}
						<TextArea
							label={m.ed_meaningEvidence}
							name="why"
							bind:value={why}
							hint={m.ed_meaningEvidenceHint}
							error={errorOf('why')}
							titled={before.length === 0}
							required
							rows={3}
							maxlength={2000}
						/>
					{/if}
					<p class="note">
						<a href={localize('/policy#meanings')}><Text of={m.policyTitle} /></a>
					</p>
					<p class="note">
						<Text
							of={theirs ? say(m.ed_meaningStays, { site: MEANINGS.name }) : m.ed_meaningGiven}
						/>
						<a href={licence.href} rel="license" lang="en">{licence.name}</a>
					</p>
					<Button label={direct ? m.admin_save : m.ed_send} type="submit" variant="primary" />
				</div>
			</Panel>
		{/snippet}
	</Panels>
</form>

<style>
	form,
	.fields {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		min-width: 0;
	}

	.move {
		display: flex;
		gap: 0.25rem;
	}

	.h .move {
		margin-left: auto;
	}

	p {
		margin: 0;
	}

	.note {
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	a {
		color: var(--color-acc);
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-ink);
	}

	/* Right under what is wrong with the field. */
	.same {
		justify-self: start;
		margin-top: -1.125rem;
	}

	.v .move {
		flex-direction: column;
	}

	.v :global(.one) {
		--basis: 34rem;
		--share: 3;
	}

	.v .add {
		align-self: flex-end;
	}

	.v .given {
		--down: 11rem;
		--field: 11rem;
		--under: 8rem;
	}

	.v .note {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0.5rem;
		font-size: 1.125rem;
	}

	.v .note :global(.mongol) {
		--leading: 1.35;
	}
</style>
