<script lang="ts">
	// The fields of a person's name, for the setup and the account page. Each
	// part (given, middle, father's, family) is asked in the order people
	// know it: in Cyrillic first, which may be left empty, then in bichig,
	// which is required and can be written from that Cyrillic with one press,
	// then in Latin letters. Beside them, the name as it will be shown. Across
	// the parts stack down; on the bichig site each part stands along the
	// canvas, its name a column and its fields after it.
	import { NAME_PARTS, type NamePart } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import ScriptInput from '#lib/ui/ScriptInput.svelte';
	import { lintLocale as scriptLintLocale } from '#lib/ui/script-labels.ts';
	import Text from '#lib/ui/Text.svelte';
	import { reach } from '#lib/ui/reach.ts';
	import TextField from '#lib/ui/TextField.svelte';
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
	const shownBichig = $derived(fullIn(fields, 'bichig'));
	const shownCyrillic = $derived(fullIn(fields, 'cyrillic'));
	const shownLatin = $derived(fullIn(fields, 'latin'));
	/** What the server refused, or, where it said the parts differ, the part that is missing. */
	const error = (field: keyof NameValues) =>
		fieldError(errors, field) ??
		(errors.some((e) => e.code === 'parts-differ') ? missingPart(fields, field) : undefined);
	const middleOpen = $derived(
		(['bichig', 'cyrillic', 'latin'] as const).some(
			(s) => values[`${s}.middle`] !== '' || !!fieldError(errors, `${s}.middle`)
		)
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
		optional
		class="text-field"
	/>
{/snippet}

{#snippet part(name: NamePart)}
	{@const bichigError = error(`bichig.${name}`)}
	<div class={['part', vertical && 'upright']} role="group" aria-labelledby="{id}-{name}">
		<div class="part-head">
			<svelte:element this={`h${level}`} id="{id}-{name}" class="part-name">
				<Text of={PART_LABEL[name]} />
				{#if name === 'middle'}<Text of={m.optional} class="optional" />{/if}
			</svelte:element>
			{#if name === 'father'}
				<p class="part-hint"><Text of={m.account_fatherOrFamily} /></p>
			{/if}
		</div>
		<div class="fields fields-down" {@attach reach}>
			{@render text('cyrillic', name)}
			<div
				class={['bichig-field', bichigError && 'invalid']}
				data-wrong={bichigError ? '' : undefined}
				data-scrolls
			>
				<ScriptInput
					bind:value={fields[`bichig.${name}`]}
					name="bichig.{name}"
					romanName="bichig.{name}.roman"
					cyrillic={fields[`cyrillic.${name}`]}
					{labels}
					{lintLocale}
					level={level === 2 ? 3 : 4}
				/>
				{#if bichigError}
					<p class="error" role="alert">
						<Icon name="error" size={16} />
						<Text of={bichigError} />
					</p>
				{/if}
			</div>
			{@render text('latin', name)}
		</div>
	</div>
{/snippet}

<div class={['name-fields', vertical ? 'v' : 'h']}>
	{#each NAME_PARTS as name (name)}
		{#if name === 'middle'}
			<details class="middle" open={middleOpen}>
				<summary class="add">
					<Icon name="plus" size={16} />
					<Text of={m.account_addMiddle} />
				</summary>
				{@render part(name)}
			</details>
		{:else}
			{@render part(name)}
		{/if}
	{/each}

	<!-- Not a live region: it would be read out again at every key typed. -->
	<section class="preview" aria-labelledby="{id}-preview">
		<svelte:element this={`h${level}`} id="{id}-preview" class="preview-title">
			<Text of={m.account_preview} />
		</svelte:element>
		{#if display === 'numbered'}
			<p class="number">
				<span class="figure"><Figure of={sayNumbered(number)} /></span>
			</p>
		{:else if shownBichig === ''}
			<p class="empty"><Text of={m.account_previewEmpty} /></p>
		{:else}
			<Bichig text={shownBichig} twin={shownCyrillic || undefined} size="lg" class="art" />
			<!-- The Cyrillic is already the script's twin for screen readers. -->
			{#if shownCyrillic || shownLatin}
				<div class="captions">
					{#if shownCyrillic}<p class="across" lang="mn-Cyrl" aria-hidden="true">
							{shownCyrillic}
						</p>{/if}
					{#if shownLatin}<p class="across" lang="mn-Latn">{shownLatin}</p>{/if}
				</div>
			{/if}
		{/if}
	</section>
</div>

<style>
	.name-fields {
		display: flex;
		gap: 1.5rem;
	}

	.part {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		min-width: 0;
	}

	.part-head {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.part-name {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0;
		font-size: 1.125rem;
		font-weight: 600;
	}

	.part-name :global(.optional) {
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 400;
	}

	.part-hint {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.875rem;
		line-height: 1.45;
	}

	.fields {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
	}

	.bichig-field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		min-width: 0;
	}

	.bichig-field.invalid :global(.card) {
		border-color: var(--color-danger);
	}

	.error {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
		margin: 0;
		color: var(--color-danger);
		font-size: 0.875rem;
	}

	.add {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px dashed var(--color-edge);
		border-radius: 0.875rem;
		color: var(--color-acc);
		font-weight: 500;
		cursor: pointer;
		list-style: none;
	}

	.add:hover {
		border-color: var(--color-acc);
	}

	.add::-webkit-details-marker {
		display: none;
	}

	.middle[open] > .add {
		display: none;
	}

	.preview {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 1.25rem;
		border: 1px dashed var(--color-edge);
		border-radius: 1.25rem;
	}

	.preview-title {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 500;
	}

	.preview p {
		margin: 0;
	}

	.preview :global(.art) {
		max-height: 14rem;
		color: var(--color-ink);
	}

	.captions {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
	}

	.across {
		font-size: 1.0625rem;
	}

	.across[lang='mn-Latn'] {
		color: var(--color-dim);
	}

	.number {
		font-size: 1.75rem;
		font-weight: 300;
	}

	.empty {
		color: var(--color-dim);
	}

	/* ---------- across: down the page, a line between the parts; the page
	   may hold them in a card, so they are not cards themselves ---------- */

	.h {
		flex-direction: column;
	}

	.h .part {
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	/* ---------- in columns: each part along the canvas ---------- */

	.v {
		flex-direction: row;
		align-items: stretch;
		height: 100%;
	}

	/* Along the canvas nothing gives up its width: the canvas scrolls instead. */
	.v > *,
	.upright > *,
	.upright .fields > *,
	.upright .bichig-field > * {
		flex-shrink: 0;
	}

	.v .middle {
		display: flex;
		height: 100%;
	}

	.v .middle[open] {
		display: contents;
	}

	.v .add {
		flex-direction: column;
		align-self: flex-start;
		padding: 1rem 0;
		width: 2.75rem;
	}

	.upright {
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		height: 100%;
		padding-right: 1.5rem;
		border-right: 1px solid var(--color-hairline);
	}

	.upright .part-head {
		flex-direction: row;
		gap: 0.5rem;
		max-height: 100%;
	}

	.upright .part-name,
	.upright .part-hint {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
		margin: 0;
		font-size: 1.375rem;
		font-weight: 400;
	}

	.upright .part-hint {
		font-size: 0.9375rem;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.upright .fields {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.upright .bichig-field {
		flex-direction: row;
		height: 100%;
	}

	.upright .error {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
	}

	/* A tall window: a part's fields stand one over another beside its name. */
	@media (height >= 40rem) {
		.upright .fields {
			--form-room: calc(var(--fields-room, var(--room)) - 12.5rem);
			flex-flow: row wrap;
			gap: 0.75rem;
			height: var(--fields-room, var(--room));
		}

		.upright .bichig-field {
			height: auto;
		}
	}

	.v .preview {
		flex-direction: row;
		max-height: 100%;
	}

	.v .preview-title {
		font-size: 1.0625rem;
		font-weight: 400;
	}

	.v .preview :global(.art) {
		max-height: 100%;
	}

	.v .captions {
		flex-direction: row;
		max-height: 100%;
	}

	.v .across {
		max-height: 100%;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}
</style>
