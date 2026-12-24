<script lang="ts">
	// A request that waits for a second editor: about whom, what it asks, who
	// asked and when, and why; then what can be done with it.
	import type { Snippet } from 'svelte';
	import type { Contributor } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { RoleRequest } from '#lib/server/editorial/people.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import FreeText from './FreeText.svelte';
	import { REQUEST } from './labels.ts';
	import PersonName from './PersonName.svelte';
	import RoleStep from './RoleStep.svelte';

	type Props = {
		request: RoleRequest;
		names: Record<number, Contributor['name'] | null>;
		/** Name the person it is about: off on that person's own page. */
		subject?: boolean;
		children?: Snippet;
	};

	let { request, names, subject = true, children }: Props = $props();

	const vertical = isVertical();
</script>

<div class={['request', vertical ? 'v' : 'h']}>
	<p class="what">
		{#if subject}<PersonName id={request.subject} name={names[request.subject]} />{/if}
		<span><Text of={REQUEST[request.action]} /></span>
		{#if request.action === 'demote' && request.toRole}
			<span class="dim"><RoleStep from={request.fromRole} to={request.toRole} /></span>
		{/if}
	</p>
	<p class="asked dim">
		<span class="by">
			<Text of={m.admin_askedBy} />
			<PersonName id={request.firstBy} name={names[request.firstBy]} />
		</span>
		<When at={request.createdAt} />
	</p>
	{#if request.reason}<p class="why"><FreeText text={request.reason} /></p>{/if}
	{@render children?.()}
</div>

<style>
	p {
		margin: 0;
	}

	.dim {
		color: var(--color-dim);
	}

	.what,
	.asked,
	.by {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
	}

	.by {
		gap: 0.375rem;
	}

	.asked {
		font-size: 0.9375rem;
	}

	.why {
		max-width: 40rem;
		line-height: 1.5;
	}

	.h {
		display: grid;
		gap: 0.375rem;
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
	}

	.v .what,
	.v .asked {
		align-items: flex-start;
		font-size: 1.1875rem;
	}

	.v .by {
		flex-direction: column;
		align-items: center;
	}

	.v :global(.mongol) {
		--leading: 1.3;
	}
</style>
