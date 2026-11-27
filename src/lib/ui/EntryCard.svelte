<script lang="ts">
	// An entry as a link: its bichig, its Cyrillic and romanization, and the
	// shape of its review status. Across the words stand beside the script; in
	// the bichig site they lie in columns after it.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import type { Status } from '#lib/words.ts';
	import Bichig from './Bichig.svelte';
	import Card from './Card.svelte';
	import Icon from './Icon.svelte';
	import { spoken, type Message } from './words.ts';

	type Props = {
		entry: { id: number; bichig: string; roman: string; cyrillic: string[]; status: Status };
		as?: 'div' | 'li';
		size?: 'md' | 'lg';
		class?: string;
	};

	let { entry, as = 'div', size = 'lg', class: className }: Props = $props();

	const vertical = isVertical();
	const STATUS: Record<Status, Message> = {
		ruled: m.statusRuled,
		proposed: m.statusProposed,
		unreviewed: m.statusUnreviewed,
		rejected: m.statusRejected
	};
</script>

<Card
	href={localize(`/w/${entry.id}`)}
	{as}
	pad="sm"
	class={['entry-card', vertical ? 'v' : 'h', className].filter(Boolean).join(' ')}
>
	<Bichig text={entry.bichig} twin={entry.cyrillic[0]} {size} class="script" />
	<span class="words">
		<span class="cyrillic" lang="mn-Cyrl" aria-hidden="true">{entry.cyrillic.join(', ')}</span>
		<span class="roman" lang="mn-Latn">{entry.roman}</span>
	</span>
	<span class={['state', entry.status]}>
		<Icon name={entry.status} size={16} />
		<span class="vh">{spoken(STATUS[entry.status])}</span>
	</span>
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

	:global(.entry-card .script) {
		color: var(--color-ink);
		max-height: 6rem;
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
	}

	.roman {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-style: italic;
	}

	.state {
		display: inline-flex;
		margin-left: auto;
		color: var(--color-dim);
	}

	.state.ruled {
		color: var(--color-ok);
	}

	.state.proposed {
		color: var(--color-info);
	}

	.state.rejected {
		color: var(--color-danger);
	}

	/* In columns: the script, then its words lying in two short columns. */
	:global(.entry-card.v) {
		align-items: flex-start;
		gap: 0.625rem;
	}

	:global(.entry-card.v .script) {
		max-height: 10rem;
	}

	:global(.entry-card.v) .words {
		flex-direction: row;
		gap: 0.25rem;
		max-height: 10rem;
	}

	:global(.entry-card.v) .cyrillic,
	:global(.entry-card.v) .roman {
		writing-mode: vertical-lr;
		white-space: nowrap;
		font-size: 0.875rem;
	}

	:global(.entry-card.v) .state {
		margin: auto 0 0;
	}
</style>
