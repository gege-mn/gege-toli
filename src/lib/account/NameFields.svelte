<script lang="ts">
	// The fields of a person's name, for the setup and the account page. Each part is asked in
	// Cyrillic and Latin, which may be left empty, and in bichig, which is required and can be
	// written from that Cyrillic with one press. The given name and the father's stand open; the
	// middle and the family name, which few write, are folded. Under them, the name as it will be
	// shown.
	import type { NamePart } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import ScriptInput from '#lib/ui/ScriptInput.svelte';
	import { lintLocale as scriptLintLocale } from '#lib/ui/script-labels.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import {
		fieldError,
		fullIn,
		missingPart,
		nameInputLabels,
		PART_LABEL,
		SCRIPT_LABEL,
		type NameError,
		type NameValues
	} from './name.ts';
	import OwnName from './OwnName.svelte';

	type Props = {
		values: NameValues;
		errors?: readonly NameError[];
		display: 'named' | 'numbered';
		/** The contributor's number, for the preview of a person shown by it. */
		number: number;
		/** The level of each part's heading and the preview's, one under the heading the fields are under. */
		level?: 2 | 3;
	};

	let { values, errors = [], display, number, level = 3 }: Props = $props();

	const id = $props.id();
	const vertical = isVertical();

	// The fields start again from what the server last said: the stored name,
	// or what was sent and refused.
	const fields = $derived.by(() => {
		const state = $state({ ...values });
		return state;
	});

	const labels = nameInputLabels(m.account_inBichig);
	const lintLocale = scriptLintLocale();
	/** What the server refused, or, where it said the parts differ, the part that is missing. */
	const error = (field: keyof NameValues) =>
		fieldError(errors, field) ??
		(errors.some((e) => e.code === 'parts-differ') ? missingPart(fields, field) : undefined);
	const inUse = (name: NamePart) =>
		(['bichig', 'cyrillic', 'latin'] as const).some(
			(s) => values[`${s}.${name}`] !== '' || !!fieldError(errors, `${s}.${name}`)
		);
</script>

{#snippet text(script: 'cyrillic' | 'latin', name: NamePart)}
	<TextField
		label={SCRIPT_LABEL[script]}
		name="{script}.{name}"
		bind:value={fields[`${script}.${name}`]}
		error={error(`${script}.${name}`)}
		lang={script === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn'}
		autocomplete="off"
		autocapitalize="words"
		spellcheck="false"
		maxlength={80}
	/>
{/snippet}

{#snippet part(name: NamePart)}
	<div class="fields" role="group" aria-labelledby="{id}-{name}">
		{#if name === 'father'}<p class="hint"><Text of={m.account_fatherOrFamily} /></p>{/if}
		<div class="across">
			{@render text('cyrillic', name)}
			{@render text('latin', name)}
		</div>
		<ScriptInput
			bind:value={fields[`bichig.${name}`]}
			name="bichig.{name}"
			romanName="bichig.{name}.roman"
			cyrillic={fields[`cyrillic.${name}`]}
			error={error(`bichig.${name}`)}
			{labels}
			{lintLocale}
			level={level === 2 ? 3 : 4}
		/>
	</div>
{/snippet}

{#snippet heading(at: string, label: (typeof PART_LABEL)[NamePart])}
	<svelte:element this={`h${level}`} id="{id}-{at}"><Text of={label} /></svelte:element>
{/snippet}

<div class={['names', vertical ? 'v' : 'h']}>
	<p class="hint"><Text of={m.account_nameRule} /></p>

	{#each ['given', 'father'] as const as name (name)}
		<div class="part">
			{@render heading(name, PART_LABEL[name])}
			{@render part(name)}
		</div>
	{/each}

	<div class="few">
		{#each ['family', 'middle'] as const as name (name)}
			<Fold title={PART_LABEL[name]} {level} id="{id}-{name}" open={inUse(name)}>
				{@render part(name)}
			</Fold>
		{/each}
	</div>

	<!-- Not a live region: it would be read out again at every key typed. -->
	<section class="part preview" aria-labelledby="{id}-preview">
		{@render heading('preview', m.account_preview)}
		{#if display === 'numbered'}
			<p class="number"><Figure of={sayNumbered(number)} /></p>
		{:else if fullIn(fields, 'bichig') === ''}
			<p class="hint"><Text of={m.account_previewEmpty} /></p>
		{:else}
			<OwnName values={fields} />
		{/if}
	</section>
</div>

<style>
	.names {
		display: grid;
		gap: 2rem;
	}

	h2,
	h3,
	p {
		margin: 0;
	}

	h2,
	h3 {
		--weight: var(--bold);
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	h3 {
		font-size: 1.1875rem;
	}

	.hint {
		color: var(--color-dim);
		line-height: 1.45;
		text-wrap: pretty;
	}

	.part {
		display: grid;
		gap: 1rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	.fields {
		display: grid;
		gap: 1.25rem;
		min-width: 0;
	}

	.across {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem 1.25rem;
	}

	/* Side by side, until one is open. */
	.few {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--color-hairline);
	}

	.few > :global([open]) {
		flex-basis: 100%;
	}

	.number {
		font-size: 1.5rem;
		line-height: 1.3;
	}

	/* The part's name down its left, and its fields at the right. */
	.v .part {
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1.25rem;
	}

	/* The tails of the letters reach a little left of their column. */
	.v :is(.part, .few) {
		margin-left: -0.375rem;
		padding-left: 0.375rem;
	}

	.v :is(h2, h3) :global(.mongol) {
		--leading: 1.25;
	}

	.v .hint {
		--down: 9rem;
		font-size: 1.0625rem;
	}

	.v .hint :global(.mongol) {
		--leading: 1.4;
	}

	@media (width < 48rem) {
		.across {
			grid-template-columns: minmax(0, 1fr);
		}

		.v .part {
			gap: 0.875rem;
		}
	}
</style>
