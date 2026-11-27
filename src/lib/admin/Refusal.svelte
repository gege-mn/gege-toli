<script lang="ts">
	// Why an action was refused: the reason in the page's language, and the
	// domain's own words under it as detail, as they are written (English).
	import { isVertical } from '#lib/shell/locale.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import { REFUSAL, type RefusalCode } from './labels.ts';

	type Props = { code: string; problems?: readonly string[] };

	let { code, problems = [] }: Props = $props();

	const vertical = isVertical();
	const label = $derived(REFUSAL[(code in REFUSAL ? code : 'invalid') as RefusalCode]);
</script>

<Notice tone="error" text={label}>
	{#if problems.length > 0}
		<ul class={['detail', vertical && 'v']} lang="en">
			{#each problems as problem, i (i)}<li>{problem}</li>{/each}
		</ul>
	{/if}
</Notice>

<style>
	.detail {
		margin: 0.25rem 0 0;
		padding-left: 1.125rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	/* Latin words in a column, laid on their side as the script's columns run. */
	.v {
		max-height: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
		writing-mode: vertical-lr;
	}
</style>
