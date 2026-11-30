<script lang="ts">
	// Searches to try, one in each script, each a link to its results.
	import { m } from '#lib/paraglide/messages.js';
	import { EXAMPLES } from '#lib/search/examples.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import Text from './Text.svelte';

	type Props = { class?: string };

	let { class: className }: Props = $props();

	const vertical = isVertical();
	const id = $props.id();
	const href = (q: string) => localize(`/search?q=${encodeURIComponent(q)}`);
</script>

<div class={['examples', vertical && 'v', className]}>
	<p class="label" {id}><Text of={m.search_examples} /></p>
	<ul aria-labelledby={id}>
		{#each EXAMPLES as example (example.q)}
			<li>
				<a class={['chip', example.script]} href={href(example.q)}>
					{#if example.script === 'bichig'}
						<Bichig text={example.q} twin="монгол" size="0.875rem" />
					{:else}
						<span lang={example.script === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn'}>{example.q}</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.examples {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
	}

	.label {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.875rem;
		border: 1px solid var(--color-hairline);
		border-radius: 999px;
		color: var(--color-ink);
		font-size: 0.9375rem;
		text-decoration: none;
		transition:
			border-color 0.18s,
			color 0.18s;
	}

	.chip:hover {
		border-color: var(--color-acc);
		color: var(--color-acc);
	}

	/* One height for every chip, the bichig one's: a word of the script
	   stands taller than a line of Latin. */
	.chip {
		min-height: 3.25rem;
	}

	/* The word of script stands in a round chip as tall as the others, not a
	   narrow pill. */
	.chip.bichig {
		min-width: 3.25rem;
		padding: 0.25rem;
	}

	/* On the bichig site the same row turned: the label at the head of a column,
	   the chips under it, each a pill with its word down its middle. */
	.v,
	.v ul {
		flex-direction: column;
		flex-wrap: nowrap;
	}

	.v {
		gap: 0.875rem;
	}

	.v .label {
		font-size: 1.0625rem;
	}

	.v .label :global(.mongol) {
		--leading: 1.3;
	}

	.v .chip {
		min-width: 3.25rem;
		min-height: 3.25rem;
		padding: 0.875rem 0.375rem;
		font-size: 1rem;
		writing-mode: vertical-lr;
	}

	.v .chip :global(.bichig) {
		font-size: 1.125rem !important;
	}

	/* A phone on its side: the label beside the chips, two over two. */
	@media (height < 34rem) {
		.v {
			flex-direction: row;
			align-items: flex-start;
		}

		.v ul {
			display: grid;
			grid-template-rows: repeat(2, auto);
			grid-auto-flow: column;
		}
	}
</style>
