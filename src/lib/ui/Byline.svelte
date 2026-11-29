<script lang="ts">
	// Who did something and when, said one way on every page: "name · date".
	// The name in ink, linked to their page; the dot and the date dim. A date
	// that takes a line of its own drops its dot. On the
	// bichig site the two stand as columns side by side, the gap their dot.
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

<span class={['byline', vertical ? 'v' : 'h', person && 'signed', className]}>
	{#if person}
		<PersonName {person} link class="who" />
	{/if}
	<span class="at">
		{#if person}<span class="dot" aria-hidden="true">·</span>{/if}
		<When {at} {time} class="when" />
	</span>
</span>

<style>
	.byline {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		color: var(--color-dim);
	}

	.byline :global(.who) {
		color: var(--color-ink);
		font-weight: 500;
	}

	.byline :global(a.who:hover) {
		color: var(--color-acc);
	}

	.h :global(.when),
	.h .at {
		white-space: nowrap;
	}

	/* The dot hangs in a margin before the date, as wide as the one each line
	   starts with, which is cut off: so it shows only between the two. The cut
	   leaves room for the name's focus ring. */
	.h.signed {
		--dot: 0.875rem;
		margin-left: calc(-1 * var(--dot));
		clip-path: inset(-0.5rem -0.5rem -0.5rem calc(var(--dot) - 0.25rem));
	}

	/* No space of the markup's between the dot and the date. */
	.h .at {
		display: inline-flex;
		align-items: baseline;
	}

	.h.signed > :global(.who) {
		margin-left: var(--dot);
	}

	.h .dot {
		display: inline-block;
		width: var(--dot);
		font-size: 0;
		text-align: center;
	}

	/* Drawn, not set: a letter cut off here would still be one outside its card. */
	.h .dot::before {
		content: '';
		display: inline-block;
		border: 0.09375rem solid currentColor;
		border-radius: 50%;
		vertical-align: 0.25rem;
	}

	.v {
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.v :global(.who:not(:has(.mongol))),
	.v :global(.when) {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .at {
		display: contents;
	}

	.v .dot {
		display: none;
	}
</style>
