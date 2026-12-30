<script lang="ts">
	// The set phrases of a sense, a row each: the phrase, what it means and how it is used. A word
	// may stand in a hundred, so a row is as low as what is in it.
	import { m } from '#lib/paraglide/messages.js';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Input from '#lib/ui/Input.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import { fieldOf, type Order, type PhraseForm } from './meaning.ts';

	type Props = {
		rows: PhraseForm[];
		/** The place of their sense. */
		sense: number;
		/** What their sense is called, where there are several. */
		of?: string;
		errorOf: (field: string) => Message | undefined;
		/** What makes a button do this with the rows, with JavaScript or without. */
		asks: (order: Order) => Record<string, unknown>;
	};

	let { rows = $bindable(), sense, of, errorOf, asks }: Props = $props();

	const PARTS = [
		{ part: 'meaning', label: m.ed_meaning },
		{ part: 'examples', label: m.ed_examples }
	] as const;
	const lines = (text: string) => Math.max(1, text.split('\n').length);
</script>

<Field id="s{sense}-phrases" label={m.entry_phrases} optional group>
	{#if rows.length > 0}
		<ol>
			{#each rows as row, p (row)}
				{@const at = [of, `${spoken(m.ed_phrase)} ${p + 1}`].filter(Boolean).join(', ')}
				{@const field = fieldOf('text', sense, p)}
				{@const wrong = [field, ...PARTS.map(({ part }) => fieldOf(part, sense, p))].find(errorOf)}
				{@const described = wrong && `${field}-error`}
				<li>
					<div class="phrase">
						<Input
							id={field}
							name={field}
							bind:value={row.text}
							invalid={wrong === field}
							lang="mn-Cyrl"
							autocomplete="off"
							placeholder={spoken(m.ed_phrase)}
							aria-label={at}
							aria-describedby={described}
						/>
					</div>
					{#each PARTS as { part, label } (part)}
						{@const name = fieldOf(part, sense, p)}
						<textarea
							{name}
							class={part}
							rows={lines(row[part])}
							bind:value={row[part]}
							lang="mn-Cyrl"
							placeholder={spoken(label)}
							aria-label="{at}: {spoken(label)}"
							aria-invalid={wrong === name || undefined}
							aria-describedby={described}></textarea>
					{/each}
					<Button
						label="{spoken(m.ed_remove)}: {at}"
						icon="close"
						iconOnly
						size="sm"
						variant="quiet"
						{...asks(`phrase-out-${sense}-${p}`)}
					/>
					{#if wrong}
						<p id="{field}-error" class="error">
							<Icon name="error" size={18} />
							<Text of={errorOf(wrong)!} />
						</p>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
	{#snippet after()}
		<Button label={m.ed_addPhrase} icon="plus" size="sm" {...asks(`phrase-add-${sense}`)} />
	{/snippet}
</Field>

<style>
	ol {
		container-type: inline-size;
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template:
			'phrase remove' auto
			'meaning meaning' auto
			'examples examples' auto
			'error error' auto / minmax(0, 1fr) auto;
		gap: 0.25rem;
		align-items: start;
		padding-bottom: 0.75rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.phrase {
		grid-area: phrase;
	}

	.meaning {
		grid-area: meaning;
	}

	.examples {
		grid-area: examples;
	}

	li > :global(.button) {
		grid-area: remove;
		margin-top: 0.25rem;
	}

	textarea {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 2.75rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.5;
		resize: vertical;
		field-sizing: content;
	}

	textarea::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	textarea:hover {
		border-color: var(--color-ink);
	}

	textarea[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	textarea:focus-visible {
		border-color: var(--color-acc);
		outline: 1px solid var(--color-acc);
		outline-offset: 0;
	}

	.error {
		grid-area: error;
		display: flex;
		gap: 0.375rem;
		margin: 0;
		color: var(--color-danger);
		font-size: 0.9375rem;
	}

	@container (width >= 38rem) {
		li {
			grid-template:
				'phrase meaning examples remove' auto
				'error error error error' auto / minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1.3fr) auto;
			padding-bottom: 0;
			border: 0;
		}
	}
</style>
