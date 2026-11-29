<script lang="ts">
	// Why an action was refused, and what of it, in the page's language.
	import { isVertical } from '#lib/shell/locale.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { REFUSAL, type RefusalCode } from './labels.ts';
	import { problemTexts } from './problems.ts';

	type Props = { code: string; problems?: readonly string[] };

	let { code, problems = [] }: Props = $props();

	const vertical = isVertical();
	const label = $derived(REFUSAL[(code in REFUSAL ? code : 'invalid') as RefusalCode]);
	const details = $derived(problemTexts(problems));
</script>

<Notice tone="error" text={label}>
	{#if details.length > 0}
		<ul class={['detail', vertical && 'v']}>
			{#each details as detail, i (i)}<li><Text of={detail} /></li>{/each}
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

	.v {
		display: flex;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
