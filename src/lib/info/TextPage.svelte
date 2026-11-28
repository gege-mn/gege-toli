<script lang="ts">
	// One of the site's own texts: about, the editorial policy, the terms,
	// privacy. Across: the heading, the day it last changed, the text set for
	// reading, and beside it on a wide screen what the page puts there (the
	// contents of a long text, or `aside`). On the bichig canvas the whole text
	// is bichig, set in the script's own columns after the heading; its
	// Cyrillic, which it was drafted from, is there for screen readers.
	import type { Snippet } from 'svelte';
	import type { RenderedPage } from '#lib/content/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isBichig, isVertical } from '#lib/shell/locale.ts';
	import { sayFormatted } from '#lib/ui/format.ts';
	import Prose from '#lib/ui/Prose.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import type { Message } from '#lib/ui/words.ts';

	type Props = {
		text: RenderedPage & { twin?: string };
		/** The route, as bichig has it. */
		path: string;
		/** Its title, as an interface message: the bichig site shows it in the script. */
		title: Message;
		/** A table of contents of its sections, beside the text on a wide screen. */
		toc?: boolean;
		/** What stands beside the text across, or before it on the canvas. */
		aside?: Snippet;
	};

	let { text, path, title, toc = false, aside }: Props = $props();

	const vertical = isVertical();
	const locale = getLocale();
	const id = $props.id();
	const sections = $derived(text.headings.filter((h) => h.level === 2));
	const contents = $derived(toc && sections.length > 1);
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
		inLanguage: isBichig(locale) ? ['mn-Mong', 'mn-Cyrl'] : locale
	}}
/>

{#snippet day()}
	<p class="updated"><time datetime={text.updated}><Text of={updated} /></time></p>
{/snippet}

{#if vertical}
	<article class="v" aria-labelledby="{id}-title">
		<div id="{id}-title" class="title">
			<ToolHead heading={title}>{@render day()}</ToolHead>
		</div>
		{@render aside?.()}
		<Prose html={text.html} columns aria-hidden class="text" />
		{#if text.twin}
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- the site's own Markdown, escaped by its renderer -->
			<div class="vh" lang="mn-Cyrl">{@html text.twin}</div>
		{/if}
	</article>
{:else}
	<article class={['h', (contents || aside) && 'wide']} aria-labelledby="{id}-title">
		<div id="{id}-title" class="title">
			<ToolHead heading={text.title}>{@render day()}</ToolHead>
		</div>
		{#if contents || aside}
			<div class="side">
				{@render aside?.()}
				{#if contents}
					<nav class="toc" aria-labelledby="{id}-toc">
						<h2 id="{id}-toc">{m.info_contents()}</h2>
						<ol>
							{#each sections as section (section.id)}
								<li><a href="#{section.id}">{section.text}</a></li>
							{/each}
						</ol>
					</nav>
				{/if}
			</div>
		{/if}
		<Prose html={text.html} class="text" />
	</article>
{/if}

<style>
	p {
		margin: 0;
	}

	.updated {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	/* Across: a reading column, and beside it on a wide screen what the page
	   puts there, held while the text scrolls. */
	.h {
		display: grid;
		grid-template-columns: minmax(0, 40rem);
		gap: 2rem;
	}

	.side {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.toc {
		padding: 1rem 1.25rem;
		border-radius: 1.25rem;
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		font-size: 0.9375rem;
	}

	.toc h2 {
		margin: 0 0 0.625rem;
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 500;
	}

	.toc ol {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.toc a {
		display: block;
		padding: 0.3125rem 0.625rem;
		margin-inline: -0.625rem;
		border-radius: 0.625rem;
		color: var(--color-ink);
		text-decoration: none;
		line-height: 1.4;
	}

	.toc a:hover {
		background: var(--color-wash);
		color: var(--color-acc);
	}

	/* On a phone the contents would push the text a screen down: the text's
	   own headings are enough there. */
	@media (width < 64rem) {
		.toc {
			display: none;
		}
	}

	@media (width >= 64rem) {
		.wide {
			grid-template-columns: minmax(0, 40rem) minmax(15rem, 19rem);
			column-gap: clamp(2.5rem, 6vw, 6rem);
		}

		.wide .title {
			grid-column: 1;
		}

		.side {
			position: sticky;
			top: 1.5rem;
			grid-column: 2;
			grid-row: 1 / span 2;
			align-self: start;
			max-height: calc(100dvh - var(--tray) - 3rem);
			overflow-y: auto;
		}

		.wide :global(.text) {
			grid-column: 1;
			grid-row: 2;
		}
	}

	/* On the canvas, from the left: the heading and its day, what the page
	   puts before the text, then the text's own columns. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .title {
		display: flex;
		height: 100%;
	}

	.v .updated :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	/* Physical sides: the text box is itself vertical, where inline-start is its top. */
	.v :global(.text) {
		padding-left: clamp(1.25rem, 2.5vw, 2rem);
		border-left: 1px solid var(--color-hairline);
	}
</style>
