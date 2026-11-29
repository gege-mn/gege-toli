<script lang="ts">
	// After a link was asked for: where it went, how long it works, and what
	// to do if it does not come.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Stage from '#lib/ui/Stage.svelte';
	import Text from '#lib/ui/Text.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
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
	<span class="tile"><Icon name="mail" size={28} /></span>
	<ToolHead
		heading={m.account_sentTitle}
		about={data.email ? m.account_sentLead : m.account_sentLeadAnon}
	>
		{#if data.email}<p class="address" lang="en">{data.email}</p>{/if}
		<p class="dim"><Text of={m.account_linkOnce} /></p>
	</ToolHead>
	<div class="missing">
		<h2><Text of={m.account_sentMissing} /></h2>
		<p class="dim"><Text of={m.account_sentMissingText} /></p>
		<div class="again"><Button href={again} icon="arrow-left" label={m.account_newLink} /></div>
	</div>
	{#if data.dev}<Notice tone="warning" text={m.account_sentDev} />{/if}
	<Stage />
</section>

<style>
	.sent {
		display: flex;
	}

	h2,
	p {
		margin: 0;
	}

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

	.missing {
		display: flex;
		gap: 0.75rem;
	}

	.address {
		color: var(--color-ink);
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
	}

	.h .address {
		font-size: 1.125rem;
	}

	.h .missing {
		flex-direction: column;
		align-items: flex-start;
		align-self: stretch;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-hairline);
		line-height: 1.5;
	}

	/* In columns, from the left, each part pinned to the top; the address,
	   which is Latin, lies on its side. */
	.v {
		flex: 1;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v .address {
		max-height: var(--room);
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .missing {
		align-items: flex-start;
		max-height: 100%;
		padding-left: clamp(1.25rem, 3vw, 2rem);
		border-left: 1px solid var(--color-hairline);
		font-size: 1.0625rem;
	}

	.v h2 {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: var(--room);
	}
</style>
