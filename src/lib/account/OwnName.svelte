<script lang="ts">
	// A person's whole name as it is seen: standing in script, and in Cyrillic and Latin beside it.
	// Never in a frame: a framed name can read as a death notice.
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { fullIn, type NameValues } from './name.ts';

	type Props = { values: NameValues };

	let { values }: Props = $props();

	const cyrillic = $derived(fullIn(values, 'cyrillic'));
	const latin = $derived(fullIn(values, 'latin'));
</script>

<div class="own-name">
	<!-- Read out in Cyrillic, where the person has given it. -->
	<div aria-hidden={cyrillic ? 'true' : undefined}>
		<Spelling text={fullIn(values, 'bichig')} columns={2} />
	</div>
	{#if cyrillic || latin}
		<div class="across">
			{#if cyrillic}<p lang="mn-Cyrl">{cyrillic}</p>{/if}
			{#if latin}<p class="latin" lang="mn-Latn">{latin}</p>{/if}
		</div>
	{/if}
</div>

<style>
	.own-name {
		--max: 2.25rem;
		--room: 13rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
	}

	/* Beside the script where the longest of names fits there, and under it where it does not. */
	.across {
		display: grid;
		flex: 1 1 12rem;
		gap: 0.125rem;
		min-width: 0;
		font-size: 1.25rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}

	.latin {
		color: var(--color-dim);
		font-size: 1.0625rem;
	}
</style>
