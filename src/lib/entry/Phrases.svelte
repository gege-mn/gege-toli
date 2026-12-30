<script lang="ts">
	// The set phrases of a word that stands in many: a field to find one, the ways to narrow them,
	// by the sense they stand under or to those with an entry of their own, and the list. The
	// address says what is typed and chosen, so it can be shared, comes back on reload and works
	// without JavaScript; with it, the list follows the typing. On the bichig site the phrases
	// that have an entry stand first, as words do on a shelf, and the others are text under them.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { Person } from '#lib/server/people.ts';
	import Row from '#lib/shelf/Row.svelte';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { say, spoken } from '#lib/ui/words.ts';
	import Credit from './Credit.svelte';
	import {
		creditOfPhrases,
		meaningsOf,
		nameOf,
		narrow,
		OTHER,
		OWN,
		phrasesOf,
		waysToNarrow,
		type Group,
		type ListedPhrase,
		type PhraseEntries
	} from './senses.ts';
	import SetPhrase from './SetPhrase.svelte';
	import { tabPath } from './tabs.ts';

	type Props = {
		/** The entry they are the phrases of. */
		id: number;
		groups: readonly Group[];
		/** The entries they have of their own. */
		entries: PhraseEntries;
		/** The contributors by number. */
		people: Readonly<Record<number, Person>>;
	};

	let { id, groups, entries, people }: Props = $props();

	const vertical = isVertical();
	// The ways are named by the senses, so the bichig site names the others in Cyrillic too.
	const locale = isBichig() ? SPOKEN : getLocale();
	const NAMES: Record<string, string> = {
		'': m.set_all({}, { locale }),
		[OTHER]: m.entry_otherPhrases({}, { locale }),
		[OWN]: m.entry_inBichig({}, { locale })
	};

	const phrases = $derived(phrasesOf(groups));
	const credit = $derived(creditOfPhrases(groups));
	const meanings = $derived(meaningsOf(groups));
	const ways = $derived(
		[{ value: '', count: phrases.length }, ...waysToNarrow(phrases, entries)].map((way) => {
			const name = NAMES[way.value] ?? nameOf(meanings[Number(way.value) - 1].sense.text);
			const cyrillic = locale !== 'en' || !(way.value in NAMES);
			return { ...way, name: name.toLowerCase(), lang: cyrillic ? 'mn-Cyrl' : undefined };
		})
	);
	const asked = $derived(page.url.searchParams.get('of') ?? '');
	const way = $derived(ways.some(({ value }) => value === asked) ? asked : '');
	let typed = $derived(page.url.searchParams.get('q') ?? '');

	const found = $derived(narrow(phrases, entries, { way, typed }));
	const standing = $derived(vertical ? found.filter(({ text }) => entries[text]) : []);
	const listed = $derived(vertical ? found.filter(({ text }) => !entries[text]) : found);
	/** Each entry once, though two senses may have the same phrase. */
	const words = $derived(
		[...new Map(standing.map((phrase) => [entries[phrase.text].id, phrase])).values()].map(
			({ text }: ListedPhrase) => ({ ...entries[text], caption: text })
		)
	);

	const address = (of: string) => localize(tabPath(id, 'phrases', { of, q: typed.trim() }));
	/** Puts what is typed and chosen into the address, to be there on the way back. */
	const keep = (of: string) =>
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(address(of), { reset: false, replace: true });
</script>

