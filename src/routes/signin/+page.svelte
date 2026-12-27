<script lang="ts">
	// Asking for a sign-in link: an address and Cloudflare's check that the
	// visitor is a person. The answer never says whether the address has an
	// account; a first sign-in makes one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Gate from '#lib/ui/Gate.svelte';
	import Notice from '#lib/ui/Notice.svelte';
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

<form
	method="POST"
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
	<Gate title={m.signIn} lead={m.account_signInLead}>
		<div class={['signin', vertical ? 'v' : 'h']}>
			{#if data.deleted}
				<Notice tone="success" live text={m.account_deleted} />
			{:else if data.signedIn}
				<Notice text={m.account_signedIn} />
			{/if}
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
			<div class="check">
				<Turnstile
					bind:this={turnstile}
					siteKey={data.siteKey}
					label={m.account_check}
					noScript={m.account_needsScript}
					language={locale === 'en' ? 'en' : 'auto'}
				/>
				<p>
					<Text of={m.account_emailHint} />
					<a href={localize('/terms')}><Text of={m.account_firstTerms} /></a>
				</p>
			</div>
		</div>
		{#snippet foot()}
			<Button type="submit" variant="primary" label={m.account_sendLink} busy={sending} />
		{/snippet}
	</Gate>
</form>

<style>
	.signin {
		display: grid;
		gap: 1.25rem;
	}

	.check {
		display: grid;
		justify-items: start;
		gap: 1rem;
	}

	p {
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

	.v {
		width: 24rem;
		max-width: 100%;
	}

	/* The check, and at its right who sees the address and what is agreed to. */
	.v .check {
		--down: 8.75rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem;
	}

	.v p :global(.mongol) {
		--leading: 1.35;
	}

	@media (width < 48rem) {
		.v {
			width: auto;
		}
	}
</style>
