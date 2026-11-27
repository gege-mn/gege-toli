<script lang="ts">
	// About: across, the text itself. On the bichig canvas, first its short
	// summary in the script, the count of words, and where to read on; then
	// the whole text, in Cyrillic.
	import { aboutBichig } from '#lib/content/index.ts';
	import TextPage from '#lib/info/TextPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/shell/locale.ts';
	import { phrase } from '#lib/shell/text.ts';
	import Button from '#lib/ui/Button.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const summary = aboutBichig.map((s) => ({ text: phrase(s.roman), twin: s.cyrillic }));
	const READ_ON: { path: string; label: Message }[] = [
		{ path: '/download', label: m.navDownload },
		{ path: '/contributors', label: m.info_peopleTitle },
		{ path: '/policy', label: m.policyTitle },
		{ path: '/terms', label: m.termsTitle },
		{ path: '/privacy', label: m.privacyTitle }
	];
</script>

<TextPage text={data.text} path="/about" title={m.info_aboutTitle}>
	{#snippet before()}
		<p class="count">
			<Figure of={sayNumber(data.words)} class="number" />
			<Text of={m.info_wordsLabel} />
		</p>
		<div class="summary">
			{#each summary as sentence (sentence.twin)}
				<p><Text of={sentence} /></p>
			{/each}
		</div>
		<nav class="read-on" aria-label={spoken(m.info_aboutLinks)}>
			{#each READ_ON as link (link.path)}
				<Button href={localize(link.path)} label={link.label} variant="quiet" />
			{/each}
		</nav>
	{/snippet}
</TextPage>

<style>
	p {
		margin: 0;
	}

	/* The total stands by itself, large, with its word under it. */
	.count {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		height: 100%;
		color: var(--color-acc);
		font-size: 1.25rem;
	}

	.count :global(.number) {
		font-size: clamp(2.25rem, min(5vw, 7vh), 3.5rem);
		--leading: 1;
	}

	.summary {
		display: flex;
		gap: 1.25rem;
		height: 100%;
		font-size: clamp(1.25rem, min(2.4vw, 3.2vh), 1.625rem);
	}

	.summary :global(.mongol) {
		--leading: 1.75;
		max-height: 100%;
	}

	.read-on {
		display: flex;
		align-items: flex-start;
		gap: 0.25rem;
	}
</style>
