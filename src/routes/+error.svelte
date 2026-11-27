<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { delocalize, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';

	const vertical = isVertical();
	const text = $derived(
		page.status === 404
			? { seo: m.seoNotFoundTitle, title: m.pageNotFound, hint: m.notFoundHint }
			: page.status === 403
				? { seo: m.seoForbiddenTitle, title: m.pageForbidden, hint: m.forbiddenHint }
				: { seo: m.seoErrorTitle, title: m.pageError, hint: m.errorHint }
	);
</script>

<Seo title={text.seo()} path={delocalize(page.url.pathname)} index={false} />

<section class={['error', vertical ? 'v' : 'h']}>
	<span class="status upright-number" aria-hidden="true">{page.status}</span>
	<h1><Text of={text.title} /></h1>
	<p class="hint"><Text of={text.hint} /></p>
	{#if vertical}
		<p class="gloss" lang="mn-Cyrl" aria-hidden="true">
			{text.title({}, { locale: SPOKEN })}
		</p>
	{/if}
	<Button label={m.goHome} href={localize('/')} variant="primary" />
</section>

<style>
	.error {
		display: flex;
	}

	.status {
		color: var(--color-acc);
		font-size: clamp(3rem, 10vw, 6rem);
		font-weight: 250;
		letter-spacing: -0.04em;
		line-height: 1;
	}

	h1,
	p {
		margin: 0;
	}

	/* In columns, from the left: the number, what happened, what to do. */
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

	.v h1 :global(.mongol) {
		--leading: 1.3;
		max-height: calc(100dvh - 4rem);
	}

	.v .hint {
		font-size: 1.25rem;
		color: var(--color-dim);
	}

	.v .hint :global(.mongol) {
		--leading: 1.5;
		max-height: calc(100dvh - 4rem);
	}

	.gloss {
		max-height: 100%;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.3;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	/* Across: down the page, left-aligned. */
	.h {
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
		padding-top: clamp(1rem, 6vh, 4rem);
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .hint {
		margin-bottom: 0.75rem;
		color: var(--color-dim);
		font-size: var(--text-lg);
	}
</style>
