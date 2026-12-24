<script lang="ts">
	// The pages of a list as links, each with an address of its own, in a row under it. On the
	// bichig site the numbers lie on their side, as every number does.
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
				<Icon name="chevron-left" size={18} />
				<Text of={m.previous} centre class="word" />
			</a>
		{:else}
			<span class="step" aria-hidden="true">
				<Icon name="chevron-left" size={18} />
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
				<Icon name="chevron-right" size={18} />
			</a>
		{:else}
			<span class="step" aria-hidden="true">
				<Text of={m.next} centre class="word" />
				<Icon name="chevron-right" size={18} />
			</span>
		{/if}
	</nav>
{/if}

<style>
	.pagination,
	ol {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.125rem;
	}

	.pagination {
		margin-left: -0.75rem;
	}

	ol {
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
		gap: 0.25rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		color: var(--color-dim);
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	span.step {
		opacity: 0.4;
	}

	.number {
		position: relative;
	}

	.number[aria-current] {
		color: var(--color-ink);
	}

	.number[aria-current]::after {
		content: '';
		position: absolute;
		right: 0.75rem;
		bottom: 0.375rem;
		left: 0.75rem;
		height: 2px;
		background: var(--color-acc);
	}

	.gap {
		min-width: 1.5rem;
		padding-inline: 0;
	}

	.upright .step {
		padding-inline: 0.375rem;
		font-size: 1.1875rem;
	}

	.upright .number,
	.upright .gap {
		min-width: 2.25rem;
		padding: 0.5rem 0.375rem;
		writing-mode: vertical-lr;
		text-orientation: mixed;
	}

	.upright .number[aria-current]::after {
		inset: 0.625rem auto 0.625rem 0.125rem;
		width: 2px;
		height: auto;
	}
</style>
