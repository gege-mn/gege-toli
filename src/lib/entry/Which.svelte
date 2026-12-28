<script lang="ts">
	// The few words written alike, side by side as on a shelf, each with what it is called among
	// them, so that one sees which of them this page is about and goes to another at once. On a
	// phone, and beside the word itself, which stands there already, only the others.
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { Told } from './alike.ts';

	type Props = {
		words: readonly Told[];
		/** The one the page is about. */
		current: number;
	};

	let { words, current }: Props = $props();

	const vertical = isVertical();
</script>

{#snippet one({ bichig, caption, lang }: Told)}
	<span class="script" aria-hidden="true"><Spelling text={bichig} columns={2} /></span>
	<span class="caption" {lang}>{caption}</span>
{/snippet}

<nav class={['which', vertical ? 'v' : 'h']} aria-label={spoken(m.word_homographs)}>
	<p><Text of={m.entry_alike} /></p>
	<ul>
		{#each words as word (word.id)}
			<li class={[word.id === current && 'current']}>
				{#if word.id === current}
					<span class="one" aria-current="page">{@render one(word)}</span>
				{:else}
					<a class="one" href={localize(`/w/${word.id}`)}>{@render one(word)}</a>
				{/if}
			</li>
		{/each}
	</ul>
</nav>

<style>
	p,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	p {
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 1.25;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
	}

	.h ul {
		margin-top: 0.375rem;
		border-top: 1px solid var(--color-hairline);
	}

	li {
		position: relative;
		width: 5rem;
	}

	.one {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.375rem;
		height: 100%;
		padding: 0.75rem 0.25rem 0.25rem;
		color: inherit;
		text-align: center;
		text-decoration: none;
	}

	.script {
		--max: 1.6875rem;
		--room: 4.25rem;
		--across: 4.5rem;
		display: grid;
		justify-items: center;
		min-height: 4.25rem;
		color: color-mix(in srgb, var(--color-ink) 78%, var(--color-paper));
		translate: calc(-1 * var(--vui-spine) * 0.5) 0;
	}

	.caption {
		color: var(--color-dim);
		font-size: 0.8125rem;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}

	a:hover :is(.script, .caption) {
		color: var(--color-acc);
	}

	a:focus-visible {
		outline-offset: -2px;
	}

	/* The bar that every current thing has, on the line they hang from. */
	.current::before {
		content: '';
		position: absolute;
		top: -1px;
		left: 50%;
		width: 3rem;
		height: 3px;
		background: var(--color-acc);
		translate: -50% 0;
	}

	.current .script {
		color: var(--color-ink);
	}

	.current .caption {
		color: var(--color-acc);
		font-weight: 600;
	}

	/* In bichig its name stands before them. */
	.v {
		display: flex;
		gap: 0.75rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--color-hairline);
	}

	.v p {
		--down: 7rem;
		font-size: 1.0625rem;
	}

	.v .one {
		padding-top: 0;
	}

	.v .current {
		display: none;
	}

	/* On a phone one line of names, the script of this one standing over them. */
	@media (width < 48rem) {
		.h,
		.h ul {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 0 1rem;
		}

		.h ul {
			margin: 0;
			border: 0;
		}

		.h li {
			width: auto;
		}

		.h .current,
		.h .script {
			display: none;
		}

		.h .one {
			display: inline-flex;
			align-items: center;
			min-height: 2.25rem;
			padding: 0;
		}

		.h .caption {
			color: var(--color-acc);
			font-size: 0.9375rem;
			font-weight: 550;
		}

		.h a:hover .caption {
			color: var(--color-ink);
		}
	}
</style>
