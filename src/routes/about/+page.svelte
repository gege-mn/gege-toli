<script lang="ts">
	// About: the text itself, and beside it the dictionary's mark on its
	// canvas with the count of words it holds, the same live count every page
	// shows.
	import TextPage from '#lib/info/TextPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Stat from '#lib/ui/Stat.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
</script>

<TextPage text={data.text} path="/about" title={m.info_aboutTitle}>
	{#snippet aside()}
		<div class={['count', vertical && 'v']}>
			<Stat value={data.words} label={m.info_wordsLabel} />
		</div>
	{/snippet}
</TextPage>

<style>
	.count {
		display: flex;
		align-items: flex-start;
	}

	.v {
		height: 100%;
	}
</style>
