<script lang="ts">
	// Where a sign-in link leads: one button that signs in. A link that no
	// longer works says why, and leads to a new one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	let signingIn = $state(false);
	const usable = $derived(data.token !== null && form?.code !== 'invalid');
	const again = $derived(
		localize(
			data.redirectTo ? `/signin?redirectTo=${encodeURIComponent(data.redirectTo)}` : '/signin'
		)
	);
</script>

<Seo title={m.seoAccountVerifyTitle()} path="/auth/verify" index={false} />

<section class={['verify', vertical ? 'v' : 'h']}>
	{#if form?.code === 'blocked'}
		<span class="mark bad"><Icon name="error" size={28} /></span>
		<h1><Text of={m.account_blocked} /></h1>
	{:else if usable}
		<span class="mark"><Icon name="key" size={28} /></span>
		<h1><Text of={m.account_verifyTitle} /></h1>
		{#if vertical}
			<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
				{m.account_verifyTitle({}, { locale: SPOKEN })}
			</p>
		{/if}
		<p class="lead"><Text of={m.account_verifyLead} /></p>
		<form
			method="POST"
			use:enhance={() => {
				signingIn = true;
				return async ({ update }) => {
					await update();
					signingIn = false;
				};
			}}
		>
			<input type="hidden" name="token" value={data.token} />
			{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
			<Button type="submit" variant="primary" label={m.signIn} busy={signingIn} />
		</form>
	{:else}
		<span class="mark bad"><Icon name="warning" size={28} /></span>
		<h1><Text of={m.account_linkBad} /></h1>
		{#if vertical}
			<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
				{m.account_linkBad({}, { locale: SPOKEN })}
			</p>
		{/if}
		<Notice tone="warning" text={m.account_linkBadText} />
		<Button href={again} variant="primary" icon="mail" label={m.account_newLink} />
	{/if}
</section>

<style>
	.verify {
		display: flex;
	}

	h1,
	p {
		margin: 0;
	}

	form {
		display: flex;
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.5rem;
		height: 3.5rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-acc) 10%, var(--color-sheet));
		color: var(--color-acc);
	}

	.mark.bad {
		background: color-mix(in srgb, var(--color-warn) 12%, var(--color-sheet));
		color: var(--color-warn);
	}

	.lead {
		color: var(--color-dim);
	}

	.h {
		flex-direction: column;
		align-items: flex-start;
		gap: 1.25rem;
		max-width: 30rem;
		margin: 0 auto;
		padding-top: clamp(1rem, 8vh, 5rem);
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .lead {
		font-size: var(--text-lg);
	}

	.v {
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .lead {
		font-size: 1.25rem;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: calc(100dvh - 4rem);
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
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
