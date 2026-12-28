<script lang="ts">
	// A set phrase in a list of them: what it says, which leads to its own entry where it has one,
	// then what it means and, dim, how it is used.
	import type { Phrase } from '#lib/definitions.ts';
	import { localize } from '#lib/shell/locale.ts';

	type Props = { phrase: Phrase; entry?: { id: number } };

	let { phrase, entry }: Props = $props();
</script>

<li lang="mn-Cyrl">
	{#if entry}<a href={localize(`/w/${entry.id}`)}>{phrase.text}</a>{:else}<b>{phrase.text}</b>{/if}
	{#if phrase.meaning}<span>{phrase.meaning}</span>{/if}
	{#if phrase.examples}<span class="examples">{phrase.examples.join('; ')}</span>{/if}
</li>

<style>
	li {
		color: color-mix(in srgb, var(--color-ink) 78%, var(--color-paper));
		overflow-wrap: anywhere;
	}

	a,
	b {
		margin-right: 0.125rem;
		font-weight: 600;
	}

	b {
		color: var(--color-ink);
	}

	a {
		color: var(--color-acc);
		text-decoration: none;
	}

	a:hover {
		color: var(--color-ink);
	}

	.examples {
		display: block;
		color: var(--color-dim);
	}
</style>
