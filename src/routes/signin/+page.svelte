<script lang="ts">
	// Asking for a sign-in link: an address and Cloudflare's check that the
	// visitor is a person. The answer never says whether the address has an
	// account; a first sign-in makes one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isVertical, SPOKEN } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import Turnstile from '#lib/ui/Turnstile.svelte';
	import type { Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);
	let turnstile = $state<{ reset: () => void }>();
	let sending = $state(false);

	const PROBLEM: Record<string, Message> = {
		turnstile: m.account_errorTurnstile,
		limited: m.account_errorLimited,
		unavailable: m.account_errorUnavailable
	};
	const problem = $derived(form?.code ? PROBLEM[form.code] : undefined);
</script>

<Seo
	title={m.seoAccountSignInTitle()}
	description={m.seoAccountSignInDescription()}
	path="/signin"
	index={false}
/>

<section class={['signin', vertical ? 'v' : 'h']}>
	<header class="head">
		<h1><Text of={m.signIn} /></h1>
		<p class="lead"><Text of={m.account_signInLead} /></p>
		{#if vertical}
			<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
				{m.account_signInLead({}, { locale: SPOKEN })}
			</p>
		{/if}
	</header>

	{#if data.deleted}
		<Notice tone="success" live text={m.account_deleted} />
	{:else if data.signedIn}
		<Notice text={m.account_signedIn} />
	{/if}

	<form
		method="POST"
		class="form"
		use:enhance={() => {
			sending = true;
			return async ({ result, update }) => {
				sending = false;
				if (result.type !== 'redirect') turnstile?.reset();
				await update({ reset: false });
			};
		}}
	>
		{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
		<TextField
			label={m.account_email}
			hint={m.account_emailHint}
			name="email"
			type="email"
			value={form?.email ?? ''}
			error={form?.code === 'email' ? m.account_errorEmail : undefined}
			autocomplete="email"
			inputmode="email"
			autocapitalize="off"
			spellcheck="false"
			maxlength={254}
			lang="en"
			required
		/>
		<Turnstile
			bind:this={turnstile}
			siteKey={data.siteKey}
			label={m.account_check}
			noScript={m.account_needsScript}
			language={locale === 'en' ? 'en' : 'auto'}
		/>
		{#if problem}<Notice tone="error" text={problem} />{/if}
		<Button type="submit" variant="primary" icon="mail" label={m.account_sendLink} busy={sending} />
	</form>
</section>

<style>
	.signin {
		display: flex;
	}

	h1,
	p {
		margin: 0;
	}

	.form {
		display: flex;
		gap: 1.25rem;
	}

	/* Across: one narrow column, down the page. */
	.h {
		flex-direction: column;
		gap: 1.5rem;
		max-width: 30rem;
		margin: 0 auto;
		padding-top: clamp(1rem, 6vh, 4rem);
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

	.h .form {
		flex-direction: column;
		align-items: stretch;
	}

	.h .form > :global(.button) {
		align-self: flex-start;
	}

	/* In columns, from the left: what this is, then the form, each in its
	   column, the address field lying flat. */
	.v {
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v .head {
		display: flex;
		gap: 1.25rem;
		height: 100%;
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

	.v .form {
		align-items: flex-start;
		height: 100%;
	}

	.gloss {
		max-height: 100%;
		color: var(--color-dim);
		font-size: 0.8125rem;
		line-height: 1.3;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}
</style>
