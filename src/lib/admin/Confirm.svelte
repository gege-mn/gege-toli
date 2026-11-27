<script lang="ts">
	// The second step of every admin action, which works without JavaScript:
	// the action's button opens this, which says what will happen, asks why,
	// and posts. Going back is a link. Across it is a card down the page; in the
	// bichig site its parts stand in columns, left to right.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import Refusal from './Refusal.svelte';

	type Props = {
		/** The form's action, `?…&/name`. */
		action: string;
		title: Label;
		/** What will happen, one point each. */
		points: readonly Label[];
		submit: Label;
		tone?: 'primary' | 'danger';
		cancel: string;
		/** Hidden fields the action reads. */
		hidden?: Record<string, string | number>;
		/** Asks why, and requires it. */
		reason?: boolean;
		reasonHint?: Label;
		/** What was typed before a refusal. */
		values?: Record<string, string>;
		failure?: { code: string; problems: string[] } | null;
		/** The viewer cannot act yet (no passkey): the form is shown, the button is not pressable. */
		disabled?: boolean;
		/** More fields, before the reason. */
		fields?: Snippet;
		id: string;
	};

	let {
		action,
		title,
		points,
		submit,
		tone = 'primary',
		cancel,
		hidden = {},
		reason = true,
		reasonHint,
		values = {},
		failure = null,
		disabled = false,
		fields,
		id
	}: Props = $props();

	const vertical = isVertical();
</script>

<Card as="section" tone="accent" pad="lg" class="confirm" aria-labelledby="{id}-title">
	<h2 id="{id}-title" class="title"><Text of={title} /></h2>
	<ul class={['points', vertical && 'v']}>
		{#each points as point, i (i)}<li><Text of={point} /></li>{/each}
	</ul>
	{#if failure}<Refusal code={failure.code} problems={failure.problems} />{/if}
	<form method="POST" {action} class={['form', vertical && 'v']}>
		{#each Object.entries(hidden) as [name, value] (name)}
			<input type="hidden" {name} {value} />
		{/each}
		{@render fields?.()}
		{#if reason}
			<TextArea
				label={m.admin_reason}
				hint={reasonHint ?? m.admin_reasonHint}
				name="reason"
				required
				maxlength={1000}
				rows={3}
				value={values.reason ?? ''}
				id="{id}-reason"
			/>
		{/if}
		<div class="buttons">
			<Button label={submit} type="submit" variant={tone} {disabled} />
			<Button label={m.admin_cancel} href={cancel} variant="quiet" />
		</div>
	</form>
</Card>

<style>
	.title {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 500;
	}

	.points {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		margin: 0;
		padding-left: 1.25rem;
		line-height: 1.5;
	}

	.form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	/* In columns: each point a column, the fields and the buttons after them. */
	.points.v {
		flex-direction: row;
		gap: 0.75rem;
		max-height: 100%;
		padding: 0;
		list-style: none;
	}

	.points.v :global(.mongol) {
		--leading: 1.6;
		max-height: 100%;
	}

	.form.v {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.form.v .buttons {
		flex-direction: row;
	}

	.title :global(.mongol) {
		--leading: 1.3;
		max-height: 100%;
	}
</style>
