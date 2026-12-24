<script lang="ts">
	// Words a person typed (a reason), as they wrote them.
	import { langOf } from '#lib/ui/html.ts';

	type Props = { text: string; class?: string };

	let { text, class: className }: Props = $props();

	// Tagged by the script it is in, so a screen reader reads it in the right
	// language: the page's own (bichig, on the bichig site) is rarely what was typed.
	const lang = $derived(langOf(text));
</script>

<q class={['quoted', className]} dir="auto" {lang}>{text}</q>
