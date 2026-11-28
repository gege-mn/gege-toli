<script lang="ts">
	// One bichig spelling in a form. With JavaScript it is ScriptInput, which posts the script
	// under `name`; without it, ScriptInput cannot work, so the page has a plain romanization
	// field under `romanName`, which the server reads and checks. ScriptInput lies across in
	// both modes, with Cyrillic words on the bichig site, as fields for typing do.
	import { onMount } from 'svelte';
	import type { ScriptInputLabels } from '#lib/bichig/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isVertical } from '#lib/shell/locale.ts';
	import ScriptInput from '#lib/ui/ScriptInput.svelte';
	import { lintLocale, scriptInputLabels } from '#lib/ui/script-labels.ts';
	import TextField from '#lib/ui/TextField.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';

	type Props = {
		/** The script; bindable. */
		value?: string;
		/** Its romanization, as typed or as ScriptInput gives it; bindable. */
		roman?: string;
		/** ScriptInput's verdict: non-empty, no error, not an unconfirmed draft; bindable. */
		valid?: boolean;
		name: string;
		romanName: string;
		label: Label;
		/** The legend ScriptInput shows. */
		legend?: string;
		draft?: boolean;
		/** What "Draft from Cyrillic" starts from. */
		cyrillic?: string;
		error?: Label;
		optional?: boolean;
		/** The level of ScriptInput's headings: under the page's h1 by default. */
		level?: 2 | 3 | 4;
	};

	let {
		value = $bindable(''),
		roman = $bindable(''),
		valid = $bindable(false),
		name,
		romanName,
		label,
		legend,
		draft = false,
		cyrillic = '',
		error,
		optional = false,
		level = 2
	}: Props = $props();

	let js = $state(false);
	onMount(() => (js = true));

	// The legend is spoken Cyrillic; the bichig site keeps ScriptInput's own bichig legend.
	const vertical = isVertical();
	const labels = $derived<Partial<ScriptInputLabels>>({
		...scriptInputLabels(),
		...(legend && !vertical ? { label: legend } : {})
	});
</script>

{#if js}
	<div class="spelling" lang={getLocale() === 'en' ? undefined : 'mn-Cyrl'}>
		<ScriptInput
			bind:value
			bind:valid
			bind:roman
			{name}
			{draft}
			{cyrillic}
			{labels}
			{level}
			lintLocale={lintLocale()}
		/>
		{#if error}<p class="error" role="alert">{spoken(error)}</p>{/if}
	</div>
{:else}
	<TextField
		{label}
		name={romanName}
		value={roman}
		hint={m.ed_romanHint}
		{error}
		{optional}
		lang="mn-Latn"
		autocomplete="off"
		autocapitalize="off"
		spellcheck="false"
	/>
{/if}

<style>
	.spelling {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		width: min(34rem, 100%);
		max-height: 100%;
		overflow-y: auto;
		writing-mode: horizontal-tb;
	}

	.error {
		margin: 0;
		color: var(--color-danger);
		font-size: 0.875rem;
	}
</style>
