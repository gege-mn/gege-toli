<script lang="ts">
	// Everyone who has worked on the dictionary, most first. Across, a row
	// each; on the bichig canvas, a strip each, the name standing in its
	// column, read left to right.
	import { roleLabel } from '#lib/info/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';
	import Pagination from '#lib/ui/Pagination.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const id = $props.id();
	const at = (page: number) =>
		localize(page === 1 ? '/contributors' : `/contributors?page=${page}`);
</script>

<Seo
	title={m.seoInfoContributorsTitle()}
	description={m.seoInfoContributorsDescription()}
	path={data.page === 1 ? '/contributors' : `/contributors?page=${data.page}`}
/>

<section class={['people', vertical ? 'v' : 'h']} aria-labelledby="{id}-title">
	<header class="intro">
		<h1 id="{id}-title"><Text of={m.info_peopleTitle} /></h1>
		<p class="lead"><Text of={m.info_peopleLead} /></p>
		{#if data.total > 0}<p class="order"><Text of={m.info_peopleOrder} /></p>{/if}
	</header>

	{#if data.items.length === 0}
		<EmptyState icon="user" title={m.info_noPeople} text={m.info_noPeopleHint}>
			{#snippet action()}
				<Button href={localize('/suggestions')} label={m.navSuggestions} variant="primary" />
			{/snippet}
		</EmptyState>
	{:else}
		<ol class="list">
			{#each data.items as person (person.id)}
				<li class="person">
					<p class="name"><PersonName {person} link /></p>
					{#if person.role}<Badge label={roleLabel(person.role)} tone="accent" />{/if}
					<dl class="tally">
						<div>
							<dt><Text of={m.info_accepted} /></dt>
							<dd><Figure of={sayNumber(person.accepted)} class="number" /></dd>
						</div>
						<div>
							<dt><Text of={m.info_reviews} /></dt>
							<dd><Figure of={sayNumber(person.reviews)} class="number" /></dd>
						</div>
					</dl>
				</li>
			{/each}
		</ol>
		<Pagination page={data.page} pages={data.pages} href={at} />
	{/if}
</section>

<style>
	h1,
	p,
	ol,
	dl,
	dd {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.name :global(a) {
		color: var(--color-ink);
		font-weight: 500;
		text-decoration: none;
	}

	.name :global(a:hover) {
		color: var(--color-acc);
	}

	dt {
		color: var(--color-dim);
	}

	/* Across: a row each, the name and role, and the counts at the right. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .intro {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 40rem;
	}

	.h h1 {
		font-size: clamp(2rem, 4.5vw, 2.75rem);
		font-weight: 400;
		letter-spacing: -0.025em;
		line-height: 1.15;
	}

	.h .lead {
		color: var(--color-dim);
		font-size: var(--text-lg);
	}

	.h .order {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.h .list {
		border-top: 1px solid var(--color-hairline);
	}

	.h .person {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.5rem 1.25rem;
		padding: 0.875rem 0.25rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .name {
		font-size: 1.0625rem;
	}

	.h .tally {
		display: flex;
		gap: 1.5rem;
	}

	.h .tally div {
		display: flex;
		flex-direction: column-reverse;
		align-items: flex-end;
		min-width: 6.5rem;
	}

	.h dt {
		font-size: 0.8125rem;
	}

	.h dd {
		font-size: var(--text-lg);
		font-variant-numeric: tabular-nums;
		font-weight: 500;
	}

	@media (width < 36rem) {
		.h .person {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		.h .tally {
			grid-column: 1 / -1;
			justify-content: flex-start;
		}

		.h .tally div {
			align-items: flex-start;
			min-width: 0;
		}
	}

	/* On the canvas: the heading's columns, then a strip a person, each the
	   name, the role and the counts side by side. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v .intro,
	.v .list,
	.v .person,
	.v .tally,
	.v .tally div {
		display: flex;
		align-items: flex-start;
		height: 100%;
	}

	.v .intro {
		gap: 1rem;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(2rem, min(4.5vw, 6.5vh), 3.25rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
	}

	.v .lead,
	.v .order {
		color: var(--color-dim);
		font-size: 1.125rem;
	}

	.v .list {
		gap: 0;
	}

	.v .person {
		gap: 0.625rem;
		padding: 0 1rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .name {
		font-size: 1.5rem;
	}

	.v .tally,
	.v .tally div {
		gap: 0.375rem;
	}

	.v .tally div {
		flex-direction: column;
	}

	.v dt {
		font-size: 0.9375rem;
	}

	.v dd :global(.number) {
		color: var(--color-acc);
		font-size: 1.25rem;
	}
</style>
