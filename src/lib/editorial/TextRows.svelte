<script lang="ts">
	// A list of Cyrillic to type, a field each. One can be added, and all but the last taken out;
	// where the first leads the rest (`ordered`), each can be moved up and down, and the hint, which
	// says so, waits until there are two. Without JavaScript there are two spare fields instead.
	import { tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Act from '#lib/ui/Act.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import Input from '#lib/ui/Input.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';

	type Props = {
		label: Label;
		name: string;
		/** Each an object of its own, which tells it from the others as they move. */
		rows: { text: string }[];
		/** What adds a field. */
		add: Label;
		ordered?: boolean;
		hint?: Label;
		error?: Label;
	};

	let { label, name, rows = $bindable(), add, ordered = false, hint, error }: Props = $props();

	const id = $props.id();
	let list = $state<HTMLOListElement>();
	const told = $derived(!ordered || rows.length > 1);

	async function focus(i: number) {
		await tick();
		list?.querySelectorAll('input')[i]?.focus();
	}

	function append() {
		rows.push({ text: '' });
		void focus(rows.length - 1);
	}

	function remove(i: number) {
		rows.splice(i, 1);
		void focus(Math.min(i, rows.length - 1));
	}

	function move(i: number, to: number) {
		[rows[i], rows[to]] = [rows[to], rows[i]];
		void focus(to);
	}
</script>

<Field {id} {label} hint={told ? hint : undefined} {error} group>
	{#snippet children({ describedby, invalid }: { describedby?: string; invalid: boolean })}
		{@const field = {
			name,
			invalid,
			lang: 'mn-Cyrl',
			autocomplete: 'off',
			spellcheck: false,
			'aria-label': spoken(label),
			'aria-describedby': describedby
		} as const}
		<ol bind:this={list}>
			{#each rows as row, i (row)}
				<li>
					<Input {...field} bind:value={row.text} />
					{#if rows.length > 1}
						{#if ordered}
							<Button
								label={m.ed_moveUp}
								icon="chevron-up"
								iconOnly
								size="sm"
								variant="quiet"
								disabled={i === 0}
								onclick={() => move(i, i - 1)}
							/>
							<Button
								label={m.ed_moveDown}
								icon="chevron-down"
								iconOnly
								size="sm"
								variant="quiet"
								disabled={i === rows.length - 1}
								onclick={() => move(i, i + 1)}
							/>
						{/if}
						<Button
							label={m.ed_remove}
							icon="close"
							iconOnly
							size="sm"
							variant="quiet"
							onclick={() => remove(i)}
						/>
					{/if}
				</li>
			{/each}
		</ol>
		<noscript>
			<ol>
				<li><Input {...field} /></li>
				<li><Input {...field} /></li>
			</ol>
			{#if hint && !told}<p><Text of={hint} /></p>{/if}
		</noscript>
	{/snippet}
	{#snippet after()}
		<div class="add"><Act label={add} onclick={append} /></div>
	{/snippet}
</Field>

<style>
	ol {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	noscript ol {
		margin-top: 0.5rem;
	}

	p {
		margin: 0.5rem 0 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	@media (scripting: none) {
		li > :global(.button),
		.add {
			display: none;
		}
	}
</style>
