<script lang="ts">
	// An entry in a rollback's plan: the entry as it stands, then only what would be otherwise,
	// what it is now dim and what it becomes in ink; then what of the person's is undone or left
	// (`children`): at its right where there is room, else under it.
	import type { Snippet } from 'svelte';
	import Compared from '#lib/editorial/Compared.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { EntryLook } from '#lib/server/admin/rollback.ts';
	import Column from '#lib/shelf/Column.svelte';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { statusLabel } from '#lib/ui/format.ts';
	import { hyphenated } from '#lib/ui/hyphen.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';

	type Props = {
		/** None where the entry is not to be found. */
		now: EntryLook | null;
		after?: EntryLook;
		children: Snippet;
	};

	let { now, after = now ?? undefined, children }: Props = $props();

	const vertical = isVertical();
	const forms = (e: EntryLook) => e.cyrillic.join('; ');
</script>

{#snippet turn(what: Snippet<[EntryLook]>, from: EntryLook, to: EntryLook)}
	<p class="turn">
		<del><span class="vh">{spoken(m.ed_before)}: </span>{@render what(from)}</del>
		<span class="arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></span>
		<ins><span class="vh">{spoken(m.ed_after)}: </span>{@render what(to)}</ins>
	</p>
{/snippet}

{#snippet status(e: EntryLook)}<Text of={statusLabel(e.status)} />{/snippet}
{#snippet cyrillic(e: EntryLook)}<span lang="mn-Cyrl">{forms(e)}</span>{/snippet}

<div class={['item', vertical ? 'v' : 'h']}>
	{#if now && after}
		{@const href = localize(`/w/${now.id}`)}
		{#if vertical}
			<a class="word" {href}><Column bichig={now.bichig} caption={forms(now)} columns={3} /></a>
		{:else}
			<a class="word" {href} tabindex="-1" aria-hidden="true">
				<Spelling text={now.bichig} columns={3} />
			</a>
			<a class="name" {href} lang="mn-Cyrl">{hyphenated(forms(now))}</a>
		{/if}
		<div class="becomes">
			{#if now.bichig !== after.bichig}<Compared before={now} {after} columns={3} />{/if}
			{#if forms(now) !== forms(after)}{@render turn(cyrillic, now, after)}{/if}
			{#if now.status !== after.status}{@render turn(status, now, after)}
			{:else}<p class="as-is">{@render status(now)}</p>{/if}
		</div>
	{/if}
	<div class="theirs">{@render children()}</div>
</div>

<style>
	p {
		margin: 0;
	}

	a {
		color: var(--color-ink);
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.becomes {
		--max: 1.5rem;
		--room: 7.5rem;
		--across: 14rem;
		display: grid;
		gap: 0.375rem;
		align-content: start;
		justify-items: start;
		min-width: 0;
	}

	.turn {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.5rem;
	}

	del,
	.arrow,
	.as-is {
		color: var(--color-dim);
	}

	del,
	ins {
		text-decoration: none;
	}

	.arrow {
		display: inline-flex;
		align-self: center;
	}

	.theirs {
		display: grid;
		gap: 0.375rem;
		align-content: start;
		min-width: 0;
	}

	.h {
		display: grid;
		grid-template-columns: 3.25rem minmax(0, 1fr);
		gap: 0.25rem 1rem;
	}

	.h > * {
		grid-column: 2;
	}

	.h .word {
		--max: 1.375rem;
		--room: 7.5rem;
		--across: 3.25rem;
		grid-row: 1 / span 3;
		grid-column: 1;
		justify-self: center;
	}

	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	/* Where the list is wide enough, what is undone or left stands at the right of it. */
	@container (width >= 36rem) {
		.h {
			grid-template-columns: 3.25rem minmax(0, 1fr) minmax(0, 15rem);
			column-gap: 1.25rem;
		}

		.h .theirs {
			grid-row: 1 / span 3;
			grid-column: 3;
		}
	}

	.v {
		display: flex;
		gap: 0.75rem 1.25rem;
	}

	.v .word {
		--column: 5.5rem;
		--script: 1.5rem;
		--hung: 8.5rem;
		flex: none;
		width: var(--column);
		margin-top: -0.875rem;
	}

	.v :is(.becomes, .theirs) {
		--down: 11rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem;
		font-size: 1.125rem;
	}

	/* On a phone what would be otherwise, and under it what is undone, beside the word. */
	@media (width < 48rem) {
		.v {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			column-gap: 1rem;
		}

		.v .word {
			grid-row: 1 / span 2;
		}

		.v :is(.becomes, .theirs) {
			grid-column: 2;
		}
	}

	.v .turn {
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	.v .arrow {
		align-self: flex-start;
		margin-top: 0.25rem;
	}

	.v :global(.mongol.text) {
		--leading: 1.35;
	}
</style>
