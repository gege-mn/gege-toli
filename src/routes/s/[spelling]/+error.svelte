<script lang="ts">
	// A spelling no entry has: what was asked, that the dictionary has no such
	// word, and a search for it or a way to suggest it, as the search page says
	// when it finds nothing.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { PLACEHOLDER } from '#lib/search/examples.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Stage from '#lib/ui/Stage.svelte';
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
	<span class="mark"><Icon name="search" size={22} /></span>
	{#if missing && spelling}<p class="typed" lang="mn">«{spelling}»</p>{/if}
	<h1><Text of={missing ? m.spelling_noneTitle : m.pageError} /></h1>
	<div class="rest">
		<p class="hint"><Text of={missing ? m.spelling_noneHint : m.errorHint} /></p>
		<div class="field"><SearchBox q={spelling} placeholder={PLACEHOLDER} /></div>
		{#if missing}
			<span class="new">
				<Button label={m.search_noneNew} href={localize('/new')} icon="plus" variant="primary" />
			</span>
		{/if}
	</div>
	<Stage />
</section>

<style>
	h1,
	p {
		margin: 0;
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 1rem;
		background: var(--color-wash);
		color: var(--color-dim);
	}

	.typed {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.hint {
		color: var(--color-dim);
	}

	.h {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
		max-width: 42rem;
		padding-top: clamp(0.5rem, 4vh, 2.5rem);
	}

	.h .typed {
		margin-top: 0.5rem;
		font-size: var(--text-xl);
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.25rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.h .hint {
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.rest {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
		width: 100%;
	}

	.field {
		width: 100%;
		padding-top: 0.25rem;
	}

	/* In columns, from the left: what was asked and what happened, then the
	   field in its column, why, and what to do. */
	.v {
		--field: 100%;
		display: flex;
		align-items: flex-start;
		gap: clamp(0.75rem, 2vw, 1.25rem);
		flex: 1;
		height: 100%;
	}

	.v .mark {
		display: none;
	}

	.v .typed {
		font-size: 1.5rem;
		white-space: nowrap;
		writing-mode: vertical-lr;
	}

	.v h1 {
		font-size: clamp(1.875rem, min(3.4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v .hint {
		font-size: 1.125rem;
	}

	.v h1 :global(.mongol) {
		--leading: 1.4;
		max-height: calc(var(--room) - 0.25rem);
	}

	.v .rest {
		flex: none;
		flex-direction: row;
		gap: clamp(0.75rem, 2vw, 1.25rem);
		width: auto;
		height: 100%;
	}

	.v .field {
		width: auto;
		height: 100%;
		padding-top: 0;
	}

	.v .hint :global(.mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	/* A phone on its side: the question and the field on the first screen. */
	@media (height < 34rem) {
		.h {
			gap: 0.5rem;
			padding-top: 0;
		}

		.h .mark {
			display: none;
		}

		.h .typed {
			margin-top: 0;
		}

		.h .rest {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.75rem;
		}

		.h .hint {
			flex: 1 0 100%;
		}

		.h .field {
			flex: 1 1 20rem;
			width: auto;
			padding-top: 0;
		}
	}
</style>
