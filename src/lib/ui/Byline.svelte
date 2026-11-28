<script lang="ts">
	// Who did something and when, said one way on every page: "name · date".
	// The name in ink, linked to their page; the dot and the date dim. On the
	// bichig site the two stand as columns a little apart, the dot between.
	// Without a person (an import nobody signed) only the date is said.
	import type { FullName } from '#lib/people.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import PersonName from './PersonName.svelte';
	import When from './When.svelte';

	type Props = {
		person?: { id: number; name?: FullName | null } | null;
		/** An ISO time, or a `YYYY-MM-DD` day. */
		at: string;
		/** Says the time of day too. */
		time?: boolean;
		class?: string;
	};

	let { person, at, time = false, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<span class={['byline', vertical ? 'v' : 'h', className]}>
	{#if person}
		<PersonName {person} link class="who" />
		<span class="dot" aria-hidden="true">·</span>
	{/if}
	<When {at} {time} class="when" />
</span>

<style>
	.byline {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.375rem;
		color: var(--color-dim);
	}

	.byline :global(.who) {
		color: var(--color-ink);
		font-weight: 500;
	}

	.byline :global(a.who:hover) {
		color: var(--color-acc);
	}

	.h :global(.when) {
		white-space: nowrap;
	}

	.v {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		gap: 0.5rem;
	}

	.v :global(.who:not(:has(.mongol))),
	.v :global(.when) {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .dot {
		line-height: 1;
	}
</style>
