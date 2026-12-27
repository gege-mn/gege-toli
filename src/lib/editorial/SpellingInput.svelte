<script lang="ts">
	// One bichig spelling in the form of a suggestion: ScriptInput in the page's language, under
	// what the form calls it. Without JavaScript it posts the romanization, under `romanName`.
	import { lintLocale, scriptInputLabels } from '#lib/ui/script-labels.ts';
	import ScriptInput from '#lib/ui/ScriptInput.svelte';
	import { shown, spoken, type Label } from '#lib/ui/words.ts';

	type Props = {
		value?: string;
		roman?: string;
		/** Something is written, nothing is wrong with it, and no draft waits to be confirmed. */
		valid?: boolean;
		name: string;
		romanName?: string;
		label: Label;
		/** Offer to write it from Cyrillic. */
		draft?: boolean;
		cyrillic?: string;
		error?: Label;
		/** The level of the headings under its details, one under the heading it is under. */
		level?: 2 | 3 | 4;
		/** The word the form is about, larger. */
		large?: boolean;
		onenter?: () => void;
	};

	let {
		value = $bindable(''),
		roman = $bindable(''),
		valid = $bindable(false),
		name,
		romanName,
		label,
		draft = false,
		cyrillic = '',
		error,
		level = 2,
		large = false,
		onenter
	}: Props = $props();

	const labels = $derived.by(() => {
		const words = scriptInputLabels();
		return { ...words, label: shown(label), twin: { ...words.twin, label: spoken(label) } };
	});
</script>

<ScriptInput
	bind:value
	bind:roman
	bind:valid
	{name}
	{romanName}
	{draft}
	{cyrillic}
	{error}
	{onenter}
	{labels}
	{level}
	{large}
	lintLocale={lintLocale()}
/>
