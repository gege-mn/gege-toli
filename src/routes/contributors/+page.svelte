<script lang="ts">
	// Everyone who has worked on the dictionary, most first. Across, a row
	// each; on the bichig canvas, a strip each, the name standing in its
	// column, read left to right.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { roleLabel, sayNumber } from '#lib/ui/format.ts';
	import type { Message } from '#lib/ui/words.ts';
	import Pagination from '#lib/ui/Pagination.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import { ROLE_TONE } from '#lib/ui/roles.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const id = $props.id();
	/** What a person has done, counted, leaving out what they have not. */
	const counts = (person: (typeof data.items)[number]) =>
		(
			[
				{ label: m.info_imported, n: data.imported?.by === person.id ? data.imported.count : 0 },
				{ label: m.info_reviews, n: person.reviews },
				{ label: m.info_accepted, n: person.accepted },
				{ label: m.info_changes, n: person.changes }
			] satisfies { label: Message; n: number }[]
		).filter((c) => c.n > 0);
	const at = (page: number) =>
		localize(page === 1 ? '/contributors' : `/contributors?page=${page}`);
</script>

<Seo
	title={m.seoInfoContributorsTitle()}
	description={m.seoInfoContributorsDescription()}
	bgTitle={m.info_peopleTitle}
	bgDescription={m.info_peopleLead}
	path={data.page === 1 ? '/contributors' : `/contributors?page=${data.page}`}
/>

<section class={['people', vertical ? 'v' : 'h']} aria-labelledby="{id}-title">
	<header class="intro">
		<h1 id="{id}-title"><Text of={m.info_peopleTitle} /></h1>
		<p class="lead"><Text of={m.info_peopleLead} /></p>
	</header>

	{#if data.items.length === 0}
		<EmptyState icon="user" title={m.info_noPeople} text={m.info_noPeopleHint}>
			{#snippet action()}
				<Button href={localize('/suggestions')} label={m.navSuggestions} variant="primary" />
			{/snippet}
		</EmptyState>
	{:else}
		<p class="order"><Text of={m.info_peopleOrder} /></p>
		<ol class="list">
			{#each data.items as person (person.id)}
				<li class="person">
					<p class="who">
						<span class="name"><PersonName {person} link /></span>
						{#if person.role}<Badge
								label={roleLabel(person.role)}
								tone={ROLE_TONE[person.role]}
							/>{/if}
					</p>
					<dl class="tally">
						{#each counts(person) as count (count.label)}
							<div>
								<dt><Text of={count.label} /></dt>
								<dd><Figure of={sayNumber(count.n)} class="number" /></dd>
							</div>
						{/each}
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
		font-weight: 600;
		text-decoration: none;
	}

	.name :global(a:hover) {
		color: var(--color-acc);
	}

	dt,
	.order {
		color: var(--color-dim);
	}

	/* Across: the heading, then a row each: the name and role, the counts at
	   the right, as titem ranks its names. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .intro {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	.h .lead {
		max-width: 46rem;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.h .order {
		font-size: 0.875rem;
	}

	.h .list {
		margin-top: -0.75rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h .person {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 2rem;
		min-height: 4rem;
		padding: 0.875rem 0.25rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .who {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.75rem;
		font-size: 1.125rem;
	}

	.h .tally {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 2rem;
	}

	.h .tally div {
		display: flex;
		flex-direction: column-reverse;
		align-items: flex-end;
	}

	.h dt {
		font-size: 0.8125rem;
	}

	.h dd {
		font-size: 1.25rem;
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	@media (width < 36rem) {
		.h .tally div {
			align-items: flex-start;
		}
	}

	/* On the canvas: the heading's columns, then a strip a person, each the
	   name, the role and the counts side by side. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .intro,
	.v .list,
	.v .person,
	.v .who,
	.v .tally,
	.v .tally div {
		display: flex;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .intro {
		flex: none;
		gap: 0.875rem;
		padding-top: 0.25rem;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		max-height: var(--room);
	}

	.v h1 {
		--leading: 1.2;
		font-size: clamp(1.875rem, 3.4vw, 2.75rem);
		font-weight: 400;
	}

	.v .lead {
		font-size: 1.0625rem;
	}

	.v .order {
		flex: none;
		font-size: 0.9375rem;
	}

	/* Strips under one another where the column holds more than one. */
	.v .list {
		display: grid;
		flex: none;
		grid-template-rows: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		align-items: stretch;
		height: 100%;
		max-height: var(--room);
	}

	.v .person {
		gap: 0.75rem;
		min-height: 0;
		padding: 0 1.25rem 0 1rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .who {
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
	}

	.v .name {
		font-size: 1.5rem;
	}

	.v .tally {
		gap: 0.5rem;
	}

	/* A tall window: a strip has the room's height, the name at its head and
	   the counts at its foot. */
	@media (height >= 40rem) {
		.v .person {
			flex-direction: column;
			align-items: center;
			justify-content: space-between;
			height: var(--room);
		}
	}

	.v .tally div {
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.v dt {
		font-size: 0.9375rem;
	}

	.v dd :global(.number) {
		color: var(--color-acc);
		font-size: 1.25rem;
	}

	@media (height < 34rem) {
		.v .who {
			flex-direction: row;
			align-items: flex-start;
		}
	}
</style>
