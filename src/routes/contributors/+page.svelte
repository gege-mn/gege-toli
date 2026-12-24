<script lang="ts">
	// Everyone who has worked on the dictionary, most first: their name, and on one line their role
	// and what they have done, counted.
	import Tally from '#lib/editorial/Tally.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import { roleLabel } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Pagination from '#lib/ui/Pagination.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const path = (page: number) => (page === 1 ? '/contributors' : `/contributors?page=${page}`);
	const counts = (person: (typeof data.items)[number]) => [
		{ label: m.info_imported, n: data.imported?.by === person.id ? data.imported.count : 0 },
		{ label: m.info_reviews, n: person.reviews },
		{ label: m.info_accepted, n: person.accepted },
		{ label: m.info_changes, n: person.changes }
	];
</script>

<Seo
	title={m.seoInfoContributorsTitle()}
	description={m.seoInfoContributorsDescription()}
	bgTitle={m.info_peopleTitle}
	bgDescription={m.info_peopleLead}
	path={path(data.page)}
/>

<Page title={m.info_peopleTitle} lead={m.info_peopleLead}>
	{#if data.items.length === 0}
		<EmptyState title={m.info_noPeople} text={m.info_noPeopleHint}>
			{#snippet action()}<Act label={m.navSuggestions} href={localize('/suggestions')} />{/snippet}
		</EmptyState>
	{:else}
		<ol class={[vertical ? 'v' : 'h']}>
			{#each data.items as person (person.id)}
				<li>
					<PersonName {person} link class="name" />
					<Tally
						first={person.role && person.role !== 'contributor'
							? roleLabel(person.role)
							: undefined}
						counts={counts(person)}
					/>
				</li>
			{/each}
		</ol>
		<Pagination page={data.page} pages={data.pages} href={(page: number) => localize(path(page))} />
	{/if}
</Page>

<style>
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		border-top: 1px solid var(--color-hairline);
	}

	ol :global(a.name) {
		font-weight: 600;
	}

	.h li {
		display: grid;
		justify-items: start;
		gap: 0.125rem;
		padding-block: 1rem;
	}

	.h :global(.name) {
		font-size: 1.25rem;
		line-height: 1.4;
	}

	/* Hung from the line over them, as many side by side as fit. */
	.v {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		row-gap: 1.75rem;
	}

	.v li {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1rem 1rem 0 0.25rem;
	}

	.v :global(.name) {
		flex: none;
		font-size: 1.5rem;
	}

	.v :global(.name .mongol) {
		--leading: 1.25;
		max-height: 14rem;
	}
</style>
