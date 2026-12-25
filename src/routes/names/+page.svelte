<script lang="ts">
	// The proper names, by what they name: a group of things under its heading, and in it each kind
	// with how many there are, which leads to the page that lists them.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import { groupLabel, namesLabel } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
</script>

<Seo
	title={spoken(m.part_names)}
	bgTitle={m.part_names}
	description={m.seo_names()}
	path="/names"
/>

<Page title={m.part_names}>
	<div class={['groups', vertical ? 'v' : 'h']}>
		{#each data.groups as { group, names } (group)}
			<section aria-labelledby="names-{group}">
				<h2 id="names-{group}"><Text of={groupLabel(group)} /></h2>
				<ul>
					{#each names as { name, count } (name)}
						<li>
							<a href={localize(`/names/${name}`)}>
								<span class="what"><Text of={namesLabel(name)} /></span>
								<span class="figure">{formatCount(count)}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</Page>

<style>
	.groups {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
		gap: 2.5rem clamp(2rem, 5vw, 4.5rem);
	}

	h2 {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	ul {
		margin: 0.5rem 0 0;
		padding: 0;
		list-style: none;
	}

	a {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1.5rem;
		padding-block: 0.375rem;
		color: var(--color-ink);
		font-size: 1.1875rem;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.what::first-letter {
		text-transform: uppercase;
	}

	.figure {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 2.5rem 2.75rem;
	}

	.v section {
		display: flex;
		gap: 0.75rem;
	}

	.v h2 {
		font-size: 1.0625rem;
	}

	.v ul {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 0.875rem;
		margin: 0;
	}

	.v a {
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		padding: 0;
		font-size: 1.4375rem;
	}

	.v :global(.mongol) {
		--leading: 1.3;
		white-space: nowrap;
	}
</style>
