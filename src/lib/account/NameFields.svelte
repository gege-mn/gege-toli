<script lang="ts">
	// The fields of a person's name, for the setup and the account page: each
	// part (given, middle, father's, family) in bichig, typed or drafted in
	// ScriptInput, then in Cyrillic and Latin, which may be left empty; and
	// beside them the name as it will be shown. Across the parts stack down;
	// on the bichig site each part stands as a box of its own along the canvas,
	// its name a column beside fields that lie flat, as typed text does.
	import { NAME_PARTS, type NamePart } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import Gloss from '#lib/ui/Gloss.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import ScriptInput from '#lib/ui/ScriptInput.svelte';
	import { lintLocale as scriptLintLocale } from '#lib/ui/script-labels.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import {
		fieldError,
		fullIn,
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

	const labels = nameInputLabels(spoken(m.account_inBichig));
	const lintLocale = scriptLintLocale();
	const shownBichig = $derived(fullIn(fields, 'bichig'));
	const shownCyrillic = $derived(fullIn(fields, 'cyrillic'));
	const shownLatin = $derived(fullIn(fields, 'latin'));
	const error = (field: keyof NameValues) => fieldError(errors, field);
	const middleOpen = $derived(
		(['bichig', 'cyrillic', 'latin'] as const).some(
			(s) => fields[`${s}.middle`] !== '' || !!error(`${s}.middle`)
		)
	);
</script>

{#snippet part(name: NamePart)}
	{@const bichigError = error(`bichig.${name}`)}
	<div class={['part', vertical && 'upright']} role="group" aria-labelledby="{id}-{name}">
		<svelte:element this={`h${level}`} id="{id}-{name}" class="part-name">
			<Text of={PART_LABEL[name]} />
			{#if name === 'middle'}<Text of={m.optional} class="optional" />{/if}
		</svelte:element>
		{#if name === 'father'}
			<p class="part-hint"><Text of={m.account_fatherOrFamily} /></p>
		{/if}
		<div class="flat" data-scrolls>
			<div class={['bichig-field', bichigError && 'invalid']}>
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
			{#each ['cyrillic', 'latin'] as const as script (script)}
				<TextField
					label={SCRIPT_LABEL[script]}
					name="{script}.{name}"
					bind:value={fields[`${script}.${name}`]}
					error={error(`${script}.${name}`)}
					lang={script === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn'}
					autocomplete="off"
					spellcheck="false"
					maxlength={80}
					optional
				/>
			{/each}
		</div>
	</div>
{/snippet}

<div class={['name-fields', vertical ? 'v' : 'h']}>
	{#each NAME_PARTS as name (name)}
		{#if name === 'middle' && !vertical}
			<details class="middle" open={middleOpen}>
				<summary><Icon name="plus" size={16} /><Text of={m.account_addMiddle} /></summary>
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
				<span class="upright-number"><Figure of={sayNumbered(number)} /></span>
			</p>
		{:else if shownBichig === ''}
			<p class="empty"><Text of={m.account_previewEmpty} /></p>
		{:else}
			<Bichig text={shownBichig} twin={shownCyrillic || undefined} size="lg" class="art" />
			<!-- The Cyrillic is already the script's twin for screen readers. -->
			{#if shownCyrillic}<p class="across" lang="mn-Cyrl" aria-hidden="true">
					{shownCyrillic}
				</p>{/if}
			{#if shownLatin}<p class="across" lang="mn-Latn">{shownLatin}</p>{/if}
		{/if}
		{#if vertical}
			<!-- The decision is the person's own: their name, read as most read it. -->
			<Gloss of={m.account_preview} />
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
		gap: 0.75rem;
		min-width: 0;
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
		margin: -0.5rem 0 0;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.flat {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
	}

	.bichig-field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.bichig-field.invalid :global(.script-input) {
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

	.middle summary {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-weight: 500;
		cursor: pointer;
		list-style: none;
	}

	.middle summary::-webkit-details-marker {
		display: none;
	}

	.middle[open] summary {
		margin-bottom: 0.75rem;
	}

	.preview {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		padding: 1.25rem;
		border-radius: var(--radius-lg);
		background: var(--color-wash);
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
		max-height: 16rem;
		color: var(--color-acc);
	}

	.across {
		font-size: 1.0625rem;
	}

	.number {
		font-size: 1.75rem;
		font-weight: 300;
	}

	.empty {
		color: var(--color-dim);
	}

	/* Across: down the page. */
	.h {
		flex-direction: column;
	}

	/* In columns: each part a box along the canvas, its name standing first. */
	.v {
		flex-direction: row;
		align-items: stretch;
		height: 100%;
	}

	.upright {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.upright .part-name,
	.upright .part-hint {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
		margin: 0;
		font-size: 1.25rem;
		font-weight: 400;
	}

	.upright .part-hint {
		font-size: 0.9375rem;
	}

	.upright :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.upright .flat {
		width: min(24rem, calc(100vw - var(--rail) - 6rem));
		max-height: 100%;
		padding-right: 0.25rem;
		overflow-y: auto;
		overscroll-behavior-y: contain;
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

	.v .across {
		max-height: 100%;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}
</style>
