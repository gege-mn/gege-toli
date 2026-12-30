<script lang="ts">
	// What kind of word or use a sense is of, any number of them: boxes that look as the choices of
	// Segments do. Their words are the dictionary's own, Cyrillic and across in every language.
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Field from '#lib/ui/Field.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import { kindsFor } from './meaning.ts';

	type Props = {
		value: string[];
		name: string;
		error?: Label;
	};

	let { value = $bindable(), name, error }: Props = $props();

	// They keep the order they are first given in: they are posted in it.
	const kinds = untrack(() => kindsFor({ tags: value }));
</script>

<Field id={name} label={m.ed_fieldKind} {error} optional group>
	{#snippet children({ invalid }: { invalid: boolean })}
		<div class="kinds" lang="mn-Cyrl">
			{#each kinds as kind (kind)}
				<label>
					<input
						type="checkbox"
						{name}
						value={kind}
						bind:group={value}
						aria-invalid={invalid || undefined}
					/>
					{kind}
				</label>
			{/each}
		</div>
	{/snippet}
</Field>

<style>
	.kinds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
	}

	label {
		position: relative;
		isolation: isolate;
		padding-block: 0.375rem;
		border-bottom: 2px solid transparent;
		color: var(--color-dim);
		font-weight: 500;
	}

	label:hover {
		color: var(--color-acc);
	}

	label:has(:checked) {
		border-color: var(--color-acc);
		color: var(--color-ink);
	}

	/* The box lies over all of its word, and taller, for a finger; it is not drawn. */
	input {
		position: absolute;
		z-index: 1;
		inset: -0.25rem 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	label:has(:focus-visible) {
		outline: 2px solid var(--color-acc);
		outline-offset: 2px;
	}
</style>
