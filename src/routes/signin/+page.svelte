<script lang="ts">
	// Asking for a sign-in link: an address and Cloudflare's check that the
	// visitor is a person. The answer never says whether the address has an
	// account; a first sign-in makes one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import { reach } from '#lib/ui/reach.ts';
	import { focusProblem } from '#lib/ui/submit.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import Stage from '#lib/ui/Stage.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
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

<section class={['signin', vertical ? 'v' : 'h']}>
	<span class="tile"><Icon name="mail" size={28} /></span>
	<ToolHead heading={m.signIn} about={m.account_signInLead} />

	{#if data.deleted}
		<Notice tone="success" live text={m.account_deleted} />
	{:else if data.signedIn}
		<Notice text={m.account_signedIn} />
	{/if}

	<form
		method="POST"
		class="form fields-down"
		{@attach reach}
		use:enhance={({ formElement }) => {
			sending = true;
			return async ({ result, update }) => {
				sending = false;
				if (result.type !== 'redirect') turnstile?.reset();
				await update({ reset: false });
				if (result.type === 'failure') await focusProblem(formElement);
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
	<Stage />
</section>

<style>
	.signin {
		display: flex;
	}

	/* titem's tile: what the page is for, before its words. */
	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.75rem;
		height: 3.75rem;
		border-radius: 1.125rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.form {
		display: flex;
		gap: 1.25rem;
	}

	/* Across: one narrow column, down the page. */
	.h {
		flex-direction: column;
		align-items: flex-start;
		gap: 1.5rem;
		max-width: 30rem;
	}

	.h .form {
		flex-direction: column;
		align-items: stretch;
		align-self: stretch;
	}

	.h .form > :global(.button) {
		align-self: flex-start;
	}

	/* A phone on its side: the address on the first screen, clear of the tray. */
	@media (height < 34rem) {
		.h {
			gap: 0.75rem;
		}

		.h .tile {
			display: none;
		}
	}

	/* In columns, from the left: the tile, what this is, then the form, each
	   part pinned to the top; the address field and the check lie flat. */
	.v {
		flex: 1;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v .form {
		align-items: flex-start;
		max-height: 100%;
	}

	@media (height >= 40rem) {
		.v .form {
			--form-room: calc(var(--room) / 2);
		}
	}

	/* A phone held upright: the heading, then the whole field beside it, and
	   what it is about after the form. */
	@media (width < 40rem) and (height >= 40rem) {
		.v .tile {
			display: none;
		}

		.v :global(.head) {
			display: contents;
		}

		.v :global(.about) {
			order: 1;
		}

		.v .form :global(.control) {
			max-width: calc(100vw - var(--rail) - 2 * var(--space) - 8rem);
		}
	}

	/* Each column ends above the tool bar. */
	.v :global(.mongol) {
		max-height: var(--room);
	}

	/* A small phone: the form starts whole on the next screen. */
	@media (width < 40rem) and (34rem <= height < 40rem) {
		.v :global(.head) {
			min-width: calc(100vw - var(--rail) - var(--space) - 5rem);
		}
	}
</style>
