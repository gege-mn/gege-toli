<script lang="ts">
	// One of the site's own texts: about, the editorial policy, the terms, privacy. Its title and
	// the day it last changed, what it says before its first section, and its sections as parts of
	// the page. Across, a long one has the list of them beside it where the window has room.
	import type { RenderedPage, Section } from '#lib/content/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isBichig, isVertical } from '#lib/shell/locale.ts';
	import { sayFormatted } from '#lib/ui/format.ts';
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
				<Part id={section.id} title={titled(section)}><Prose html={section.html} /></Part>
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
		display: grid;
		gap: 3rem;
		min-width: 0;
	}

	.h article {
		max-width: 40rem;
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
