<script lang="ts">
	// A new contributor's first page: their name (bichig required), how they
	// are shown, and the terms, accepted in so many words. Nothing they do on
	// the site counts before this is done. Someone who will not accept them
	// can delete the sign-in instead, from a part kept closed at the end.
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import NameFields from '#lib/account/NameFields.svelte';
	import { nameError } from '#lib/account/name.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { focusProblem } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';
	import { DISPLAY_OPTIONS } from '../display.ts';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	let display = $state(untrack(() => form?.display ?? data.display));
	let saving = $state(false);

	const errors = $derived(form?.errors ?? []);
	const whole = $derived(nameError(errors));
	const refused = $derived(errors.length > 0 || !!form?.termsMissing);
</script>

<Seo title={m.seoAccountSetupTitle()} path="/account/setup" index={false} />

<div class={['page', vertical ? 'v' : 'h']}>
	<form
		method="POST"
		class="setup"
		use:enhance={({ formElement }) => {
			saving = true;
			return async ({ result, update }) => {
				await update({ reset: false });
				saving = false;
				if (result.type === 'failure') await focusProblem(formElement);
			};
		}}
	>
		<header class="head">
			<h1><Text of={m.account_setupTitle} /></h1>
			<p class="lead"><Text of={m.account_setupLead} /></p>
		</header>

		{#if refused}
			<Notice tone="error" text={whole ?? m.account_errorForm} />
		{/if}

		<NameFields
			values={form?.values ?? data.values}
			{errors}
			{display}
			number={data.number}
			level={2}
		/>

		<RadioGroup
			label={m.account_display}
			name="display"
			bind:value={display}
			hint={m.account_displaySwitch}
			options={DISPLAY_OPTIONS}
		/>

		<section class="terms" aria-labelledby="terms-title">
			<h2 id="terms-title"><Text of={m.account_termsShort} /></h2>
			<ul>
				<li><Text of={m.account_termsLicence} /></li>
				<li><Text of={m.account_termsHistory} /></li>
				<li><Text of={m.account_termsShown} /></li>
			</ul>
			<a class="more" href={localize('/terms')} target="_blank">
				<Text of={m.account_termsRead} />
				<Icon name="external" size={16} />
			</a>
			<Checkbox
				label={m.account_termsAccept}
				name="terms"
				value="yes"
				checked={form?.terms ?? false}
				error={form?.termsMissing ? m.account_termsRequired : undefined}
				required
			/>
		</section>

		{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
		<div class="send">
			<Button
				type="submit"
				variant="primary"
				icon="done"
				label={m.account_setupSave}
				busy={saving}
			/>
		</div>
	</form>

	<details class="leave">
		<summary><Text of={m.account_setupDecline} /></summary>
		<form method="POST" action={`${localize('/account')}?/delete`} class="leave-form">
			<p class="dim"><Text of={m.account_deleteGoes} /></p>
			<Checkbox label={m.account_deleteSure} name="sure" value="yes" required />
			<Button type="submit" variant="danger" label={m.account_delete} />
		</form>
	</details>
</div>

<style>
	h1,
	h2,
	p {
		margin: 0;
	}

	.page,
	.setup {
		display: flex;
	}

	.dim {
		color: var(--color-dim);
	}

	.terms {
		display: flex;
		gap: 0.875rem;
		padding: 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: 1.25rem;
		background: var(--color-sheet);
	}

	.terms h2 {
		font-size: 1.125rem;
		font-weight: 600;
	}

	.terms ul {
		display: flex;
		gap: 0.5rem;
		margin: 0;
		padding: 0 0 0 1.25rem;
		line-height: 1.5;
		list-style: disc;
	}

	.more {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-acc);
		font-weight: 500;
	}

	.leave summary {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.25em;
		cursor: pointer;
		list-style: none;
	}

	.leave summary::-webkit-details-marker {
		display: none;
	}

	.leave summary:hover {
		color: var(--color-danger);
	}

	.leave-form {
		display: flex;
		gap: 0.875rem;
	}

	/* ---------- across: one column down the page ---------- */

	.h {
		flex-direction: column;
		gap: 2.5rem;
		max-width: 46rem;
		padding: clamp(1rem, 4vh, 3rem) 0 2rem;
	}

	.h .setup {
		flex-direction: column;
		gap: 2rem;
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	.h h1 {
		font-size: clamp(1.75rem, 4vw, 2.25rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.h .lead {
		color: var(--color-dim);
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.h .terms,
	.h .terms ul,
	.h .leave-form {
		flex-direction: column;
	}

	.h .send,
	.h .leave-form > :global(.button) {
		align-self: flex-start;
	}

	.h .leave-form {
		padding: 1rem 0 0;
	}

	/* ---------- in columns, from the left: the welcome, the parts of the name,
	   how it is shown, the terms and the button, along the canvas ---------- */

	.v {
		align-items: stretch;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .setup {
		align-items: stretch;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v > *,
	.v .setup > *,
	.v .head > * {
		flex-shrink: 0;
	}

	.v .head {
		display: flex;
		gap: 1rem;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.5rem);
		font-weight: 400;
	}

	.v .lead {
		color: var(--color-dim);
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: var(--room);
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
	}

	.v .terms {
		flex-direction: row;
		align-items: flex-start;
	}

	.v .terms h2 {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v .terms ul {
		flex-direction: row;
		gap: 0.75rem;
		padding: 0;
		list-style: none;
	}

	.v .terms :global(.mongol) {
		max-height: calc(var(--room) - 3rem);
	}

	/* Under its box, in the section's padding. */
	.v .terms :global(.checkbox .mongol) {
		max-height: calc(var(--room) - 6rem);
	}

	.v .more {
		flex-direction: column;
	}

	.v .send,
	.v .setup > :global(.notice) {
		align-self: flex-start;
	}

	.v .leave {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding-left: 1.5rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .leave summary {
		flex-direction: column;
		writing-mode: vertical-lr;
		min-height: 0;
		min-width: 2.75rem;
	}

	.v .leave-form {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	/* A phone's first screen is the welcome, in large words; the first field
	   starts whole on the next, not cut by the window's edge. */
	@media (width < 40rem) {
		.v .head {
			min-width: calc(100vw - var(--rail) - var(--space));
		}

		.v h1 {
			font-size: 2.25rem;
		}

		.v .lead {
			font-size: 1.25rem;
		}
	}
</style>
