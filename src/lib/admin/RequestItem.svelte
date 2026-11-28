<script lang="ts">
	// A request that waits for a second editor: what it asks, about whom, who
	// asked and when, and why.
	import type { Contributor } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { RoleRequest } from '#lib/server/editorial/people.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { sayDate } from '#lib/ui/format.ts';
	import FreeText from './FreeText.svelte';
	import { REQUEST } from './labels.ts';
	import PersonName from './PersonName.svelte';

	type Props = {
		request: RoleRequest;
		names: Record<number, Contributor['name'] | null>;
		/** Name the person it is about: off on that person's own page. */
		subject?: boolean;
	};

	let { request, names, subject = true }: Props = $props();

	const vertical = isVertical();
</script>

<div class={['item', vertical && 'v']}>
	<span class="what">
		<Badge label={REQUEST[request.action]} tone="warn" icon="review" />
		{#if subject}<PersonName id={request.subject} name={names[request.subject]} />{/if}
	</span>
	<span class="meta">
		<Text of={m.admin_askedBy} />
		<PersonName id={request.firstBy} name={names[request.firstBy]} />
		<span class="figure date"><Figure of={sayDate(request.createdAt)} /></span>
	</span>
	{#if request.reason}<FreeText text={request.reason} />{/if}
</div>

<style>
	.item {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.375rem;
		min-width: 0;
	}

	.what {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
		font-size: 1.0625rem;
	}

	.item > :global(q) {
		color: var(--color-ink);
		font-size: 0.9375rem;
		line-height: 1.5;
	}

	.meta {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.375rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.date {
		color: var(--color-dim);
	}

	.v {
		flex-direction: row;
		gap: 0.625rem;
		max-height: 100%;
	}

	.v .what,
	.v .meta {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 12rem;
	}
</style>
