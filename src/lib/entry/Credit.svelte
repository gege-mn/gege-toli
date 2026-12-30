<script lang="ts">
	// Whose the meanings over it are: toli.query.mn's, with the contributors who changed them, or
	// those who wrote them here; each with the licence they are under.
	import { m } from '#lib/paraglide/messages.js';
	import type { Person } from '#lib/server/people.ts';
	import { getLocale, isVertical } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, MEANINGS } from '#lib/shell/site.ts';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Credit } from './senses.ts';

	type Props = { credit: Credit; people: Readonly<Record<number, Person>> };

	let { credit, people }: Props = $props();

	const vertical = isVertical();
</script>

{#snippet names(ids: readonly number[])}
	{#each ids as id, i (id)}
		{#if i > 0 && !vertical},{/if}
		<PersonName person={people[id] ?? { id, name: null }} link />
	{/each}
{/snippet}

{#snippet licence({ name, href }: { name: string; href: string })}
	{#if !vertical}·{/if}
	<a class="licence" {href} rel="license" lang="en">{name}</a>
{/snippet}

<p class={['credit', vertical && 'v']} lang={vertical ? undefined : getLocale()}>
	{#if credit.changed}
		<span>
			<a href={MEANINGS.href} lang="en">
				{MEANINGS.name}
			</a>{#if credit.changed.length > 0 && !vertical},{/if}
			{#if credit.changed.length > 0}
				<Text of={m.entry_changedBy} />
				{@render names(credit.changed)}
			{/if}
			{@render licence(MEANINGS.licence)}
		</span>
	{/if}
	{#if credit.wrote.length > 0}
		<span>{@render names(credit.wrote)} {@render licence(DATA_LICENCE)}</span>
	{/if}
</p>

<style>
	.credit {
		margin: 0.5rem 0 0;
		color: var(--color-dim);
		font-size: 0.875rem;
		line-height: 1.5;
	}

	span {
		display: block;
	}

	a,
	.credit :global(.person) {
		color: inherit;
		font-weight: 400;
		text-decoration: none;
	}

	a:hover,
	.credit :global(a.person:hover) {
		color: var(--color-acc);
	}

	.licence {
		white-space: nowrap;
	}

	/* Names in the script stand, and what is written across begins at their top. */
	.v > span {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0.25rem 0.625rem;
	}
</style>
