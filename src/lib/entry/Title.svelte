<script lang="ts">
	// What a word is called and what it is: its Cyrillic, large, the other ways to write that, and
	// on one line its romanization, its part of speech and whether an editor has confirmed it. On
	// the bichig site too it runs across, as the Cyrillic does.
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { longestPart } from '#lib/ui/hyphen.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { Names, Word } from '#lib/words.ts';
	import { facts, standing } from './facts.ts';

	type Props = {
		word: Word;
		/** The entries of the places it lies in, by what it is there. */
		places?: Partial<Record<Names, readonly { id: number; cyrillic: string[] }[]>>;
		/** Over the headword: what the word is doing here. */
		over?: Label;
		/** Of its heading; a page about something else has its own first one. */
		level?: 1 | 2;
	};

	let { word, places = {}, over, level = 1 }: Props = $props();

	const vertical = isVertical();
	const headword = $derived(word.cyrillic[0]);
	const others = $derived(word.cyrillic.slice(1));
	const line = $derived(facts(word, places));
	const trust = $derived(standing(word));
	const size = $derived(
		headword.length <= 13 ? 'short' : headword.length <= 26 ? 'long' : 'phrase'
	);
</script>

<!-- eslint-disable svelte/no-useless-mustaches -- Svelte trims the spaces at an element's ends -->
<header class={['title', vertical ? 'v' : 'h']}>
	{#if over}<p class="over"><Text of={over} /></p>{/if}
	<svelte:element
		this={`h${level}`}
		id="headword"
		class={['headword', size]}
		lang="mn-Cyrl"
		style:--letters={longestPart(headword)}
	>
		{headword}
	</svelte:element>
	{#if others.length > 0}<p class="others" lang="mn-Cyrl">{others.join('; ')}</p>{/if}
	{#if line.length > 0 || trust}
		<p class="line">
			{#each line as fact, i (i)}{#if i > 0}<span aria-hidden="true">
						{' · '}
					</span>{/if}<span lang={fact.lang}>{fact.text}</span>{#if fact.places}{' ('}<span
						lang="mn-Cyrl"
					>
						{#each fact.places as { text, id }, j (j)}{#if j > 0}{', '}{/if}{#if id}<a
									href={localize(`/w/${id}`)}
								>
									{text}
								</a>{:else}{text}{/if}{/each}
					</span>{')'}{/if}{/each}{#if trust}{#if line.length > 0}<span
						class="dot"
						aria-hidden="true"
					>
						{' · '}
					</span>{/if}<span class={['trust', trust.sure && 'sure']}>
					{#if trust.sure}<Icon name="done" size={17} />{/if}{trust.text}
				</span>{/if}
		</p>
	{/if}
</header>

<style>
	p {
		margin: 0;
	}

	.over {
		margin-bottom: 0.75rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.title {
		container-type: inline-size;
	}

	/* As large as its length asks for, and as the width lets its longest word stand on one line. */
	.headword {
		margin: 0;
		font-size: min(var(--size), calc(100cqi / var(--letters) / 0.62));
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	.short {
		--size: 3.75rem;
	}

	.long {
		--size: 2.75rem;
	}

	.phrase {
		--size: 2rem;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}

	.v .short {
		--size: 2.75rem;
	}

	.v .long {
		--size: 2.25rem;
	}

	.v .phrase {
		--size: 1.625rem;
	}

	.others {
		margin-top: 0.375rem;
		font-size: 1.375rem;
		line-height: 1.35;
	}

	.line {
		margin-top: 0.5rem;
		color: var(--color-dim);
		font-size: 1.1875rem;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	.line a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	.line a:hover {
		color: var(--color-acc);
	}

	.trust {
		white-space: nowrap;
	}

	.sure {
		color: var(--color-acc);
		font-weight: 600;
	}

	.sure :global(svg) {
		display: inline-block;
		margin-right: 0.25rem;
		vertical-align: -0.15em;
	}

	@media (width < 48rem) {
		.short,
		.v .short {
			--size: 2.625rem;
		}

		.long,
		.v .long {
			--size: 1.75rem;
		}

		.phrase,
		.v .phrase {
			--size: 1.375rem;
		}

		.others {
			font-size: 1.125rem;
		}

		.line {
			margin-top: 0.25rem;
			font-size: 1rem;
			line-height: 1.5;
		}

		/* On a line of its own, where the others leave it no room. */
		.dot {
			display: none;
		}

		.trust {
			display: block;
		}
	}
</style>
