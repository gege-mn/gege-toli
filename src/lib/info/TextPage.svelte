<script lang="ts">
	// One of the site's own texts: about, the editorial policy, the terms, privacy. Its title and
	// the day it last changed, what it says before its first section, and its sections. Across they
	// are parts of the page, and a long text has the list of them beside it where the window has
	// room. In bichig it is one text, as in a book: each section's title stands at the head of its
	// first paragraph, and paragraphs fill the window from the left, band under band.
	import type { RenderedPage, Section } from '#lib/content/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isBichig, isVertical } from '#lib/shell/locale.ts';
	import { sayFormatted } from '#lib/ui/format.ts';
	import { lengthOf } from '#lib/ui/length.ts';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Prose from '#lib/ui/Prose.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message, type Words } from '#lib/ui/words.ts';

	type Props = {
		text: RenderedPage;
		/** The route, as bichig has it. */
		path: string;
		/** Its title, as an interface message: the bichig site shows it in the script. */
		title: Message;
	};

	let { text, path, title }: Props = $props();

	/** With as many sections as this a text is long. */
	const LONG = 6;

	const locale = getLocale();
	const vertical = isVertical();
	const listed = $derived(!vertical && text.sections.length >= LONG);
	const updated = $derived(sayFormatted(m.info_updated, { date: { date: text.updated } }));
	const titled = ({ title: shown, twin }: Section): Words =>
		twin === undefined ? shown : { text: shown, twin };
	/** How many columns a section's title takes, of at most some 13 em each (`h2` below). */
	const columns = (title: string) => (lengthOf(title) > 12 ? 2 : 1);
</script>

<Seo
	title={text.title}
	description={text.description}
	bgTitle={title}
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

<Page {title}>
	{#snippet head()}
		<p class="updated"><time datetime={text.updated}><Text of={updated} /></time></p>
	{/snippet}
	<div class={[vertical ? 'v' : 'h', listed && 'listed']}>
		{#if listed}
			<nav aria-label={spoken(m.info_contents)}>
				<ol>
					{#each text.sections as section (section.id)}
						<li><a href="#{section.id}">{section.title}</a></li>
					{/each}
				</ol>
			</nav>
		{/if}
		<article>
			<Prose html={text.intro} />
			{#each text.sections as section (section.id)}
				{#if vertical}
					<section aria-labelledby={section.id} style:--columns={columns(section.title)}>
						<h2 id={section.id}><Text of={titled(section)} /></h2>
						<Prose html={section.html} />
					</section>
				{:else}
					<Part id={section.id} title={titled(section)}><Prose html={section.html} /></Part>
				{/if}
			{/each}
		</article>
	</div>
</Page>

<style>
	.updated {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	article {
		min-width: 0;
	}

	.h article {
		display: grid;
		gap: 3rem;
		max-width: 40rem;
	}

	/* The blocks alone make its lines, whose own height is nothing. */
	.v article {
		container-type: inline-size;
		line-height: 0;
	}

	section {
		--title: calc(var(--columns) * 1.875rem);
		display: inline;
	}

	h2 {
		--down: 20rem;
		--weight: var(--bold);
		display: inline-block;
		margin: 0 1.25rem 2rem 0.75rem;
		font-size: 1.5rem;
		font-weight: 600;
		line-height: 1.25;
		vertical-align: top;
	}

	section :global(.prose > :first-child:not(ul, ol)),
	section :global(.prose > :is(ul, ol):first-child > :first-child) {
		--beside: calc(var(--title) + 2rem);
	}

	/* A title goes where its first paragraph goes, which has the room for it at its left: so no
	   title is left alone at the end of a line. */
	@supports (anchor-scope: all) and (right: anchor(left)) {
		.v article {
			position: relative;
		}

		section {
			anchor-scope: --first;
		}

		h2 {
			position: absolute;
			top: anchor(top);
			right: calc(anchor(left) + 1.25rem);
			position-anchor: --first;
			margin: 0;
		}

		section :global(.prose > :first-child:not(ul, ol)),
		section :global(.prose > :is(ul, ol):first-child > :first-child) {
			margin-left: var(--beside);
			anchor-name: --first;
		}
	}

	nav {
		display: none;
	}

	@media (width >= 64rem) {
		.listed {
			display: grid;
			grid-template-columns: minmax(0, 40rem) minmax(0, 18rem);
			gap: clamp(3rem, 8vw, 7rem);
		}

		.listed article {
			grid-area: 1 / 1;
		}

		nav {
			position: sticky;
			top: 2rem;
			display: block;
			grid-area: 1 / 2;
			align-self: start;
		}
	}

	ol {
		display: grid;
		gap: 0.625rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	nav a {
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.4;
		text-decoration: none;
	}

	nav a:hover {
		color: var(--color-acc);
	}
</style>
