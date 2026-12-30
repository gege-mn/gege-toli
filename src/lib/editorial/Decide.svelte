<script lang="ts">
	// The decision on a suggestion, on a panel of its own: the way forward this person may take
	// (pass it to the editors, accept it, agree as the second editor) with what that asks for, and
	// under a line of their own turning it down and taking it back, which ask for more. Each is a
	// form of its own and works without JavaScript.
	import type { Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import Fold from '#lib/ui/Fold.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { deciding } from '#lib/server/editorial/deciding.ts';
	import type { Kind } from '#lib/server/editorial/suggestions.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import { termLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Select from '#lib/ui/Select.svelte';
	import { sent, show } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import { errorText, type FieldErrors, type Refused } from './errors.ts';
	import { reasonsFor } from './words.ts';

	type Props = {
		/** What is suggested: a new word, a change to one, a meaning. */
		kind: Kind;
		/** What this person may do, and what stands in the way. */
		offer: ReturnType<typeof deciding>;
		/** The entry or the meaning has changed since: the version the decision is taken against. */
		version?: number | null;
		refused?: Refused | null;
		/** Where the forms post to, before the action's name. */
		to?: string;
		/** Fields every form carries. */
		extra?: Snippet;
		/** The page takes Enter and Delete for the two ways it can go. */
		keys?: boolean;
	};

	let { kind, offer, version = null, refused, to = '?', extra, keys = false }: Props = $props();

	const vertical = isVertical();
	const may = $derived(offer.may);
	const locked = $derived(offer.editor && !offer.passkeyFresh);
	// An editor whose passkey check has run out is asked to check it again, not offered a
	// reviewer's step in place of their own.
	const forward = $derived(
		offer.editor
			? locked
				? null
				: may.accept
					? 'accept'
					: may.agree
						? 'agree'
						: null
			: may.propose
				? 'propose'
				: null
	);
	const FORWARD = { accept: m.ed_accept, agree: m.ed_agree, propose: m.ed_markProposed };
	const errorsOf = (action: string): FieldErrors =>
		refused?.action === action ? (refused.errors ?? {}) : {};
	const reasons = $derived(
		reasonsFor(kind)
			.filter((r) => offer.editor || r.reviewer)
			.map((r) => ({ value: r.code, label: termLabel(r) }))
	);

	let ahead = $state<HTMLFormElement>();
	let down = $state<HTMLElement>();
	/** The box that says the change and its evidence were read. */
	let read = $state(false);

	/** Takes the way forward a step: ticks the box first, and, once it is ticked, goes. */
	export function press() {
		if (!ahead) return;
		if (read) ahead.requestSubmit();
		else read = true;
	}
	/** Opens what turning it down asks for. */
	export function decline() {
		const fold = down?.querySelector('details');
		if (!fold) return;
		fold.open = true;
		const first = fold.querySelector<HTMLElement>(
			'select, button[popovertarget], input[type="radio"]'
		);
		if (first) show(first);
	}
</script>

{#snippet top(errors: FieldErrors)}
	{@render extra?.()}
	{#if errors.form}<Notice tone="error" text={errorText(errors.form)} />{/if}
{/snippet}

<!-- Beside what a key does now, the key. -->
{#snippet key(name: string)}
	{#if keys}<kbd class="figure" aria-hidden="true">{name}</kbd>{/if}
{/snippet}

{#snippet words(errors: FieldErrors, hint = false)}
	<TextArea
		label={m.ed_words}
		name="words"
		hint={hint ? m.ed_wordsHint : undefined}
		optional
		rows={2}
		maxlength={1000}
		error={errorText(errors.words)}
	/>
{/snippet}

{#if forward || (may.reject && !locked) || may.withdraw || offer.firstEditor || (locked && (may.accept || may.agree))}
	<div class={['decide', vertical ? 'v' : 'h']}>
		{#if offer.firstEditor}<p class="note"><Text of={m.ed_firstEditorNote} /></p>{/if}
		{#if locked && (may.accept || may.agree)}
			<div class="form locked">
				<p class="note"><Text of={m.ed_passkeyNeeded} /></p>
				<Button label={m.ed_passkeyCheck} href={offer.passkeyHref} variant="primary" />
			</div>
		{/if}

		{#if forward}
			{@const errors = errorsOf(forward)}
			<form
				method="POST"
				action="{to}/{forward}"
				class="form"
				bind:this={ahead}
				use:enhance={sent()}
			>
				{@render top(errors)}

				{#if version !== null && forward !== 'propose'}
					<input type="hidden" name="version" value={version} />
				{/if}
				<div class="read">
					<Checkbox
						label={version === null ? m.ed_confirm : m.ed_confirmStale}
						name="confirm"
						value="1"
						bind:checked={read}
						required
						error={errorText(errors.confirm)}
					/>
					{#if !read}{@render key('Enter')}{/if}
				</div>
				<Fold title={m.ed_wordsAdd} open={errors.words !== undefined}>
					{@render words(errors)}
				</Fold>
				<div class="send">
					<Button
						label={FORWARD[forward]}
						type="submit"
						variant="primary"
						aria-keyshortcuts={keys ? 'Enter' : undefined}
					/>
					{#if read}{@render key('Enter')}{/if}
				</div>
			</form>
		{/if}

		{#if may.reject && !locked}
			{@const errors = errorsOf('reject')}
			<div class="down" bind:this={down}>
				<Fold
					title={m.ed_reject}
					now={keys ? 'Delete' : undefined}
					open={refused?.action === 'reject'}
				>
					<form method="POST" action="{to}/reject" novalidate class="form" use:enhance={sent()}>
						{@render top(errors)}
						<Select
							label={m.ed_reason}
							name="code"
							options={reasons}
							error={errorText(errors.code)}
						/>
						{@render words(errors, true)}
						<Checkbox
							label={m.ed_confirm}
							name="confirm"
							value="1"
							required
							error={errorText(errors.confirm)}
						/>
						<Button label={m.ed_reject} type="submit" variant="danger" />
					</form>
				</Fold>
			</div>
		{/if}

		{#if may.withdraw}
			{@const errors = errorsOf('withdraw')}
			<Fold title={m.ed_withdraw} open={refused?.action === 'withdraw'}>
				<form method="POST" action="{to}/withdraw" class="form" use:enhance={sent()}>
					{@render top(errors)}
					<Checkbox
						label={m.ed_withdrawHint}
						name="confirm"
						value="1"
						required
						error={errorText(errors.confirm)}
					/>
					<Button label={m.ed_withdraw} type="submit" variant="danger" />
				</form>
			</Fold>
		{/if}
	</div>
{/if}

<style>
	.decide {
		width: 100%;
		padding: 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
	}

	.decide,
	.form {
		display: grid;
		gap: 0.75rem;
	}

	.h {
		max-width: 34rem;
	}

	/* What else may be done stands under a line of its own. */
	.decide > :global(* + :is(.down, .fold)) {
		padding-top: 0.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	.form > :global(.button) {
		justify-self: start;
	}

	.note {
		margin: 0;
		line-height: 1.5;
	}

	.read,
	.send {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.send {
		align-items: center;
		justify-content: flex-start;
	}

	.h .send > :global(.button) {
		flex: 1;
	}

	.h .locked > :global(.button) {
		justify-self: stretch;
	}

	kbd,
	.down :global(.now) {
		color: var(--color-dim);
		font-family: inherit;
		font-size: 0.875rem;
	}

	/* A key and its line of words end on one line. */
	.h .read kbd {
		line-height: 1.75;
	}

	/* Side by side as columns; what is opened, and what is written, on a row of its own; what is
	   pressed last, down at the right. */
	.v .form {
		--down: 13rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem 1.5rem;
	}

	.v .form > :global(:is(.fold[open], .notice, .field)) {
		width: 100%;
	}

	.v .note {
		--down: 12rem;
	}

	.v .note :global(.mongol) {
		--leading: 1.4;
		font-size: 1.1875rem;
	}

	.v :is(.read, .send) {
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
	}

	.v .send,
	.v .form > :global(.button) {
		align-self: flex-end;
		margin-left: auto;
	}

	/* A key is of use to who has one. */
	@media not ((hover: hover) and (pointer: fine)) {
		kbd,
		.down :global(.now) {
			display: none;
		}
	}
</style>
