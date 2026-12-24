<script lang="ts">
	// The decision on a suggestion: the way forward this person may take (pass it to the editors,
	// accept it, agree as the second editor) with what that asks for, and under a line of their own
	// turning it down and taking it back, which ask for more. Each is a form of its own and works
	// without JavaScript.
	import type { Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import Fold from '#lib/ui/Fold.svelte';
	import { REASONS } from '#lib/content/reasons.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { deciding } from '#lib/server/editorial/deciding.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import { statusLabel, termLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import Select from '#lib/ui/Select.svelte';
	import { sent, show } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import { errorText, type FieldErrors, type Refused } from './errors.ts';

	type Props = {
		/** What this person may do, and what stands in the way. */
		offer: ReturnType<typeof deciding>;
		/** The entry has changed since: the version the decision is taken against. */
		version?: number | null;
		refused?: Refused | null;
		/** Where the forms post to, before the action's name. */
		to?: string;
		/** Fields every form carries. */
		extra?: Snippet;
		/** The page takes Enter and Delete for the two ways it can go. */
		keys?: boolean;
	};

	let { offer, version = null, refused, to = '?', extra, keys = false }: Props = $props();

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
		REASONS.filter((r) => offer.editor || r.reviewer).map((r) => ({
			value: r.code,
			label: termLabel(r)
		}))
	);

	let ahead = $state<HTMLFormElement>();
	let down = $state<HTMLElement>();

	/** Presses the way forward, which asks first for the box that says the evidence was read. */
	export const press = () => ahead?.requestSubmit();
	/** Opens what turning it down asks for. */
	export function decline() {
		const fold = down?.querySelector('details');
		if (!fold) return;
		fold.open = true;
		const first = fold.querySelector<HTMLElement>('select, input[type="radio"]');
		if (first) show(first);
	}
</script>

{#snippet top(errors: FieldErrors)}
	{@render extra?.()}
	{#if errors.form}<Notice tone="error" text={errorText(errors.form)} />{/if}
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
			<p class="note"><Text of={m.ed_passkeyNeeded} /></p>
			<Button label={m.ed_passkeyCheck} href={offer.passkeyHref} variant="primary" />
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
				{#if forward === 'accept'}
					<RadioGroup
						label={m.ed_acceptAs}
						name="status"
						value="ruled"
						options={[
							{ value: 'ruled', label: statusLabel('ruled') },
							{ value: 'proposed', label: statusLabel('proposed') }
						]}
						error={errorText(errors.status)}
					/>
				{/if}
				{#if version !== null && forward !== 'propose'}
					<input type="hidden" name="version" value={version} />
				{/if}
				<Fold title={m.ed_wordsAdd} open={errors.words !== undefined}>
					{@render words(errors)}
				</Fold>
				<Checkbox
					label={version === null ? m.ed_confirm : m.ed_confirmStale}
					name="confirm"
					value="1"
					required
					error={errorText(errors.confirm)}
				/>
				<div class="send">
					<Button
						label={FORWARD[forward]}
						type="submit"
						variant="primary"
						aria-keyshortcuts={keys ? 'Enter' : undefined}
					/>
					{#if keys}<kbd class="figure" aria-hidden="true">Enter</kbd>{/if}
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
	.decide,
	.form {
		display: grid;
		justify-items: start;
		gap: 1rem;
	}

	.h {
		max-width: 34rem;
	}

	.h .down,
	.h .form,
	.h .form > :global(:is(.field, .fold)) {
		width: 100%;
	}

	.note {
		margin: 0;
	}

	.send {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	kbd,
	.down :global(.now) {
		color: var(--color-dim);
		font-family: inherit;
		font-size: 0.875rem;
	}

	/* Side by side as columns; what is opened, and what is written, on a row of its own. */
	.v,
	.v .form {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.5rem 2rem;
	}

	.v .down:has(> :global([open])),
	.v .form > :global(:is(.fold[open], .notice, .field:has(textarea, .choice:nth-child(3)))) {
		width: 100%;
	}

	.v .form :global(.field:has(textarea)) {
		max-width: 36rem;
	}

	.v .note :global(.mongol) {
		--leading: 1.4;
		font-size: 1.1875rem;
	}

	.v .send {
		flex-direction: column;
	}

	/* A key is of use to who has one. */
	@media not ((hover: hover) and (pointer: fine)) {
		kbd,
		.down :global(.now) {
			display: none;
		}
	}
</style>
