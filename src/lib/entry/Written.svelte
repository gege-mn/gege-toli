<script lang="ts">
	// How a word is written, and how far that can be trusted: who has checked it, the ways people
	// get it wrong and the others that are right, the words it is made of, and what goes with a
	// name of a place. Of a spelling found wrong, the right one comes first.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { EntryPage } from '#lib/server/entry-page.ts';
	import Row from '#lib/shelf/Row.svelte';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import type { EntrySummary, EntryWithGist } from '#lib/ui/entry.ts';
	import { nameText, namesLabel } from '#lib/ui/format.ts';
	import { hyphenated } from '#lib/ui/hyphen.ts';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { capital, type Label } from '#lib/ui/words.ts';
	import type { Status } from '#lib/words.ts';
	import { FEW } from './alike.ts';
	import Alike from './Alike.svelte';

	type Props = {
		page: EntryPage;
		/** Whether an editor reads it, who is told how far a person's name was checked too. */
		editor?: boolean;
		/** What can be done here about a spelling nobody has checked. */
		act?: Snippet;
	};

	let { page, editor = false, act }: Props = $props();

	const vertical = isVertical();
	const word = $derived(page.word);

	const SAID: Record<Exclude<Status, 'rejected'>, Label> = {
		verified: m.word_saidVerified,
		checked: m.word_saidChecked,
		unchecked: m.word_saidUnchecked
	};
	const reviews = $derived(word.reviews ?? []);
	/** To readers a person's name says nothing of it; a rejected spelling, over its headword. */
	const said = $derived(
		word.status === 'rejected' || (word.names?.includes('person') && !editor)
			? null
			: word.status === 'checked' && reviews.every((r) => r.basis === 'rule')
				? m.word_saidCheckedByRule
				: SAID[word.status]
	);
	/** The spelling a rejected one was replaced by, at the end of the chain. */
	const right = $derived(word.status === 'rejected' ? (page.onward ?? page.replacement) : null);
	/** A rejected entry with the same spelling as a listed misspelling is that misspelling. */
	const wrong = $derived([
		...(word.misspellings ?? []),
		...page.replaces.filter((r) => !word.misspellings?.some((w) => w.bichig === r.bichig))
	]);
	const alike = $derived([...page.alike, ...page.homographs]);

	const plain = ({
		id,
		bichig,
		cyrillic: [caption]
	}: Pick<EntrySummary, 'id' | 'bichig' | 'cyrillic'>) => ({ id, bichig, caption });
	const told = (other: EntryWithGist) => ({
		...plain(other),
		under: other.gist ?? (other.names && nameText(other.names[0]))
	});
</script>

{#if said}
	<div id="trust" class={['trust', vertical && 'v']}>
		{#if act && word.status === 'unchecked'}
			<Panel>
				<div class="unsure">
					<p><Text of={said} /></p>
					{@render act()}
				</div>
			</Panel>
		{:else}
			<p><Text of={said} /></p>
			{#each reviews as { by, date } (by)}
				<Byline person={page.people[by] ?? { id: by, name: null }} at={date} />
			{/each}
		{/if}
	</div>
{/if}
{#if right}
	<Part title={m.word_rightOne} small><Row words={[plain(right)]} /></Part>
{/if}
{#if word.unstableN}<p class="unstable"><Text of={m.word_unstableText} /></p>{/if}
{#if wrong.length > 0}
	<Part title={m.word_misspellings} small><Misspellings {wrong} right={word} /></Part>
{/if}
{#if page.variants.length > 0}
	<Part title={m.entry_variants} small><Row words={page.variants.map(plain)} /></Part>
{/if}
{#if page.parts.length > 0}
	<Part title={m.entry_parts} small>
		<ul>
			{#each page.parts as part (part.id)}
				<li>
					<a href={localize(`/w/${part.id}`)}>
						<span class="script" aria-hidden="true"><Spelling text={part.bichig} /></span>
						<span class="name" lang="mn-Cyrl">{hyphenated(part.cyrillic[0])}</span>
						{#if part.gist}<span class="gist" lang="mn-Cyrl">{part.gist}</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	</Part>
{/if}
{#if alike.length >= FEW}
	<Part title={m.word_homographs} small>
		<Alike words={alike.map(told)} bichig={word.bichig} />
	</Part>
{/if}
{#if page.sameCountry.length > 0}
	<Part title={m.entry_sameCountry} small>
		<Row words={page.sameCountry.map(plain)} columns={3} />
	</Part>
{/if}
{#each page.inside as { name, entries } (name)}
	<Part title={capital(namesLabel(name))} small><Row words={entries.map(plain)} /></Part>
{/each}

<style>
	p,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.trust {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
	}

	.trust > :global(.panel) {
		padding: 1.25rem 1.5rem;
		border-radius: var(--radius-lg);
	}

	.unsure {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.875rem 2rem;
	}

	.trust p,
	.unstable {
		color: var(--color-dim);
		line-height: 1.5;
	}

	.v.trust {
		align-items: flex-start;
	}

	.v :global(.mongol),
	.unstable :global(.mongol) {
		--down: 14rem;
		--leading: 1.45;
		font-size: 1.125rem;
	}

	/* As wide as what stands in it. */
	.v > :global(.panel) {
		flex: none;
		max-width: 100%;
	}

	.v .unsure {
		align-items: flex-start;
		justify-content: flex-start;
		gap: 1rem 1.5rem;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 2rem;
		border-top: 1px solid var(--color-hairline);
	}

	li {
		flex: 1 1 18.75rem;
		min-width: 0;
		max-width: 28rem;
	}

	li a {
		display: grid;
		grid-template: 'script name' auto 'script gist' 1fr / 2.875rem minmax(0, 1fr);
		column-gap: 0.75rem;
		padding-block: 0.875rem;
		color: inherit;
		text-decoration: none;
	}

	.script {
		--max: 2.125rem;
		--room: 5rem;
		--across: 2.875rem;
		grid-area: script;
	}

	.name {
		grid-area: name;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.45;
	}

	.gist {
		display: -webkit-box;
		grid-area: gist;
		overflow: hidden;
		color: var(--color-dim);
		line-height: 1.45;
		overflow-wrap: anywhere;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	li a:hover :is(.script, .name) {
		color: var(--color-acc);
	}
</style>
