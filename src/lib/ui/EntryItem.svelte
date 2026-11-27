<script lang="ts">
	// One entry in a list (a search, a "which one?", the changes): its bichig
	// standing small, its Cyrillic and romanization beside it, its review
	// status, and a way to the entry that replaces a rejected one. It lies
	// across in both modes; on the bichig site the list around it flows in
	// columns. The whole card leads to the entry.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import Icon from './Icon.svelte';
	import StatusBadge from './StatusBadge.svelte';
	import type { EntrySummary } from './entry.ts';
	import Text from './Text.svelte';

	type Props = {
		entry: EntrySummary;
		/** Where it leads; the entry's page by default. */
		href?: string;
		/** A line under the words: the form a search matched, what a change was. */
		note?: Snippet;
		size?: 'sm' | 'md' | 'lg';
		class?: string;
	};

	let { entry, href, note, size = 'md', class: className }: Props = $props();

	const vertical = isVertical();
	const to = $derived(href ?? localize(`/w/${entry.id}`));
	const script = $derived(size === 'sm' ? 'md' : size === 'md' ? 'lg' : 'xl');
</script>

<div class={['entry', entry.status, `size-${size}`, vertical && 'v', className]}>
	<a class="main" href={to}>
		<span class="script" aria-hidden="true"><Bichig text={entry.bichig} size={script} /></span>
		<span class="words">
			<span class="cyrillic" lang="mn-Cyrl">{entry.cyrillic.join(', ')}</span>
			<span class="roman" lang="mn-Latn">{entry.roman}</span>
		</span>
	</a>
	<div class="side">
		<StatusBadge status={entry.status} />
	</div>
	{#if note}<div class="note">{@render note()}</div>{/if}
	{#if entry.replacedBy !== undefined}
		<a class="replaced" href={localize(`/w/${entry.replacedBy}`)}>
			<Icon name="arrow-right" size={16} />
			<Text of={m.search_replacedBy} />
		</a>
	{/if}
</div>

<style>
	.entry {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 0.5rem 0.75rem;
		min-width: 0;
		padding: 0.875rem 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		transition: border-color 0.18s;
	}

	.entry:hover {
		border-color: var(--color-acc);
	}

	.entry:has(.main:focus-visible) {
		outline: 2px solid var(--color-acc);
		outline-offset: 3px;
	}

	.main {
		display: flex;
		align-items: flex-start;
		gap: 0.875rem;
		min-width: 0;
		color: inherit;
		text-decoration: none;
		outline: none;
	}

	/* The card is the link: what is not another link inside it leads to the entry. */
	.main::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-lg);
	}

	.script {
		display: flex;
		flex: none;
		justify-content: center;
		min-width: 2.25rem;
		color: var(--color-acc);
	}

	.script :global(.bichig) {
		line-height: 1.1;
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		min-width: 0;
		padding-top: 0.125rem;
	}

	.cyrillic {
		overflow-wrap: anywhere;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.3;
	}

	.roman {
		overflow-wrap: anywhere;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-style: italic;
	}

	.size-sm .cyrillic {
		font-size: 1rem;
	}

	.size-lg .cyrillic {
		font-size: 1.375rem;
	}

	.side {
		display: flex;
		justify-content: flex-end;
	}

	.note {
		grid-column: 1 / -1;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.replaced {
		position: relative;
		z-index: 1;
		grid-column: 1 / -1;
		display: inline-flex;
		align-items: center;
		justify-self: start;
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: none;
	}

	.replaced:hover {
		text-decoration: underline;
	}

	/* Rejected: still there to be found, but not to be used. */
	.rejected {
		border-style: dashed;
		background: transparent;
	}

	/* Dimmed with a solid colour, not opacity, so it still reads at 4.5:1. */
	.rejected .script,
	.rejected .cyrillic {
		color: var(--color-dim);
	}

	.rejected .cyrillic {
		text-decoration: line-through;
		text-decoration-thickness: 1px;
	}

	/* On the bichig site the card keeps its row; a word of the interface in it
	   stands in its own column. */
	.v .replaced {
		align-items: flex-start;
		padding: 0.25rem 0;
	}

	.v .replaced :global(.mongol) {
		--leading: 1.3;
		max-height: 8rem;
		font-size: 1rem;
	}
</style>
