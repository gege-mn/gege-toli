<script lang="ts">
	// A text from its Markdown, set for reading. Across: paragraphs, lists and quotes. In bichig
	// each paragraph and each item of a list is a block of columns; the blocks stand beside one
	// another and go on underneath where the room ends. A paragraph with more columns than a
	// narrow window has room for gets taller ones: how long it runs (`--long`) comes with it from
	// the renderer. Links are not underlined there: a rule beside a column reads as a stroke.
	import { isVertical } from '#lib/shell/locale.ts';

	/** `html` is from `renderMarkdown`, which escapes everything it is given. */
	let { html }: { html: string } = $props();
</script>

<div class={['prose', isVertical() ? 'v' : 'h']}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- the site's own Markdown, escaped by its renderer -->
	{@html html}
</div>

<style>
	.prose {
		color: var(--color-ink);
	}

	.prose :global(:is(p, ul, ol, blockquote)) {
		margin: 0;
		padding: 0;
	}

	.prose :global(a) {
		color: var(--color-acc);
		text-decoration: none;
	}

	.prose :global(a:hover) {
		color: var(--color-ink);
	}

	.prose :global(code) {
		font-family: var(--font-mono);
		font-size: 0.875em;
	}

	/* The name of a licence is read whole. */
	.prose :global(a[href*='creativecommons.org']) {
		white-space: nowrap;
	}

	.prose :global(li::marker) {
		color: var(--color-dim);
	}

	.h {
		display: grid;
		gap: 0.9em;
		font-size: 1.0625rem;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	.h :global(:is(ul, ol)) {
		display: grid;
		gap: 0.5em;
		padding-left: 1.3em;
	}

	.h :global(ul) {
		list-style: disc;
	}

	.h :global(ol) {
		list-style: decimal;
	}

	.h :global(strong) {
		font-weight: 600;
	}

	.h :global(p a),
	.h :global(li a) {
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
		text-underline-offset: 0.2em;
	}

	.h :global(blockquote) {
		padding-left: 1em;
		border-left: 1px solid var(--color-edge);
	}

	.v {
		--leading: 1.6;
		container-type: inline-size;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.75rem 1.5rem;
		font-family: var(--font-mongol);
		font-size: 1.1875rem;
		line-height: var(--leading);
	}

	/* As long as it runs if that is one column, else as tall as a column may be, or as tall as it
	   takes to stand within the room: tan(atan2()) divides one length by another. */
	.v :global(:is(p, li)) {
		--run: calc(var(--long) * var(--stretch) * 1em);
		height: min(
			calc(var(--run) * 1.1 + 1em),
			max(var(--down), calc(var(--run) * var(--leading) * 1.35 * tan(atan2(1em, 100cqw)) + 2em))
		);
		writing-mode: vertical-lr;
	}

	.v :global(:is(ul, ol)) {
		display: contents;
		list-style: none;
		counter-reset: item;
	}

	.v :global(li) {
		position: relative;
		padding-top: 1.1em;
	}

	.v :global(li)::before {
		position: absolute;
		top: 0;
		left: 0;
		color: var(--color-dim);
		content: '•';
	}

	.v :global(ol > li) {
		counter-increment: item;
	}

	.v :global(ol > li)::before {
		content: counter(item) '.';
	}

	/* Only Bulga has a bold: what is bold across is a size larger here, in every face. */
	.v :global(strong) {
		font-size: 1.2em;
		font-weight: 400;
		line-height: 1;
	}

	/* A line to copy, in Latin: it is read across. */
	.v :global(blockquote p) {
		max-width: 19rem;
		height: auto;
		font-family: var(--font-sans);
		font-size: 1rem;
		line-height: 1.5;
		overflow-wrap: anywhere;
		writing-mode: horizontal-tb;
	}
</style>
