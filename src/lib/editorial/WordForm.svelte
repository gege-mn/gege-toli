<script lang="ts">
	// The form of a suggestion, in the order a person thinks of a word: its Cyrillic spellings
	// (the headword first), its bichig (drafted from the first Cyrillic for a new word), kind,
	// part of speech and unstable н, misspellings, where the spelling was seen, and a comment,
	// with what it changes drawn as it is typed. It posts without JavaScript too: the
	// spellings are then typed as romanization, and the lists have spare rows to fill.
	import type { Snippet } from 'svelte';
	import { onMount, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Field from '#lib/ui/Field.svelte';
	import { kindLabel, posLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import { reach } from '#lib/ui/reach.ts';
	import { sent } from '#lib/ui/submit.ts';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import Select from '#lib/ui/Select.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import { KINDS, POS, type Kind, type Pos } from '#lib/words.ts';
	import { diffProposal, type Proposal } from './diff.ts';
	import DiffView from './DiffView.svelte';
	import { errorText, type ErrorKey, type FieldErrors } from './errors.ts';
	import { proposalFrom, type WordForm } from './form.ts';
	import SpellingInput from './SpellingInput.svelte';

	type Props = {
		/** The entry as it stands; null for a new one. */
		base: Proposal | null;
		/** What the fields start with. */
		start: WordForm;
		evidence?: string;
		comment?: string;
		errors?: FieldErrors;
		/** Offer a draft from Cyrillic (a new word). */
		draft?: boolean;
		submit: Label;
		/** The form's action, such as `?/check`; the page's default when absent. */
		action?: string;
		/** Told the proposal as it changes, for the page's own checks. */
		onchange?: (proposal: Proposal) => void;
		/** More inside the form, before the button: hidden fields, another button. */
		extra?: Snippet;
	};

	let {
		base,
		start,
		evidence = '',
		comment = '',
		errors = {},
		draft = false,
		submit,
		action,
		onchange,
		extra
	}: Props = $props();

	const vertical = isVertical();

	let js = $state(false);
	onMount(() => (js = true));

	let next = 0;
	const key = () => next++;

	// The fields keep what is typed; a failed post without JavaScript starts again from `start`.
	const first = untrack(() => start);
	let bichig = $state(first.bichig);
	let roman = $state(first.roman);
	let bichigValid = $state(false);
	let cyrillic = $state(first.cyrillic.map((text) => ({ key: key(), text })));
	let kind = $state<Kind>(first.kind);
	let pos = $state<Pos | ''>(first.pos);
	let misspellings = $state(
		first.misspellings.map((s) => ({ key: key(), bichig: s.bichig, roman: s.roman, valid: true }))
	);
	let unstableN = $state(first.unstableN);
	let checked = $state<ErrorKey | undefined>(undefined);

	const proposal = $derived(
		proposalFrom({
			bichig,
			roman,
			cyrillic: cyrillic.map((c) => c.text),
			kind,
			pos,
			misspellings: misspellings.map(({ bichig, roman }) => ({ bichig, roman })),
			unstableN
		})
	);
	const diff = $derived(diffProposal(base, proposal));

	$effect(() => {
		if (onchange) onchange(proposal);
	});

	function move(i: number, by: -1 | 1) {
		const j = i + by;
		if (j < 0 || j >= cyrillic.length) return;
		[cyrillic[i], cyrillic[j]] = [cyrillic[j], cyrillic[i]];
	}

	const KIND_HINT = { stem: m.ed_kindStemHint, form: m.ed_kindFormHint } as const;
	const kinds = KINDS.map((k) => ({ value: k, label: kindLabel(k), hint: KIND_HINT[k] }));
	const poses = [
		{ value: '' as const, label: m.ed_posNone },
		...POS.map((p) => ({ value: p, label: posLabel(p) }))
	];

	const err = (key: ErrorKey | undefined) => errorText(key);
	const bichigError = $derived(err(checked ?? errors.bichig));
</script>

<form
	method="POST"
	{action}
	class={['word-form', vertical ? 'v fields-down' : 'h']}
	{@attach reach}
	novalidate={js}
	use:enhance={sent({
		before: () => {
			checked = bichig !== '' && !bichigValid ? 'draft' : undefined;
			return checked === undefined;
		}
	})}
>
	{#if errors.form}<Notice tone="error" text={err(errors.form)} />{/if}

	<div class="group">
		<Field
			id="cyrillic"
			label={m.ed_fieldCyrillic}
			hint={m.ed_cyrillicHint}
			error={err(errors.cyrillic)}
			group
		>
			{#snippet children({ describedby, invalid })}
				<div class="list-field">
					<ol class="rows">
						{#each cyrillic as row, i (row.key)}
							<li class="row">
								<input
									class="text"
									name="cyrillic"
									lang="mn-Cyrl"
									autocomplete="off"
									aria-label={spoken(m.ed_fieldCyrillic)}
									aria-describedby={describedby}
									aria-invalid={invalid || undefined}
									bind:value={row.text}
								/>
								{#if js && cyrillic.length > 1}
									<Button
										label={m.ed_moveUp}
										icon="chevron-up"
										iconOnly
										size="sm"
										variant="quiet"
										disabled={i === 0}
										onclick={() => move(i, -1)}
									/>
									<Button
										label={m.ed_moveDown}
										icon="chevron-down"
										iconOnly
										size="sm"
										variant="quiet"
										disabled={i === cyrillic.length - 1}
										onclick={() => move(i, 1)}
									/>
									<Button
										label={m.ed_remove}
										icon="close"
										iconOnly
										size="sm"
										variant="quiet"
										onclick={() => cyrillic.splice(i, 1)}
									/>
								{/if}
							</li>
						{/each}
						{#if !js}
							{#each [0, 1] as spare (spare)}
								<li class="row">
									<input
										class="text"
										name="cyrillic"
										lang="mn-Cyrl"
										autocomplete="off"
										aria-label={spoken(m.ed_fieldCyrillic)}
									/>
								</li>
							{/each}
						{/if}
					</ol>
					{#if js}
						<Button
							label={m.ed_addCyrillic}
							icon="plus"
							size="sm"
							onclick={() => cyrillic.push({ key: key(), text: '' })}
						/>
					{/if}
				</div>
			{/snippet}
		</Field>
	</div>

	<div class="group spelling">
		<SpellingInput
			bind:value={bichig}
			bind:roman
			bind:valid={bichigValid}
			name="bichig"
			romanName="roman"
			label={m.ed_fieldBichig}
			legend={spoken(m.ed_fieldBichig)}
			{draft}
			cyrillic={cyrillic[0]?.text ?? ''}
			error={bichigError}
		/>
		{#if draft}<Notice tone="warning" text={m.ed_draftNotice} class="draft" />{/if}
	</div>

	<div class="group choices">
		<RadioGroup
			label={m.ed_fieldKind}
			name="kind"
			options={kinds}
			bind:value={kind}
			error={err(errors.kind)}
			class="kinds"
		/>
		<Select
			label={m.ed_fieldPos}
			name="pos"
			options={poses}
			bind:value={pos}
			error={err(errors.pos)}
			optional
		/>
		<Checkbox
			label={m.ed_fieldUnstableN}
			name="unstableN"
			hint={m.ed_unstableNHint}
			bind:checked={unstableN}
		/>
	</div>

	<div class="group">
		<Field
			id="misspellings"
			label={m.ed_fieldMisspellings}
			hint={m.ed_misspellingsHint}
			error={err(errors.misspellings)}
			optional
			group
		>
			<div class="list-field">
				{#if misspellings.length > 0 || !js}<ol class="rows">
						{#each misspellings as row, i (row.key)}
							<li class="row misspelling">
								<SpellingInput
									bind:value={row.bichig}
									bind:roman={row.roman}
									bind:valid={row.valid}
									name="misspelling"
									romanName="misspellingRoman"
									label={m.ed_fieldMisspellings}
									legend={spoken(m.ed_fieldMisspellings)}
									optional
								/>
								{#if js}
									<Button
										label={m.ed_remove}
										icon="close"
										iconOnly
										size="sm"
										variant="quiet"
										onclick={() => misspellings.splice(i, 1)}
									/>
								{/if}
							</li>
						{/each}
						{#if !js}
							<li class="row misspelling">
								<SpellingInput
									name="misspelling"
									romanName="misspellingRoman"
									label={m.ed_fieldMisspellings}
									optional
								/>
							</li>
						{/if}
					</ol>{/if}
				{#if js}
					<Button
						label={m.ed_addMisspelling}
						icon="plus"
						size="sm"
						onclick={() => misspellings.push({ key: key(), bichig: '', roman: '', valid: false })}
					/>
				{/if}
			</div>
		</Field>
	</div>

	<div class="group texts">
		<TextArea
			label={m.ed_fieldEvidence}
			name="evidence"
			value={evidence}
			hint={m.ed_evidenceHint}
			error={err(errors.evidence)}
			required
			rows={3}
			maxlength={2000}
		/>
		<TextArea
			label={m.ed_fieldComment}
			name="comment"
			value={comment}
			hint={m.ed_commentHint}
			error={err(errors.comment)}
			optional
			rows={3}
			maxlength={2000}
		/>
	</div>

	<div class="group preview" aria-live="polite">
		<DiffView {diff} title={base === null ? m.ed_willAdd : m.ed_preview} fresh={base === null} />
	</div>

	<div class="group submit">
		{@render extra?.()}
		<Button label={submit} type="submit" variant="primary" icon="suggest" />
	</div>
</form>

<style>
	.word-form {
		display: flex;
		gap: 1.5rem;
	}

	.group {
		display: flex;
		gap: 1rem;
		min-width: 0;
	}

	.rows {
		display: flex;
		gap: 0.5rem;
		width: 100%;
		margin: 0 0 0.5rem;
		padding: 0;
		list-style: none;
	}

	/* The whole width of the field, so a row's input is as wide as it may be
	   and the add button starts under the rows, not after them. */
	.list-field {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem;
		min-width: 0;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		width: 100%;
	}

	.misspelling {
		align-items: flex-start;
	}

	.text {
		flex: 1 1 auto;
		width: min(22rem, 100%);
		max-width: 22rem;
		min-height: 2.875rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
	}

	.text:focus-visible {
		border-color: var(--color-acc);
		outline-offset: 0;
		border-radius: var(--radius-md);
	}

	.text[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	/* Across: down the page, one part under another. */
	.h {
		flex-direction: column;
		max-width: 46rem;
	}

	.h .group {
		flex-direction: column;
	}

	.h .choices {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: flex-start;
	}

	.h .rows {
		flex-direction: column;
	}

	.h .preview {
		padding: 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
	}

	.h .submit {
		flex-direction: row;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	/* In columns: each part a column or a few, read from the left. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .group {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .rows {
		flex-direction: column;
	}

	.v .submit {
		flex-direction: column;
	}

	/* On the narrowest phone the box leaves room for what is wrong beside it. */
	@media (width < 22.5rem) {
		.v .row:only-child .text[name='cyrillic'] {
			max-width: 9.5rem;
		}
	}

	/* A tall window: the groups' fields run down a column and on into the next. */
	@media (height >= 40rem) {
		.v > :global(*),
		.v .group > :global(*) {
			flex: none;
			max-height: var(--room);
			writing-mode: horizontal-tb;
		}

		/* Each field is half a column at most, so that two stand in one. */
		.v :is(.choices, .texts, .spelling) {
			display: contents;
		}

		.v .group {
			--form-room: calc(var(--room) / 2 - 0.875rem);
		}

		.v .group > :global(.spelling) {
			--form-room: var(--room);
		}
	}
</style>
