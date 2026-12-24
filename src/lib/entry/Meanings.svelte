<script lang="ts">
	// What a word means, as the definitions have it: numbered senses, each with its examples dim
	// under it, and the set phrases the word stands in. The first few are open; the rest of a long
	// entry waits under one line that says how many there are. Always Cyrillic, in every language
	// of the site, and so always written across.
	import type { Definition, Sense } from '#lib/definitions.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Text from '#lib/ui/Text.svelte';
	import { say } from '#lib/ui/words.ts';
	import { sensesOf } from './senses.ts';

	type Props = {
		definitions: readonly Definition[];
		/** How many senses are open. */
		open?: number;
		/** Only the senses themselves: no examples, phrases or line for the rest. */
		brief?: boolean;
	};

	let { definitions, open = 5, brief = false }: Props = $props();

	/** How many phrases stand under a sense before the rest are left to its own line. */
	const PHRASES = 4;

	const senses = $derived(sensesOf(definitions));
	const said = $derived(senses.filter((sense) => !brief || sense.text !== ''));
	const first = $derived(said.slice(0, open));
	const rest = $derived(brief ? [] : said.slice(open));
</script>

{#snippet meaning(sense: Sense, n: number)}
	<li>
		<span class="n" aria-hidden="true">{said.length > 1 ? n : ''}</span>
		<div>
			{#if sense.text || sense.tags}
				<p class="text">
					{#if sense.tags}<span class="tags">{sense.tags.join(', ')}</span>{/if}
					{sense.text}
				</p>
			{/if}
			{#if !brief}
				{#if sense.examples}<p class="examples">{sense.examples.join('; ')}</p>{/if}
				{#if sense.phrases}
					<ul class="phrases">
						{#each sense.phrases.slice(0, PHRASES) as phrase, i (i)}{@render set(phrase)}{/each}
					</ul>
					{#if sense.phrases.length > PHRASES}
						<details>
							<summary>
								<Text of={say(m.entry_morePhrases, { count: sense.phrases.length - PHRASES })} />
							</summary>
							<ul class="phrases">
								{#each sense.phrases.slice(PHRASES) as phrase, i (i)}{@render set(phrase)}{/each}
							</ul>
						</details>
					{/if}
				{/if}
			{/if}
		</div>
	</li>
{/snippet}

{#snippet set(phrase: NonNullable<Sense['phrases']>[number])}
	<li>
		<b>{phrase.text}</b>{#if phrase.meaning}<span>{phrase.meaning}</span>{/if}
		{#if phrase.examples}<span class="examples">{phrase.examples.join('; ')}</span>{/if}
	</li>
{/snippet}

{#if first.length > 0}
	<div class={['meanings', said.length > 1 && 'numbered']} lang="mn-Cyrl">
		<ol>
			{#each first as sense, i (i)}{@render meaning(sense, i + 1)}{/each}
		</ol>
		{#if rest.length > 0}
			<details>
				<summary><Text of={say(m.entry_moreMeanings, { count: rest.length })} /></summary>
				<ol start={open + 1}>
					{#each rest as sense, i (i)}{@render meaning(sense, open + i + 1)}{/each}
				</ol>
			</details>
		{/if}
	</div>
{/if}

<style>
	.meanings {
		max-width: 38rem;
		font-size: 1.25rem;
		line-height: 1.45;
	}

	ol,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	p {
		margin: 0;
	}

	ol {
		display: grid;
		gap: 1rem;
	}

	ol > li {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}

	.n {
		display: none;
	}

	.numbered ol > li {
		grid-template-columns: 2.125rem minmax(0, 1fr);
	}

	.numbered .n {
		display: block;
		color: var(--color-dim);
		font-variant-numeric: tabular-nums;
	}

	.text {
		text-wrap: pretty;
	}

	.tags {
		margin-right: 0.25rem;
		color: var(--color-dim);
		font-size: 0.875em;
	}

	.examples {
		color: var(--color-dim);
		font-size: 0.86em;
	}

	.phrases {
		display: grid;
		gap: 0.375rem;
		margin-top: 0.5rem;
		font-size: 0.86em;
	}

	.phrases b {
		margin-right: 0.5rem;
		font-weight: 600;
	}

	.phrases .examples {
		display: block;
		font-size: 1em;
	}

	details {
		margin-top: 1rem;
	}

	details ol,
	details .phrases {
		margin-top: 1rem;
	}

	summary {
		width: fit-content;
		padding-block: 0.25rem;
		color: var(--color-dim);
		font-size: 1rem;
		font-weight: 500;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		color: var(--color-acc);
	}

	details[open] > summary {
		color: var(--color-ink);
	}

	@media (width < 48rem) {
		.meanings {
			font-size: 1.125rem;
		}

		.numbered ol > li {
			grid-template-columns: 1.625rem minmax(0, 1fr);
		}
	}
</style>
