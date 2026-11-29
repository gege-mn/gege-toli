<script lang="ts">
	// A page that could not be shown: its number in Latin digits, what
	// happened, and a way on. A missing page offers the search, since most
	// who reach one were looking for a word; a closed one, signing in; a
	// failed one, trying again.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { PLACEHOLDER, SHORT_PLACEHOLDER } from '#lib/search/examples.ts';
	import { delocalize, isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Stage from '#lib/ui/Stage.svelte';
	import Text from '#lib/ui/Text.svelte';

	const vertical = isVertical();
	const text = $derived(
		page.status === 404
			? { seo: m.seoNotFoundTitle, title: m.pageNotFound, hint: m.notFoundHint }
			: page.status === 403
				? { seo: m.seoForbiddenTitle, title: m.pageForbidden, hint: m.forbiddenHint }
				: { seo: m.seoErrorTitle, title: m.pageError, hint: m.errorHint }
	);
	const here = $derived(delocalize(page.url.pathname));
	const signedIn = $derived(Boolean((page.data as { user?: unknown }).user));
	const signIn = $derived(localize(`/signin?redirectTo=${encodeURIComponent(here)}`));
</script>

<Seo title={text.seo()} bgTitle={text.title} bgDescription={text.hint} path={here} index={false} />

<section class={['error', vertical ? 'v' : 'h']}>
	<p class="status" lang="en">{page.status}</p>
	<div class="words">
		<h1><Text of={text.title} /></h1>
		<p class="hint"><Text of={text.hint} /></p>
	</div>
	{#if page.status === 404}
		<div class="search" data-scrolls>
			<p class="label"><Text of={m.errorSearch} /></p>
			<SearchBox placeholder={PLACEHOLDER} short={SHORT_PLACEHOLDER} />
		</div>
	{/if}
	<div class="actions">
		{#if page.status === 403}
			{#if !signedIn}
				<Button label={m.signIn} href={signIn} icon="user" variant="primary" />
			{/if}
			<Button label={m.policyTitle} href={localize('/policy')} icon="book" />
		{:else if page.status >= 500}
			<Button label={m.errorReload} href={page.url.pathname + page.url.search} variant="primary" />
		{/if}
		<Button
			label={m.goHome}
			href={localize('/')}
			icon="home"
			variant={page.status === 404 || page.status === 403 ? 'secondary' : 'quiet'}
		/>
	</div>
	<Stage />
</section>

<style>
	h1,
	p {
		margin: 0;
	}

	.error {
		display: flex;
	}

	.status {
		color: var(--color-acc);
		font-size: clamp(3.5rem, 9vw, 5.5rem);
		font-weight: 250;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.04em;
		line-height: 1;
	}

	.words {
		display: flex;
		gap: 0.5rem;
	}

	h1 {
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.hint,
	.label {
		color: var(--color-dim);
	}

	.search {
		display: flex;
		gap: 0.625rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	/* Across: down the page, left-aligned. */
	.h {
		flex-direction: column;
		align-items: flex-start;
		gap: 1.5rem;
		max-width: 40rem;
	}

	.h .words {
		flex-direction: column;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
	}

	.h .hint {
		font-size: 1.0625rem;
	}

	.h .search {
		flex-direction: column;
		align-self: stretch;
	}

	/* A phone on its side: the search on the first screen, clear of the tray. */
	@media (height < 34rem) {
		.h {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.75rem 1.5rem;
			padding-top: 0;
		}

		.h .search,
		.h .actions {
			grid-column: 1 / -1;
		}
	}

	/* In columns, from the left, each part pinned to the top: the number
	   lies on its side as any Latin run does in a column, what happened, the
	   search, which lies flat as fields do, and where to go. */
	.v {
		flex: 1;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v .status {
		writing-mode: vertical-lr;
	}

	.v .words,
	.v .search,
	.v .actions {
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.875rem, 3.4vw, 2.75rem);
		font-weight: 400;
		letter-spacing: 0;
	}

	.v .hint,
	.v .label {
		font-size: 1.0625rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	.v .search :global(form) {
		width: min(22rem, calc(100vw - var(--rail) - 4 * var(--space)));
	}

	@media (width < 40rem) {
		.v h1 {
			font-size: 1.75rem;
		}

		.v .words {
			min-width: calc(100vw - var(--rail) - var(--space) - 4.75rem);
		}
	}

	/* A phone held upright has the height to stand one line under another, and
	   so the width for the whole field beside them. */
	@media (width < 40rem) and (height >= 40rem) {
		.v .words {
			flex-direction: column;
			min-width: 0;
		}

		.v .words :global(.mongol) {
			max-height: calc(var(--room) / 2);
		}

		.v .search {
			flex-direction: column-reverse;
		}

		.v .search :global(form) {
			width: calc(100vw - var(--rail) - 2 * var(--space) - 9rem);
		}
	}
</style>
