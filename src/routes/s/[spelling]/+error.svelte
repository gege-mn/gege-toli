<script lang="ts">
	// A spelling no entry has: search for it instead, or suggest it.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { PLACEHOLDER } from '#lib/search/examples.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';

	const vertical = isVertical();
	const missing = $derived(page.status === 404);
	const spelling = $derived(page.params.spelling ?? '');
</script>

<Seo
	title={missing ? m.seoNotFoundTitle() : m.seoErrorTitle()}
	path={`/s/${encodeURIComponent(spelling)}`}
	index={false}
/>

<section class={['none', vertical ? 'v' : 'h']}>
	<span class="status upright-number" aria-hidden="true">{page.status}</span>
	<div class="words">
		<h1><Text of={missing ? m.spelling_noneTitle : m.pageError} /></h1>
		<p class="hint"><Text of={missing ? m.spelling_noneHint : m.errorHint} /></p>
	</div>
	<div class="next">
		<SearchBox q={spelling} placeholder={PLACEHOLDER} />
		{#if missing}
			<Button label={m.search_noneNew} href={localize('/new')} icon="plus" variant="primary" />
		{/if}
	</div>
</section>

<style>
	h1,
	p {
		margin: 0;
	}

	.status {
		color: var(--color-acc);
		font-size: clamp(3rem, 10vw, 6rem);
		font-weight: 250;
		letter-spacing: -0.04em;
		line-height: 1;
	}

	.hint {
		color: var(--color-dim);
	}

	.h {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1.25rem;
		max-width: 40rem;
		padding-top: clamp(1rem, 6vh, 4rem);
	}

	.h .words {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .hint {
		font-size: var(--text-lg);
	}

	.next {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
		width: 100%;
	}

	/* In columns, from the left: the number, what happened, what to do. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v .words {
		display: flex;
		gap: 1.25rem;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .hint {
		font-size: 1.25rem;
	}

	.v h1 :global(.mongol),
	.v .hint :global(.mongol) {
		--leading: 1.4;
		max-height: calc(100dvh - 4rem);
	}

	.v .next {
		flex-direction: row;
		align-items: center;
		align-self: center;
		width: auto;
	}
</style>