<div class="narrow">
	<form
		action={localize(`/w/${id}`)}
		role="search"
		onsubmit={(event) => {
			event.preventDefault();
			void keep(way);
		}}
	>
		<input type="hidden" name="tab" value="phrases" />
		<label class="find">
			<span class="vh">{spoken(m.entry_findPhrase)}</span>
			<Icon name="search" size={18} />
			<input
				type="search"
				name="q"
				bind:value={typed}
				placeholder={vertical ? undefined : m.entry_findPhrase()}
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				enterkeyhint="search"
				onchange={() => void keep(way)}
			/>
		</label>
		{#if ways.length > 1}
			<!-- On a phone, where the links under it would take three lines. -->
			<label class="way">
				<span class="vh">{spoken(m.entry_byMeaning)}</span>
				<select name="of" onchange={(event) => void keep(event.currentTarget.value)}>
					{#each ways as { value, name, count, lang } (value)}
						<option {value} {lang} selected={value === way}>{name} {count}</option>
					{/each}
				</select>
				<Icon name="chevron-down" size={18} />
			</label>
		{/if}
		<noscript><button type="submit">{spoken(m.search_title)}</button></noscript>
	</form>

	{#if ways.length > 1}
		<nav
			class="ways"
			aria-label={spoken(m.entry_byMeaning)}
			data-sveltekit-reset="false"
			data-sveltekit-replacestate
		>
			{#each ways as { value, name, count, lang } (value)}
				<a
					href={address(value)}
					class={[value === OWN && 'own']}
					aria-current={value === way ? 'true' : undefined}
				>
					<span {lang}>{name}</span>
					<span class="count">{count}</span>
				</a>
			{/each}
		</nav>
	{/if}
</div>

<p class="vh" role="status">
	{spoken(
		say(found.length === 1 ? m.entry_phraseOne : m.entry_phraseCount, { count: found.length })
	)}
</p>
{#if words.length > 0}<Row {words} columns={3} />{/if}
{#if listed.length > 0}
	<ul class={[words.length > 0 && 'after']}>
		{#each listed as phrase, i (i)}
			<SetPhrase {phrase} entry={vertical ? undefined : entries[phrase.text]} />
		{/each}
	</ul>
{/if}
{#if found.length === 0}<EmptyState quiet title={m.entry_noPhrase} />{/if}
{#if credit}<Credit {credit} {people} />{/if}

<style>
	.narrow {
		display: grid;
		gap: 0.375rem;
	}

	form,
	.ways {
		display: flex;
		flex-wrap: wrap;
	}

	form {
		gap: 0.5rem 1rem;
	}

	.find,
	.way {
		position: relative;
		display: flex;
		align-items: center;
		min-width: 0;
	}

	.find {
		width: 13.625rem;
	}

	label :global(svg) {
		position: absolute;
		left: 0;
		color: var(--color-dim);
		pointer-events: none;
	}

	input[type='search'],
	select {
		width: 100%;
		min-width: 0;
		height: 2.75rem;
		border: 0;
		border-bottom: 1px solid var(--color-edge);
		border-radius: 0;
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-size: 1.0625rem;
		appearance: none;
	}

	input[type='search'] {
		padding: 0 0 0 1.75rem;
	}

	input::-webkit-search-cancel-button {
		display: none;
	}

	input::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	:is(input, select):hover {
		border-color: var(--color-ink);
	}

	:is(input, select):focus-visible {
		border-color: var(--color-acc);
		box-shadow: 0 1px 0 var(--color-acc);
		outline: 0;
	}

	.way {
		display: none;
	}

	.ways {
		gap: 0.25rem 1.25rem;
	}

	.ways a {
		display: inline-flex;
		align-items: center;
		gap: 0.3125rem;
		min-height: 2.75rem;
		border-bottom: 2px solid transparent;
		color: var(--color-dim);
		font-weight: 500;
		line-height: 1.375;
		text-decoration: none;
	}

	.ways a:hover,
	.ways .own {
		color: var(--color-acc);
	}

	.ways a[aria-current] {
		border-color: var(--color-acc);
		color: var(--color-ink);
	}

	.count {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}

	ul {
		margin: 0;
		padding: 0;
		columns: 2 21.25rem;
		column-gap: 3rem;
		font-size: 1.0625rem;
		line-height: 1.47;
		list-style: none;
	}

	ul > :global(li) {
		padding-block: 0.4375rem;
		break-inside: avoid;
	}

	.after {
		padding-top: 1rem;
		border-top: 1px solid var(--color-hairline);
	}

	/* A phone: the field and the choice share a line. */
	@media (width < 48rem) {
		form {
			flex-wrap: nowrap;
		}

		.find,
		.way {
			display: flex;
			flex: 1 1 0;
			width: auto;
		}

		input[type='search'],
		select {
			height: 2.875rem;
		}

		select {
			padding: 0 1.5rem 0 0.25rem;
			text-overflow: ellipsis;
		}

		.way :global(svg) {
			right: 0;
			left: auto;
		}

		option {
			background: var(--color-sheet);
		}

		.ways {
			display: none;
		}
	}
</style>
