<script lang="ts">
	// Asking for a sign-in link: an address and Cloudflare's check that the
	// visitor is a person. The answer never says whether the address has an
	// account; a first sign-in makes one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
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
	bgTitle={m.signIn}
	bgDescription={m.account_signInLead}
	path="/signin"
	index={false}
/>

<Page title={m.signIn} narrow>
	{#if data.deleted}
		<Notice tone="success" live text={m.account_deleted} />
	{:else if data.signedIn}
		<Notice text={m.account_signedIn} />
	{/if}

	<form
		method="POST"
		class={['signin', vertical ? 'v' : 'h']}
		use:enhance={sent({
			keep: true,
			before: () => void (sending = true),
			after: ({ result }) => {
				sending = false;
				if (result.type !== 'redirect') turnstile?.reset();
			}
		})}
	>
		{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
		<TextField
			label={m.account_email}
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
		{#if problem}<Notice tone="error" text={problem} />{/if}
		<div class="send">
			<Turnstile
				bind:this={turnstile}
				siteKey={data.siteKey}
				label={m.account_check}
				noScript={m.account_needsScript}
				language={locale === 'en' ? 'en' : 'auto'}
			/>
			<Button type="submit" variant="primary" label={m.account_sendLink} busy={sending} />
		</div>
		<p class="terms">
			<Text of={m.account_emailHint} />
			<a href={localize('/terms')}><Text of={m.account_firstTerms} /></a>
		</p>
	</form>
</Page>

<style>
	.signin {
		display: grid;
		gap: 1.25rem;
	}

	.signin > :global(.field) {
		max-width: 26rem;
	}

	.send {
		display: grid;
		justify-items: start;
		gap: 1.25rem;
	}

	.terms {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.5;
		text-wrap: pretty;
	}

	a {
		color: inherit;
		font-weight: 550;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	/* Under the address, from the left: the check, the button, and the terms where they fit. */
	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 1.75rem 1.5rem;
	}

	.v > :global(:is(.field, .notice)) {
		flex-basis: 100%;
	}

	.v .send {
		display: flex;
		align-items: flex-start;
	}

	.v .terms {
		--down: 13rem;
		font-size: 1.0625rem;
	}

	.v .terms :global(.mongol) {
		--leading: 1.45;
	}
</style>
