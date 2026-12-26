<script lang="ts">
	// What a spelling was and what it becomes, side by side at one size: the old one dim, the new
	// one in ink, the letters where they part marked in both. Many letters are drawn alike, so
	// each has its romanization under it, marked the same way. What holds it sets the size, as it
	// does for a `Spelling`: `--max`, `--room`, `--across`.
	import { m } from '#lib/paraglide/messages.js';
	import { lacking } from '#lib/shell/faces.ts';
	import { differs } from '#lib/ui/differ.ts';
	import { spoken } from '#lib/ui/words.ts';
	import { marked } from './marked.ts';

	type Spelling = { bichig: string; roman: string };

	type Props = {
		before: Spelling;
		after: Spelling;
		/** How many columns a phrase may stand in. */
		columns?: number;
		/** The romanization under each. */
		latin?: boolean;
	};

	let { before, after, columns = 1, latin = true }: Props = $props();

	const sides = $derived([
		{
			is: 'del',
			said: `${spoken(m.ed_before)}: ${before.roman}`,
			script: marked(before.bichig, after.bichig, columns),
			latin: differs(before.roman, after.roman)
		},
		{
			is: 'ins',
			said: `${spoken(m.ed_after)}: ${after.roman}`,
			script: marked(after.bichig, before.bichig, columns),
			latin: differs(after.roman, before.roman)
		}
	]);
	const length = $derived(Math.max(...sides.map((side) => side.script.length)));
	const lines = $derived(sides.reduce((sum, side) => sum + side.script.lines.length, 0));
	const lacks = $derived(lacking(before.bichig + after.bichig));
</script>

<div class={['compared', lacks]} style:--length={length.toFixed(2)} style:--lines={lines}>
	{#each sides as side (side.is)}
		<svelte:element this={side.is} class="side">
			<span class="vh">{side.said}</span>
			<!-- eslint-disable svelte/no-at-html-tags -- escaped by scriptHtml -->
			<span class="script mongol" lang="mn-Mong" aria-hidden="true">
				{#each side.script.lines as line, i (i)}<span class="column">{@html line}</span>{/each}
			</span>
			<!-- eslint-enable svelte/no-at-html-tags -->
			{#if latin}<span class="latin" lang="mn-Latn" aria-hidden="true">
					{side.latin[0]}{#if side.latin[1]}<mark>{side.latin[1]}</mark>{/if}{side.latin[2]}
				</span>{/if}
		</svelte:element>
	{/each}
</div>

<style>
	/* The gap between the two is a third of a column. */
	.compared {
		--size: min(
			var(--max),
			calc(var(--room) / var(--length) / var(--stretch) / 1.05),
			calc(var(--across) / (var(--lines) + 0.33) / 1.3)
		);
		display: flex;
		gap: calc(var(--size) * 0.43);
	}

	.side {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.625rem;
		min-width: 0;
		text-decoration: none;
	}

	/* A solid dim ink: a translucent one shows the seams of the joins. */
	del {
		--mark: var(--color-danger);
		color: color-mix(in srgb, var(--color-ink) 45%, var(--color-paper));
	}

	ins {
		--mark: var(--color-acc);
		color: var(--color-ink);
	}

	.script {
		--leading: 1.3;
		font-size: var(--size);
		white-space: nowrap;
	}

	.column {
		display: block;
	}

	.script :global(.differs) {
		color: var(--mark);
	}

	.latin {
		color: var(--color-dim);
		font-size: 0.9375rem;
		overflow-wrap: anywhere;
	}

	mark {
		background: none;
		color: var(--mark);
		font-weight: 600;
	}
</style>
