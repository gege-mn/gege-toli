<script lang="ts">
	// Pages of a list, as links, so each page has its own address. Across they
	// run in a row; in the bichig site down a column, the earlier pages above.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import { numeral } from './format.ts';
	import Icon from './Icon.svelte';
	import { pageItems } from './pagination.ts';
	import Text from './Text.svelte';
	import { say, spoken, type Label } from './words.ts';

	type Props = {
		/** The page shown, from 1. */
		page: number;
		pages: number;
		/** The address of a page. */
		href: (page: number) => string;
		label?: Label;
		class?: string;
	};

	let { page, pages, href, label = m.pages, class: className }: Props = $props();

	const vertical = isVertical();
	const items = $derived(pageItems(page, pages));
</script>

{#if pages > 1}
	<nav class={['pagination', vertical && 'upright', className]} aria-label={spoken(label)}>
		{#if page > 1}
			<a class="step" href={href(page - 1)} rel="prev">
				<Icon name={vertical ? 'chevron-up' : 'chevron-left'} size={18} />
				<Text of={m.previous} centre class="word" />
			</a>
		{:else}
			<span class="step" aria-hidden="true">
				<Icon name={vertical ? 'chevron-up' : 'chevron-left'} size={18} />
				<Text of={m.previous} centre class="word" />
			</span>
		{/if}
		<ol>
			{#each items as item, i (item ?? `gap-${i}`)}
				<li>
					{#if item === null}
						<span class="gap" aria-hidden="true">…</span>
					{:else if item === page}
						<a
							class="number"
							href={href(item)}
							aria-current="page"
							aria-label={spoken(say(m.pageNumber, { page: item }))}
						>
							{numeral(item)}
						</a>
					{:else}
						<a
							class="number"
							href={href(item)}
							aria-label={spoken(say(m.pageNumber, { page: item }))}
						>
							{numeral(item)}
						</a>
					{/if}
				</li>
			{/each}
		</ol>
		{#if page < pages}
			<a class="step" href={href(page + 1)} rel="next">
				<Text of={m.next} centre class="word" />
				<Icon name={vertical ? 'chevron-down' : 'chevron-right'} size={18} />
			</a>
		{:else}
			<span class="step" aria-hidden="true">
				<Text of={m.next} centre class="word" />
				<Icon name={vertical ? 'chevron-down' : 'chevron-right'} size={18} />
			</span>
		{/if}
	</nav>
{/if}

<style>
	.pagination {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
	}

	ol {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.step,
	.number,
	.gap {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		border-radius: var(--radius-sm);
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-variant-numeric: tabular-nums;
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		background: var(--color-wash);
		color: var(--color-acc);
	}

	a:focus-visible {
		border-radius: var(--radius-sm);
	}

	span.step {
		color: var(--color-dim);
		opacity: 0.5;
	}

	.number[aria-current] {
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.gap {
		min-width: 1.5rem;
		padding-inline: 0;
		color: var(--color-dim);
	}

	/* Down a column: the numbers stand upright, in their own boxes. A column
	   too long for the window goes on in the next one, beside it, rather than
	   off the bottom; the height is the window's, since the page around it
	   has none of its own to give. */
	.upright,
	.upright ol {
		flex-direction: column;
		flex-wrap: wrap;
		align-content: flex-start;
		max-height: calc(var(--room) - 2rem);
	}

	.upright .step {
		flex-direction: column;
		padding: 0.75rem 0.5rem;
		font-weight: 400;
	}

	.upright :global(.word) {
		--leading: 1.4;
	}

	.upright .gap {
		min-height: 1.5rem;
		writing-mode: vertical-lr;
	}
</style>
