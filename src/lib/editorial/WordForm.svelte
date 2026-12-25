<script lang="ts">
	// The form of a suggestion, in the order a person thinks of a word: whether it is a word or a
	// name, its Cyrillic spellings (the headword first), its bichig (for a new word, from the first
	// Cyrillic if wanted), then only what such a word has, with what few have under one line; where
	// it was seen written; and, of an entry, what the form changes. It posts without JavaScript
	// too: the bichig is then typed as romanization, and the lists have spare fields.
	import type { Snippet } from 'svelte';
	import { onMount, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import Fold from '#lib/ui/Fold.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Notice from '#lib/ui/Notice.svelte';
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
		/** Offer to write the bichig from Cyrillic (a new word). */
		draft?: boolean;
		submit: Label;
		/** The form's action, such as `?/send`; the page's default when absent. */
		action?: string;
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
		draft = false,
		submit,
		action,
		onchange,
		found
	}: Props = $props();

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
	const fields = $derived<Record<string, unknown>>({ ...written, evidence: seen, comment: note });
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

<form method="POST" {action} novalidate={js} use:enhance={sent({ before: complete })}>
	{#if top}<Notice tone="error" text={top} />{/if}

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
	{:else if !js}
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

	<TextRows
		label={m.ed_fieldCyrillic}
		name="cyrillic"
		bind:rows={cyrillic}
		add={m.ed_addCyrillic}
		ordered
		hint={m.ed_cyrillicHint}
		error={err('cyrillic')}
	/>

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
	/>
	{@render found?.()}

	{#if what === 'word'}
		<Select
			label={m.ed_fieldKind}
			name="kind"
			options={wordKinds()}
			value={kindNow}
			onchange={(picked: Kind) => (kind = picked)}
			error={err('kind')}
		/>
		{#if kindNow !== 'proverb'}<PosFields bind:value={pos} error={err('pos')} />{/if}
		<Checkbox
			label={m.ed_fieldUnstableN}
			name="unstableN"
			value="1"
			hint={m.ed_unstableNHint}
			bind:checked={unstableN}
		/>
	{:else if more}
		{@render others()}
	{/if}
	{#if !more}
		{#each written.short as abbreviation (abbreviation)}
			<input type="hidden" name="short" value={abbreviation} />
		{/each}
		<input type="hidden" name="en" value={written.en} />
	{/if}

	<Fold title={what === 'word' ? m.ed_fewHave : m.ed_fieldMisspellings} open={!!folded}>
		<div class="few">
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

	<TextArea
		label={m.ed_fieldEvidence}
		name="evidence"
		bind:value={seen}
		hint={m.ed_evidenceHint}
		error={err('evidence')}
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

	{#if base}<DiffView diff={diffProposal(base, proposal)} title={m.ed_preview} />{/if}

	<div class="send"><Button label={submit} type="submit" variant="primary" /></div>
</form>

<style>
	form,
	.few {
		display: grid;
		gap: 1.75rem;
		min-width: 0;
	}

	.what {
		--down: 11rem;
	}

	@media (scripting: none) {
		.what {
			display: none;
		}
	}
</style>
