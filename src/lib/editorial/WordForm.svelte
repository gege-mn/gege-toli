<script lang="ts">
	// All that is said of a word, for one who suggests it or a change to it and for an editor who
	// changes it at once (`direct`), on three panels in the order a person thinks of it. How it is
	// spelled: whether it is a word or a name, its Cyrillic, the headword first, and its bichig, for
	// a new word from the first Cyrillic if wanted. What it is: only what such a word has, with what
	// few have under one line. And why: where it was seen written, or an editor's reason, beside
	// what the form changes of an entry. It stays in sight at the right of the other two, which
	// stand side by side on the bichig site, and across one under the other. It posts without
	// JavaScript too: the bichig is then typed as romanization, and the lists have spare fields.
	import type { Snippet } from 'svelte';
	import { onMount, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import Fold from '#lib/ui/Fold.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import Segments from '#lib/ui/Segments.svelte';
	import Select from '#lib/ui/Select.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import TextArea from '#lib/ui/TextArea.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import { say, type Label } from '#lib/ui/words.ts';
	import type { Kind, Names, Pos } from '#lib/words.ts';
	import { namedThings, wordKinds, wordlyThings } from './choices.ts';
	import { diffProposal, type Proposal } from './diff.ts';
	import DiffView from './DiffView.svelte';
	import { errorText, type FieldErrors } from './errors.ts';
	import { emptyForm, formOf, kindOf, proposalFrom, type WordForm } from './form.ts';
	import MisspellingRows from './MisspellingRows.svelte';
	import PosFields from './PosFields.svelte';
	import SpellingInput from './SpellingInput.svelte';
	import TextRows from './TextRows.svelte';

	type Props = {
		/** The entry as it stands; null for a new one. */
		base: Proposal | null;
		/** What the fields start with. */
		start: WordForm;
		evidence?: string;
		comment?: string;
		errors?: FieldErrors;
		/** An editor's own change, made at once: why, in place of where it was seen written. */
		direct?: {
			/** The version of the entry it is made to. */
			version: number;
			reason: string;
			/** This editor stands by the entry as it will be. */
			confirm: boolean;
			/** Nothing can be sent yet: no passkey was checked lately. */
			locked: boolean;
		};
		/** Offer to write the bichig from Cyrillic (a new word). */
		draft?: boolean;
		submit: Label;
		/** The form's action, such as `?/send`; the page's default when absent. */
		action?: string;
		/** The level of the panels' headings. */
		level?: 2 | 3;
		/** Told the proposal as it changes, for the page's own checks. */
		onchange?: (proposal: Proposal) => void;
		/** What the page says of the spelling, under it. */
		found?: Snippet;
	};

	let {
		base,
		start,
		evidence = '',
		comment = '',
		errors = {},
		direct,
		draft = false,
		submit,
		action,
		level = 2,
		onchange,
		found
	}: Props = $props();

	const vertical = isVertical();

	let js = $state(false);
	onMount(() => (js = true));

	const rows = (list: readonly string[] = []) =>
		(list.length > 0 ? list : ['']).map((text) => ({ text }));

	// The fields keep what is typed; a failed post without JavaScript starts again from `start`.
	const first = untrack(() => start);
	const proper = kindOf(first.kind, first.cyrillic, first.names) === 'name';
	let what = $state<'word' | 'name'>(proper ? 'name' : 'word');
	let names = $state<Names | undefined>(proper ? first.names || undefined : undefined);
	let wordly = $state<Names | ''>((!proper && first.names) || '');
	let cyrillic = $state(rows(first.cyrillic));
	let bichig = $state(first.bichig);
	let roman = $state(first.roman);
	let bichigValid = $state(false);
	let kind = $state<Kind>(first.kind === 'name' ? 'word' : first.kind);
	let pos = $state<Pos[]>([...first.pos]);
	let unstableN = $state(first.unstableN);
	let short = $state(rows(first.short));
	let en = $state(first.en ?? '');
	let misspellings = $state(first.misspellings.map((s) => ({ ...s })));
	let misspelling = $state({ bichig: '', roman: '' });
	let seen = $state(untrack(() => evidence));
	let note = $state(untrack(() => comment));
	let reason = $state(untrack(() => direct?.reason ?? ''));

	/** Until it is said what a name is of, and for a person's, it has no abbreviation or English. */
	const more = $derived(what === 'word' || (names !== undefined && names !== 'person'));

	// What is not asked of a name, and of a person's, stays as an entry that is one has it.
	const kept = (is: (entry: Proposal) => boolean) =>
		untrack(() => (base && is(base) ? formOf(base) : emptyForm()));
	const asName = kept((entry) => entry.kind === 'name');
	const asPerson = kept((entry) => entry.names?.[0] === 'person');
	/** What it is: a phrase as soon as it is written as several words. */
	const kindNow = $derived(
		kindOf(
			kind,
			cyrillic.map((row) => row.text)
		)
	);

	const written = $derived<WordForm>({
		bichig,
		roman,
		cyrillic: cyrillic.map((row) => row.text),
		short: more ? short.map((row) => row.text) : asPerson.short,
		en: more ? en : asPerson.en,
		kind: what === 'name' ? 'name' : kindNow,
		pos: what === 'name' ? [] : pos,
		names: what === 'name' ? (names ?? '') : wordly,
		misspellings: [...misspellings, misspelling],
		unstableN: what === 'name' ? asName.unstableN : unstableN
	});
	const proposal = $derived(proposalFrom(written, base));

	$effect(() => onchange?.(proposal));

	/** A name is written with a capital, which an ordinary word was not. */
	function named(now: 'word' | 'name') {
		if (now === 'word') return;
		for (const row of cyrillic) {
			row.text = row.text.charAt(0).toLocaleUpperCase('mn') + row.text.slice(1);
		}
	}

	// What the page itself sees is missing: said once it has been asked to go, until it is there.
	const missing = $derived<FieldErrors>({
		...(what === 'name' && names === undefined ? { names: 'choose' as const } : {}),
		...(bichig !== '' && !bichigValid ? { bichig: 'draft' as const } : {})
	});
	let asked = $state(false);

	// What a field was refused for is said until something else is put in it.
	const fields = $derived<Record<string, unknown>>({
		...written,
		evidence: seen,
		comment: note,
		words: reason
	});
	const refused = $derived({ errors, of: untrack(() => $state.snapshot(fields)) });
	const stands = ([field]: [string, unknown]) =>
		JSON.stringify(fields[field]) === JSON.stringify(refused.of[field]);
	const wrong = $derived<FieldErrors>({
		...Object.fromEntries(Object.entries(refused.errors).filter(stands)),
		...(asked ? missing : {})
	});
	const err = (field: keyof FieldErrors) => errorText(wrong[field]);
	/** A word has no field of what it names for the error of one that was a name. */
	const top = $derived(
		err('form') ?? (what === 'word' && wordly === '' ? err('names') : undefined)
	);

	function complete(): boolean {
		asked = true;
		return Object.keys(missing).length === 0;
	}

	const folded = untrack(
		() =>
			misspellings.length > 0 ||
			(what === 'word' && (first.short?.length || first.en || wordly)) ||
			errors.misspellings ||
			errors.short ||
			errors.en
	);

	const nothing = { value: '' as const, label: m.ed_namesNone };
	/** A new word is made in steps; of an entry, any part may be what is wrong. */
	const step = $derived((n: number) => (base ? undefined : n));
</script>

{#snippet others()}
	<TextRows
		label={m.ed_fieldShort}
		name="short"
		bind:rows={short}
		add={m.ed_addShort}
		hint={say(m.ed_shortHint, { example: 'УИХ' })}
		error={err('short')}
	/>
	<TextField
		label={m.ed_fieldEn}
		name="en"
		bind:value={en}
		lang="en"
		autocomplete="off"
		hint={what === 'word' ? m.ed_enHint : undefined}
		error={err('en')}
	/>
{/snippet}

<form
	method="POST"
	{action}
	novalidate={js}
	class={[vertical ? 'v' : 'h']}
	use:enhance={sent({
		before: complete,
		// Somebody else has changed the entry: it is shown as it is now, for the next sending.
		after: async ({ result }) => {
			if (result.type !== 'failure') return;
			const { errors: said } = result.data as { errors?: FieldErrors };
			if (said?.form === 'stale') await refreshAll();
		}
	})}
>
	{#if top}<Notice tone="error" text={top} />{/if}
	{#if direct}<input type="hidden" name="version" value={direct.version} />{/if}

	<Panels>
		<Panel title={m.ed_partSpelling} step={step(1)} {level} class="spelled">
			<div class="fields">
				<div class="cyrillic">
					<div class="what">
						<Segments
							label={m.ed_wordOrName}
							options={[
								{ value: 'word', label: m.ed_aWord },
								{ value: 'name', label: m.ed_aName }
							]}
							bind:value={what}
							onchange={named}
						/>
					</div>
					<TextRows
						label={m.ed_fieldCyrillic}
						name="cyrillic"
						bind:rows={cyrillic}
						add={m.ed_addCyrillic}
						ordered
						hint={m.ed_cyrillicHint}
						error={err('cyrillic')}
					/>
				</div>
				<SpellingInput
					bind:value={bichig}
					bind:roman
					bind:valid={bichigValid}
					name="bichig"
					romanName="roman"
					label={m.ed_fieldBichig}
					{draft}
					cyrillic={cyrillic[0]?.text ?? ''}
					error={err('bichig')}
					level={level === 2 ? 3 : 4}
					large
				/>
				{@render found?.()}
			</div>
		</Panel>

		<Panel title={m.ed_partAbout} step={step(2)} {level} class="about">
			<div class="fields said">
				{#if what === 'name'}
					<Select
						label={m.ed_fieldNames}
						name="names"
						options={[]}
						groups={namedThings()}
						bind:value={names}
						error={err('names')}
					/>
					<input type="hidden" name="kind" value="name" />
					{#if written.unstableN}<input type="hidden" name="unstableN" value="1" />{/if}
					{#if more}{@render others()}{/if}
				{:else}
					{#if !js}
						<noscript>
							<Select
								label={m.ed_fieldNames}
								name="names"
								options={[nothing, ...wordlyThings()]}
								groups={namedThings()}
								value={wordly}
							/>
						</noscript>
					{/if}
					<Select
						label={m.ed_fieldKind}
						name="kind"
						options={wordKinds()}
						value={kindNow}
						onchange={(picked: Kind) => (kind = picked)}
						error={err('kind')}
					/>
					{#if kindNow !== 'proverb'}
						<div class="poses"><PosFields bind:value={pos} error={err('pos')} /></div>
					{/if}
					<Checkbox
						label={m.ed_fieldUnstableN}
						name="unstableN"
						value="1"
						hint={m.ed_unstableNHint}
						bind:checked={unstableN}
					/>
				{/if}
				{#if !more}
					{#each written.short as abbreviation (abbreviation)}
						<input type="hidden" name="short" value={abbreviation} />
					{/each}
					<input type="hidden" name="en" value={written.en} />
				{/if}

				<Fold title={what === 'word' ? m.ed_fewHave : m.ed_fieldMisspellings} open={!!folded}>
					<div class="fields">
						{#if what === 'word'}
							{@render others()}
							{#if js}
								<Select
									label={m.ed_fieldWordly}
									name="names"
									options={[nothing, ...wordlyThings()]}
									bind:value={wordly}
									error={err('names')}
								/>
							{/if}
						{/if}
						<MisspellingRows
							bind:list={misspellings}
							bind:typed={misspelling}
							error={err('misspellings')}
						/>
					</div>
				</Fold>
			</div>
		</Panel>

		{#snippet beside()}
			<Panel title={base ? m.ed_preview : m.ed_fieldEvidence} step={step(3)} {level}>
				<div class="fields given">
					{#if base}<DiffView diff={diffProposal(base, proposal)} />{/if}
					{#if direct}
						<TextArea
							label={m.admin_reason}
							name="reason"
							bind:value={reason}
							hint={m.admin_reasonHint}
							error={err('words')}
							required
							rows={2}
							maxlength={1000}
						/>
						<Checkbox
							label={m.admin_fieldConfirm}
							hint={m.admin_fieldConfirmHint}
							name="confirm"
							checked={direct.confirm}
						/>
					{:else}
						<TextArea
							label={m.ed_fieldEvidence}
							name="evidence"
							bind:value={seen}
							hint={m.ed_evidenceHint}
							error={err('evidence')}
							titled={!base}
							required
							rows={3}
							maxlength={2000}
						/>
						<Fold title={m.ed_wordsAdd} open={comment !== '' || !!errors.comment}>
							<TextArea
								label={m.ed_fieldComment}
								name="comment"
								bind:value={note}
								hint={m.ed_commentHint}
								error={err('comment')}
								rows={3}
								maxlength={2000}
							/>
						</Fold>
					{/if}
					<Button label={submit} type="submit" variant="primary" disabled={direct?.locked} />
				</div>
			</Panel>
		{/snippet}
	</Panels>
</form>

<style>
	form,
	.fields,
	.cyrillic {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		min-width: 0;
	}

	/* A field in it may be laid out by the width its panel has. */
	.fields {
		container-type: inline-size;
	}

	.cyrillic {
		gap: 1rem;
	}

	.poses {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 64rem) {
		.h .poses {
			grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		}
	}

	.v :global(.spelled) {
		--basis: 28rem;
		--share: 2;
	}

	.v :global(.about) {
		--basis: 17rem;
		--share: 2;
	}

	.v .what {
		--down: 11rem;
	}

	/* What is short stands beside the next, as far as there is room. */
	.v .cyrillic,
	.v .said,
	.v .given,
	.v .poses {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem;
	}

	.v .cyrillic > :global(.field) {
		flex: 1 1 14rem;
	}

	.v :global(.about) {
		--down: 11rem;
	}

	.v :global(.about .fold[open]) {
		flex-basis: 100%;
	}

	/* What is written here is long: it has the width, and the way to send it is at the right end. */
	.v .given {
		--down: 11rem;
		--field: 11rem;
		--under: 8rem;
	}

	.v .given > :global(.field) {
		flex: 1 1 13rem;
	}

	.v .given > :global(:is(.lines, .fold[open])) {
		flex: 1 0 100%;
	}

	.v .given > :global(.button) {
		align-self: flex-end;
		margin-left: auto;
	}

	@media (scripting: none) {
		.what {
			display: none;
		}
	}
</style>
