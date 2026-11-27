<script lang="ts">
	// Words a person typed (a reason, a note), shown as they wrote them: across
	// as a line; in the bichig site laid on their side in a column, as Cyrillic
	// and Latin are among the script's columns.
	import { isVertical } from '#lib/shell/locale.ts';

	type Props = { text: string; class?: string };

	let { text, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<q class={['free', vertical && 'v', className]} dir="auto">{text}</q>

<style>
	.free {
		color: var(--color-ink);
		overflow-wrap: anywhere;
	}

	.v {
		display: inline-block;
		max-height: 100%;
		writing-mode: vertical-lr;
		line-height: 1.45;
	}
</style>
