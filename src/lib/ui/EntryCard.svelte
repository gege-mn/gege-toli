<script lang="ts">
	// An entry as a link: its bichig, its Cyrillic and romanization, and its
	// review status when it has one. The script is sized from its length. Across the words stand beside the script; in
	// the bichig site they lie in columns after it.
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import type { Status } from '#lib/words.ts';
	import Bichig from './Bichig.svelte';
	import Card from './Card.svelte';
	import Icon from './Icon.svelte';
	import { letterLength } from './length.ts';
	import StatusBadge from './StatusBadge.svelte';

	type Props = {
		entry: { id: number; bichig: string; roman: string; cyrillic: string[]; status: Status };
		as?: 'div' | 'li';
		class?: string;
	};

	let { entry, as = 'div', class: className }: Props = $props();

	const vertical = isVertical();
</script>

<Card
	href={localize(`/w/${entry.id}`)}
	{as}
	pad="sm"
	class={['entry-card', vertical ? 'v' : 'h', className].filter(Boolean).join(' ')}
>
	<span class="script" style:--length={letterLength(entry.bichig)}>
		<Bichig text={entry.bichig} twin={entry.cyrillic[0]} size="var(--glyph)" />
	</span>
	<span class="words">
		<span class="cyrillic" lang="mn-Cyrl" aria-hidden="true">{entry.cyrillic.join(', ')}</span>
		<span class="roman" lang="mn-Latn">{entry.roman}</span>
	</span>
	{#if entry.status !== 'unreviewed'}
		<span class="state"><StatusBadge status={entry.status} /></span>
	{/if}
	{#if !vertical}<span class="on"><Icon name="arrow-right" size={16} /></span>{/if}
</Card>

<style>
	:global(.entry-card) {
		position: relative;
		align-items: center;
	}

	:global(.entry-card.h) {
		flex-direction: row;
		gap: 0.875rem;
	}

	.script {
		--glyph: clamp(1rem, calc(4.5rem / var(--length)), 1.5rem);
		display: flex;
		flex: none;
		justify-content: center;
		min-width: 2rem;
		color: var(--color-ink);
	}

	.script :global(.bichig) {
		max-height: none;
		line-height: 1.15;
		white-space: nowrap;
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		min-width: 0;
	}

	.cyrillic {
		color: var(--color-ink);
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.roman {
		color: var(--color-dim);
		font-size: 0.875rem;
		overflow-wrap: anywhere;
	}

	.state {
		display: inline-flex;
	}

	.on {
		display: inline-flex;
		flex: none;
		margin-left: auto;
		color: var(--color-dim);
	}

	:global(.entry-card:hover) :is(.on, .cyrillic) {
		color: var(--color-acc);
	}

	/* In columns: the script, then its words lying in two short columns. */
	:global(.entry-card.v) {
		align-items: flex-start;
		gap: 0.625rem;
	}

	:global(.entry-card.v) .script {
		--glyph: clamp(1.125rem, calc(13rem / var(--length)), 2.25rem);
	}

	:global(.entry-card.v) .words {
		flex-direction: row;
		gap: 0.25rem;
	}

	:global(.entry-card.v) .cyrillic,
	:global(.entry-card.v) .roman {
		writing-mode: vertical-lr;
		white-space: nowrap;
		font-size: 0.875rem;
	}
</style>
