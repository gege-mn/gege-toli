<script lang="ts">
	// An editor's own change to an entry's words, in the order of a suggestion's form:
	// what it is the name of, its spellings, then only what such an entry has, with what few have
	// under one line. A list is typed one a line, so the form is whole without JavaScript too.
	import { untrack } from 'svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import { parseRoman } from '#lib/bichig/roman.ts';
	import { namedThings, wordKinds, wordlyThings } from '#lib/editorial/choices.ts';
	import { isNames, isPos, kindOf, POS_FIELDS } from '#lib/editorial/form.ts';
	import PosFields from '#lib/editorial/PosFields.svelte';
	import SpellingInput from '#lib/editorial/SpellingInput.svelte';
	import { isWordly } from '#lib/names.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Select from '#lib/ui/Select.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { Kind, Names, Pos } from '#lib/words.ts';
	import Refusal from './Refusal.svelte';

	type Props = {
		/** The fields as the entry has them, or as they were typed before a refusal. */
		values: Record<string, string>;
		/** The version of the entry looked at. */
		version: number;
		failure?: { code: string; problems: string[] } | null;
		submit: Label;
		disabled?: boolean;
		/** The id of its heading. */
		labelledby: string;
	};

	let { values, version, failure = null, submit, disabled = false, labelledby }: Props = $props();

	const start = untrack(() => values);
	const spelled = parseRoman(start.roman);
	let names = $state<Names | ''>(isNames(start.names) ? start.names : '');
	// What stands elsewhere or nowhere once it names something else keeps what is typed in it.
	let short = $state(start.short);
	let en = $state(start.en);
	let cyrillic = $state(start.cyrillic);
	let kind = $state((start.kind === 'name' ? 'word' : start.kind) as Kind);
	let pos = $state<Pos[]>(POS_FIELDS.map((name) => start[name]).filter(isPos));
	let unstableN = $state(start.unstableN === 'on');
	const proper = $derived(names !== '' && !isWordly(names));
	const kindNow = $derived(kindOf(kind, cyrillic.split('\n')));
	// A word made a name is not asked of its н, and a name keeps what it has.
	const wasName = start.kind === 'name';
	const few = (wasName ? [start.misspellings] : [start.short, start.en, start.misspellings]).some(
		Boolean
	);

	/** All of a list in sight. */
	const rows = (list = '') => Math.max(2, list.split('\n').length);
</script>

{#snippet others()}
	<TextArea
		label={m.ed_fieldShort}
		hint={m.admin_fieldShortHint}
		name="short"
		bind:value={short}
		rows={rows(start.short)}
		lang="mn-Cyrl"
	/>
	<TextField
		label={m.ed_fieldEn}
		hint={proper ? undefined : m.ed_enHint}
		name="en"
		bind:value={en}
		lang="en"
		autocomplete="off"
	/>
{/snippet}

<form method="POST" action="?/edit" aria-labelledby={labelledby}>
	{#if failure}<Refusal code={failure.code} problems={failure.problems} />{/if}
	<input type="hidden" name="version" value={version} />
	<Select
		label={m.ed_fieldNames}
		name="names"
		options={[{ value: '', label: m.ed_namesNone }, ...wordlyThings()]}
		groups={namedThings()}
		bind:value={names}
	/>
	<TextArea
		label={m.admin_fieldCyrillic}
		hint={m.admin_fieldCyrillicHint}
		name="cyrillic"
		bind:value={cyrillic}
		rows={rows(start.cyrillic)}
		required
		lang="mn-Cyrl"
	/>
	<!-- The server reads the romanization alone. -->
	<SpellingInput
		label={m.ed_fieldBichig}
		name="bichig"
		romanName="roman"
		value={spelled.ok ? spelled.script : ''}
		roman={start.roman}
		level={4}
	/>
	{#if !proper}
		<Select
			label={m.admin_fieldKind}
			name="kind"
			options={wordKinds()}
			value={kindNow}
			onchange={(picked: Kind) => (kind = picked)}
		/>
		{#if kindNow !== 'proverb'}<PosFields bind:value={pos} />{/if}
		<Checkbox
			label={m.admin_fieldUnstableN}
			hint={m.admin_fieldUnstableNHint}
			name="unstableN"
			bind:checked={unstableN}
		/>
	{:else}
		<input type="hidden" name="kind" value="name" />
		{#if wasName && start.unstableN}<input type="hidden" name="unstableN" value="on" />{/if}
		{#if names !== 'person'}{@render others()}{/if}
	{/if}
	<Fold title={proper ? m.admin_fieldMisspellings : m.ed_fewHave} open={few}>
		<div class="few">
			{#if !proper}{@render others()}{/if}
			<TextArea
				label={m.admin_fieldMisspellings}
				hint={m.admin_fieldMisspellingsHint}
				name="misspellings"
				value={start.misspellings}
				rows={rows(start.misspellings)}
				lang="mn-Latn"
			/>
		</div>
	</Fold>
	<Checkbox
		label={m.admin_fieldConfirm}
		hint={m.admin_fieldConfirmHint}
		name="confirm"
		checked={start.confirm === 'on'}
	/>
	<TextArea
		label={m.admin_reason}
		hint={m.admin_reasonHint}
		name="reason"
		value={start.reason ?? ''}
		rows={2}
		required
		maxlength={1000}
	/>
	<Button label={submit} type="submit" variant="primary" {disabled} />
</form>

<style>
	form,
	.few {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		max-width: 40rem;
	}

	form > :global(.button) {
		justify-self: start;
	}
</style>
