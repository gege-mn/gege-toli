<script lang="ts">
	// A new contributor's first page: their name (bichig required), how they
	// are shown, and the terms, accepted in so many words. Nothing they do on
	// the site counts before this is done.
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import NameFields from '#lib/account/NameFields.svelte';
	import { nameError } from '#lib/account/name.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Gloss from '#lib/ui/Gloss.svelte';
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

<form
	method="POST"
	class={['setup', vertical ? 'v' : 'h']}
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
		{#if vertical}
			<Gloss of={m.account_setupTitle} />
		{/if}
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
	<Button type="submit" variant="primary" icon="done" label={m.account_setupSave} busy={saving} />
</form>

<form
	method="POST"
	action={`${localize('/account')}?/delete`}
	class={['leave', vertical ? 'v' : 'h']}
>
	<h2><Text of={m.account_delete} /></h2>
	<p class="dim"><Text of={m.account_deleteGoes} /></p>
	<Checkbox label={m.account_deleteSure} name="sure" value="yes" required />
	<Button type="submit" variant="danger" label={m.account_delete} />
</form>

<style>
	.setup {
		display: flex;
	}

	h1,
	h2,
	p {
		margin: 0;
	}

	/* Turning the terms down: the sign-in, and the address with it, can go. */
	.leave {
		display: flex;
		gap: 0.875rem;
	}

	.leave h2 {
		font-size: 1.125rem;
		font-weight: 600;
	}

	.dim {
		color: var(--color-dim);
	}

	.h.leave {
		gap: 0.875rem;
		padding-top: 0;
		margin-top: 3rem;
	}

	.h.leave > :global(.button) {
		align-self: flex-start;
	}

	.terms {
		display: flex;
		gap: 0.875rem;
		padding: 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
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
	}

	.more {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-acc);
		font-weight: 500;
	}

	/* Across: one column down the page. */
	.h {
		flex-direction: column;
		gap: 2rem;
		max-width: 44rem;
		margin: 0 auto;
		padding-top: clamp(1rem, 4vh, 3rem);
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .lead {
		color: var(--color-dim);
		font-size: var(--text-lg);
		line-height: var(--text-lg--line-height);
	}

	.h .terms,
	.h .terms ul {
		flex-direction: column;
	}

	.h > :global(.button) {
		align-self: flex-start;
	}

	/* In columns, from the left: the welcome, the parts of the name, how it is
	   shown, the terms and the button, along the canvas. */
	.v {
		align-items: stretch;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .head {
		display: flex;
		gap: 1.25rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .lead {
		color: var(--color-dim);
		font-size: 1.25rem;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: calc(100dvh - 4rem);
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
		max-height: calc(100dvh - 7rem);
	}

	.v .more {
		flex-direction: column;
	}

	.v > :global(.notice),
	.v > :global(.button) {
		align-self: flex-start;
	}
</style>
