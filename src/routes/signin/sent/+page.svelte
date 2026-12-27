<script lang="ts">
	// After a link was asked for: where it went, how long it works, and what
	// to do if it does not come.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Fold from '#lib/ui/Fold.svelte';
	import Gate from '#lib/ui/Gate.svelte';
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

<Gate title={m.account_sentTitle}>
	<div class={['sent', vertical ? 'v' : 'h']}>
		{#if data.email}<p class="address" lang="en">{data.email}</p>{/if}
		<p><Text of={data.email ? m.account_sentLead : m.account_sentLeadAnon} /></p>
		<p class="dim"><Text of={m.account_linkOnce} /></p>
		<div class="missing">
			<Fold title={m.account_sentMissing}>
				<p><Text of={m.account_sentMissingText} /></p>
				<a href={again}><Text of={m.account_newLink} /></a>
			</Fold>
		</div>
		{#if data.dev}<Notice tone="warning" text={m.account_sentDev} />{/if}
	</div>
</Gate>

<style>
	.sent {
		display: grid;
		justify-items: start;
		gap: 0.375rem;
		line-height: 1.5;
	}

	p {
		margin: 0;
		text-wrap: pretty;
	}

	.address {
		margin-bottom: 0.25rem;
		font-size: 1.375rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.dim {
		color: var(--color-dim);
	}

	a {
		display: inline-block;
		margin-top: 0.75rem;
		color: var(--color-acc);
		font-weight: 550;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-ink);
	}

	/* The address across, and what is said of it in the columns under it. */
	.v {
		--down: 14rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem 1.75rem;
		max-width: 30rem;
		font-size: 1.1875rem;
	}

	.v .address {
		flex-basis: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.45;
	}
</style>
