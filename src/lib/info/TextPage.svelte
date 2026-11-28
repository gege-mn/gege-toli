<script lang="ts">
	// One of the site's own texts: about, the editorial policy, the terms,
	// privacy. Across: a title, when it last changed, a table of contents for
	// the long ones, and the text set for reading. On the bichig canvas: the
	// title stands as a bichig column, and the text, which is written in
	// Cyrillic, follows in Cyrillic reading columns, left to right.
	import type { Snippet } from 'svelte';
	import type { RenderedPage } from '#lib/content/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isBichig, isVertical } from '#lib/shell/locale.ts';
	import { sayFormatted } from '#lib/ui/format.ts';
	import Prose from '#lib/ui/Prose.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Message } from '#lib/ui/words.ts';

	type Props = {
		text: RenderedPage;
		/** The route, as bichig has it. */
		path: string;
		/** Its title, as an interface message: the bichig site shows it in the script. */
		title: Message;
		/** A table of contents of its sections, across. */
		toc?: boolean;
		/** What the bichig site shows before the Cyrillic text. */
		before?: Snippet;
	};

	let { text, path, title, toc = false, before }: Props = $props();

	const vertical = isVertical();
	const locale = getLocale();
	const id = $props.id();
	const sections = $derived(text.headings.filter((h) => h.level === 2));
	const updated = $derived(sayFormatted(m.info_updated, { date: { date: text.updated } }));
</script>

<Seo
	title={text.title}
	description={text.description}
	{path}
	type="article"
	data={{
		'@type': 'WebPage',
		name: text.title,
		description: text.description,
		dateModified: text.updated,
		inLanguage: isBichig(locale) ? 'mn-Cyrl' : locale
	}}
/>

{#if vertical}
	<article class="v" aria-labelledby="{id}-title">
		<header class="head">
			<h1 id="{id}-title"><Text of={title} /></h1>
			<p class="updated">
				<time datetime={text.updated}><Text of={updated} /></time>
			</p>
		</header>
		{@render before?.()}
		<p class="note"><Text of={m.info_inCyrillic} /></p>
		<Prose html={text.html} lang="mn-Cyrl" class="reading">
			<p class="cyrillic-title" aria-hidden="true">{text.title}</p>
		</Prose>
	</article>
{:else}
	<article class={['h', toc && sections.length > 1 && 'with-toc']} aria-labelledby="{id}-title">
		<header class="head">
			<h1 id="{id}-title">{text.title}</h1>
			<p class="updated"><time datetime={text.updated}><Text of={updated} /></time></p>
		</header>
		{#if toc && sections.length > 1}
			<nav class="toc" aria-labelledby="{id}-toc">
				<h2 id="{id}-toc">{m.info_contents()}</h2>
				<ol>
					{#each sections as section (section.id)}
						<li><a href="#{section.id}">{section.text}</a></li>
					{/each}
				</ol>
			</nav>
		{/if}
		<Prose html={text.html} class="body" />
	</article>
{/if}

<style>
	h1,
	p {
		margin: 0;
	}

	/* Across: a reading column, and the contents beside it on a wide screen. */
	.h {
		display: grid;
		grid-template-columns: minmax(0, 40rem);
		gap: 2rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.h h1 {
		font-size: clamp(2rem, 4.5vw, 2.75rem);
		font-weight: 400;
		letter-spacing: -0.025em;
		line-height: 1.15;
	}

	.updated {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.toc {
		padding: 1rem 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		font-size: 0.9375rem;
	}

	.toc h2 {
		margin: 0 0 0.5rem;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.toc ol {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.toc a {
		color: var(--color-ink);
		text-decoration: none;
		line-height: 1.4;
	}

	.toc a:hover {
		color: var(--color-acc);
	}

	@media (width >= 64rem) {
		.with-toc {
			grid-template-columns: minmax(0, 40rem) minmax(12rem, 16rem);
			column-gap: clamp(2.5rem, 5vw, 5rem);
		}

		.with-toc .head {
			grid-column: 1;
		}

		.with-toc .toc {
			position: sticky;
			top: calc(var(--bar) + 1rem);
			grid-column: 2;
			grid-row: 2;
			align-self: start;
			max-height: calc(var(--room) - 2rem);
			overflow-y: auto;
		}

		.with-toc :global(.body) {
			grid-column: 1;
			grid-row: 2;
		}
	}

	/* On the canvas, from the left: the title, the day it changed, what the
	   page puts before the text, a note that the text is in Cyrillic, and the
	   text's own columns. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2.25rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v .head {
		display: flex;
		gap: 1rem;
		height: 100%;
	}

	.v h1 {
		font-size: clamp(2rem, min(4.5vw, 6.5vh), 3.25rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
		max-height: 100%;
	}

	.v .updated,
	.v .note {
		height: 100%;
		color: var(--color-dim);
		font-size: 1.0625rem;
	}

	.v .updated :global(.mongol),
	.v .note :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.v :global(.reading) {
		flex: none;
		padding-left: clamp(1rem, 2vw, 1.75rem);
		border-left: 1px solid var(--color-hairline);
	}

	.cyrillic-title {
		font-size: var(--text-xl);
		font-weight: 600;
		line-height: 1.3;
	}
</style>
