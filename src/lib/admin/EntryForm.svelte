<script lang="ts">
	// An editor's own change to an entry's words and status, in the order of a suggestion's form:
	// what it is the name of, its spellings, then only what such an entry has, with what few have
	// under one line. A list is typed one a line, so the form is whole without JavaScript too.
	import { untrack } from 'svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import { parseRoman } from '#lib/bichig/roman.ts';
	import { isNames } from '#lib/editorial/form.ts';
	import SpellingInput from '#lib/editorial/SpellingInput.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import { kindLabel, nameLabel, posLabel, statusLabel } from '#lib/ui/format.ts';
	import Select from '#lib/ui/Select.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import { KINDS, NAMES, POS, type Kind, type Names, type Pos } from '#lib/words.ts';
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

	const vertical = isVertical();
	const start = untrack(() => values);
	const spelled = parseRoman(start.roman);
	let names = $state<Names | ''>(isNames(start.names) ? start.names : '');
	// What stands elsewhere or nowhere once it names something else keeps what is typed in it.
	let short = $state(start.short);
	let en = $state(start.en);
	let kind = $state(start.kind as Kind);
	let pos = $state(start.pos as Pos | '');
	let unstableN = $state(start.unstableN === 'on');
	// A word made a name is asked neither, and a name keeps what it has.
	const asName = start.names ? start : { kind: 'stem', pos: '', unstableN: '' };
	const few = (
		start.names ? [start.misspellings] : [start.short, start.en, start.misspellings]
	).some(Boolean);

	/** All of a list in sight. */
	const rows = (list = '') => Math.max(2, list.split('\n').length);

	const things = [
		{ value: '' as const, label: m.ed_namesNone },
		...NAMES.map((n) => ({ value: n, label: nameLabel(n) }))
	];
	const kinds = KINDS.map((k) => ({ value: k, label: kindLabel(k) }));
	const poses = [
		{ value: '' as const, label: m.admin_posNone },
		...POS.map((p) => ({ value: p, label: posLabel(p) }))
	];
	const statuses = (['ruled', 'proposed', 'unreviewed'] as const).map((value) => ({
		value,
		label: statusLabel(value)
	}));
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
		hint={names === '' ? m.ed_enHint : undefined}
		name="en"
		bind:value={en}
		lang="en"
		autocomplete="off"
	/>
{/snippet}

<form method="POST" action="?/edit" aria-labelledby={labelledby}>
	{#if failure}<Refusal code={failure.code} problems={failure.problems} />{/if}
	<input type="hidden" name="version" value={version} />
	<Select label={m.ed_fieldNames} name="names" options={things} bind:value={names} />
	<TextArea
		label={m.admin_fieldCyrillic}
		hint={m.admin_fieldCyrillicHint}
		name="cyrillic"
		value={start.cyrillic}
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
	{#if names === ''}
		<div class={['pair', vertical && 'v']}>
			<Select label={m.admin_fieldKind} name="kind" options={kinds} bind:value={kind} />
			<Select label={m.admin_fieldPos} name="pos" options={poses} bind:value={pos} />
		</div>
		<Checkbox
			label={m.admin_fieldUnstableN}
			hint={m.admin_fieldUnstableNHint}
			name="unstableN"
			bind:checked={unstableN}
		/>
	{:else}
		<input type="hidden" name="kind" value={asName.kind} />
		<input type="hidden" name="pos" value={asName.pos} />
		{#if asName.unstableN}<input type="hidden" name="unstableN" value="on" />{/if}
		{#if names !== 'person'}{@render others()}{/if}
	{/if}
	<Fold title={names === '' ? m.ed_fewHave : m.admin_fieldMisspellings} open={few}>
		<div class="few">
			{#if names === ''}{@render others()}{/if}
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
	<Select
		label={m.admin_fieldStatus}
		name="status"
		options={statuses}
		value={start.status as (typeof statuses)[number]['value']}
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

	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: 1.5rem 1.25rem;
	}

	.pair.v {
		grid-template-columns: minmax(0, 1fr);
	}
</style>
