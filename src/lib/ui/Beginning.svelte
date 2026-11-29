<script lang="ts">
	// The import the dictionary began with, as one line of its history: tens of
	// thousands of `word.import` events read as what they were, the day the
	// dictionary opened with its words, and how many of them are words: the
	// count every other page shows leaves out the rejected spellings. It closes a list of changes, oldest
	// last, and leads to those events in the log.
	import type { FullName } from '#lib/people.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { sayFormatted } from './format.ts';
	import Icon from './Icon.svelte';
	import PersonName from './PersonName.svelte';
	import Text from './Text.svelte';
	import When from './When.svelte';

	type Props = {
		/** From `foundation()` in `src/lib/server/history.ts`. */
		of: {
			count: number;
			at: string;
			actor: { id: number; name?: FullName | null };
			last: number;
			/** How it splits: words, and entries now rejected as wrong spellings. */
			words?: number;
			rejected?: number;
		};
		as?: 'div' | 'li';
	};

	let { of, as = 'div' }: Props = $props();

	const vertical = isVertical();
</script>

<svelte:element this={as} class={['beginning', vertical ? 'v' : 'h']}>
	<span class="tile" aria-hidden="true"><Icon name="book" size={24} /></span>
	<span class="text">
		<strong><Text of={sayFormatted(m.changes_began, { count: { number: of.count } })} /></strong>
		{#if of.rejected && of.words !== undefined}
			<span class="split">
				<Text
					of={sayFormatted(m.changes_beganSplit, {
						words: { number: of.words },
						rejected: { number: of.rejected }
					})}
				/>
			</span>
		{/if}
		<span class="meta">
			<PersonName person={of.actor} link class="who" />
			<When at={of.at} class="when" />
		</span>
		<a class="see" href={localize(`/log?before=${of.last + 1}`)}>
			<Text of={m.changes_beganSee} />
		</a>
	</span>
</svelte:element>

<style>
	.beginning {
		display: flex;
		gap: 1rem;
		border-radius: 1.25rem;
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		list-style: none;
	}

	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 0.875rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.text {
		display: flex;
		min-width: 0;
	}

	strong {
		font-weight: 600;
	}

	.split {
		font-size: 0.9375rem;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.625rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.meta :global(.who) {
		color: var(--color-ink);
		font-weight: 400;
	}

	.see {
		color: var(--color-acc);
		font-size: 0.9375rem;
		text-decoration: none;
	}

	.see:hover {
		text-decoration: underline;
	}

	.h {
		align-items: flex-start;
		padding: 1.125rem 1.25rem;
	}

	.h .text {
		flex-direction: column;
		gap: 0.375rem;
	}

	.h strong {
		font-size: 1.125rem;
	}

	/* As in Byline: a date that takes a line of its own drops its dot. */
	.h .meta {
		--dot: 1.25rem;
		column-gap: 0;
		margin-left: calc(-1 * var(--dot));
		clip-path: inset(-0.5rem -0.5rem -0.5rem calc(var(--dot) - 0.25rem));
	}

	.h .meta :global(.who) {
		margin-left: var(--dot);
	}

	.h .meta :global(.when) {
		white-space: nowrap;
	}

	.h .meta :global(.when)::before {
		content: '·';
		display: inline-block;
		width: var(--dot);
		text-align: center;
	}

	.v {
		flex: none;
		flex-direction: column;
		align-items: center;
		align-self: flex-start;
		max-height: 100%;
		padding: 1rem 0.75rem;
	}

	.v .text,
	.v .meta {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 0.625rem;
		max-height: 100%;
	}

	.v .meta {
		flex-direction: column;
		align-items: center;
	}

	@media (height < 34rem) {
		.v .meta {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	.v strong {
		--leading: 1.3;
		font-size: 1.375rem;
		font-weight: 400;
	}

	/* Under its tile, and over its edges. */
	.beginning.v :global(.mongol) {
		max-height: calc(var(--room) - 6rem);
	}
</style>
