<script lang="ts">
	// After a link was asked for: where it went, how long it works, and what
	// to do if it does not come.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const again = $derived(
		localize(
			data.redirectTo ? `/signin?redirectTo=${encodeURIComponent(data.redirectTo)}` : '/signin'
		)
	);
</script>

<Seo title={m.seoAccountSentTitle()} path="/signin/sent" index={false} />

<section class={['sent', vertical ? 'v' : 'h']}>
	<span class="mark"><Icon name="mail" size={28} /></span>
	<h1><Text of={m.account_sentTitle} /></h1>
	{#if vertical}
		<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
			{m.account_sentTitle({}, { locale: SPOKEN })}
		</p>
	{/if}
	<div class="where">
		<p><Text of={data.email ? m.account_sentLead : m.account_sentLeadAnon} /></p>
		{#if data.email}<p class="address" lang="en">{data.email}</p>{/if}
		<p class="dim"><Text of={m.account_linkOnce} /></p>
	</div>
	<div class="missing">
		<h2><Text of={m.account_sentMissing} /></h2>
		<p class="dim"><Text of={m.account_sentMissingText} /></p>
		<Button href={again} icon="arrow-left" label={m.account_newLink} />
	</div>
	{#if data.dev}<Notice tone="warning" text={m.account_sentDev} />{/if}
</section>

<style>
	.sent {
		display: flex;
	}

	h1,
	h2,
	p {
		margin: 0;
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

	.where,
	.missing {
		display: flex;
		gap: 0.75rem;
	}

	.address {
		font-size: 1.125rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.dim {
		color: var(--color-dim);
	}

	h2 {
		font-size: 1.0625rem;
		font-weight: 600;
	}

	/* Across: one column down the page. */
	.h {
		flex-direction: column;
		align-items: flex-start;
		gap: 1.5rem;
		max-width: 32rem;
		margin: 0 auto;
		padding-top: clamp(1rem, 6vh, 4rem);
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .where,
	.h .missing {
		flex-direction: column;
		align-items: flex-start;
	}

	.h .missing {
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	/* In columns, from the left; the address, which is Latin, lies on its side. */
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

	.v .where,
	.v .missing {
		height: 100%;
		font-size: 1.125rem;
	}

	.v .address {
		max-height: 100%;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v h2 {
		font-weight: 400;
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
