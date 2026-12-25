<script lang="ts">
	// What is more than one word, a kind to a page: paired words, idioms, proverbs, those that begin
	// with a letter.
	import { m } from '#lib/paraglide/messages.js';
	import Index from '#lib/shelf/Index.svelte';
	import Rack from '#lib/shelf/Rack.svelte';
	import { localize } from '#lib/shell/locale.ts';
	import { PARTS } from '#lib/shell/nav.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const part = $derived(PARTS.find(({ part }) => part === data.kind) ?? PARTS[0]);
	const address = (letter: string) => `${part.path}?letter=${encodeURIComponent(letter)}`;
	const title = $derived(spoken(part.label));
</script>

<Seo
	title={data.asked ? `${data.letter.toUpperCase()} · ${title}` : title}
	bgTitle={part.label}
	description={m.seo_kinds({ what: title })}
	path={data.asked ? address(data.letter) : part.path}
/>

<Page title={part.label}>
	{#snippet head()}
		{#if data.letters.length > 1}
			<Index
				label={m.names_letters}
				letters={data.letters.map((letter) => ({
					letter: letter.toUpperCase(),
					href: localize(address(letter)),
					current: letter === data.letter
				}))}
			/>
		{/if}
	{/snippet}
	<Rack
		words={data.entries.map((entry) => ({
			id: entry.id,
			bichig: entry.bichig,
			caption: entry.cyrillic[0]
		}))}
		columns={data.kind === 'pair' ? 2 : 4}
	/>
</Page>
