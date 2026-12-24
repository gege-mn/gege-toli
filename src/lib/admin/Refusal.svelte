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
		<ul class={[vertical && 'v']}>
			{#each details as detail, i (i)}<li><Text of={detail} /></li>{/each}
		</ul>
	{/if}
</Notice>

<style>
	ul {
		display: grid;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		color: var(--color-dim);
		list-style: none;
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
	}
</style>
