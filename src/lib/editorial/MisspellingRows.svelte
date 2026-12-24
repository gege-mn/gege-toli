<script lang="ts">
	// The misspellings of a word: a field for one, which posts whether or not another is begun
	// after it, and under it those the word has already, each to be taken out.
	import { m } from '#lib/paraglide/messages.js';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import Act from '#lib/ui/Act.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { Spelling as Written } from './form.ts';
	import SpellingInput from './SpellingInput.svelte';

	type Props = {
		list: Written[];
		/** The one in the field. */
		typed: Written;
		error?: Label;
	};

	let { list = $bindable(), typed = $bindable(), error }: Props = $props();

	let valid = $state(false);

	function another() {
		if (!valid) return;
		if (!list.some((s) => s.bichig === typed.bichig)) list.push(typed);
		typed = { bichig: '', roman: '' };
	}
</script>

<div class="misspellings">
	<!-- The server reads both names, so the romanization posts only while it gives no script. -->
	<SpellingInput
		bind:value={typed.bichig}
		bind:roman={typed.roman}
		bind:valid
		name="misspelling"
		romanName={typed.bichig === '' ? 'misspellingRoman' : undefined}
		label={m.ed_fieldMisspellings}
		{error}
		onenter={another}
	/>
	<p><Text of={m.ed_misspellingsHint} /></p>
	<div class="another"><Act label={m.ed_addMisspelling} disabled={!valid} onclick={another} /></div>
	{#if list.length > 0}
		<ul>
			{#each list as spelling, i (spelling.bichig)}
				<li>
					<input type="hidden" name="misspelling" value={spelling.bichig} />
					<span class="vh" lang="mn-Latn">{spelling.roman}</span>
					<span class="script" aria-hidden="true"><Spelling text={spelling.bichig} /></span>
					<Button
						label={m.ed_remove}
						icon="close"
						iconOnly
						size="sm"
						variant="quiet"
						onclick={() => list.splice(i, 1)}
					/>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.misspellings {
		display: grid;
		gap: 0.5rem;
	}

	p {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	p :global(.mongol) {
		--leading: 1.4;
		--down: 7.5rem;
		font-size: 1.0625rem;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: flex-start;
	}

	.script {
		--max: 1.75rem;
		--room: 9rem;
	}

	@media (scripting: none) {
		.another,
		li > :global(.button) {
			display: none;
		}
	}
</style>
