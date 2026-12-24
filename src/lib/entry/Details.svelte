<script lang="ts">
	// What few look for, folded away under one line: how far the spelling can be trusted and who
	// checked it, the word letter by letter, the ways people get it wrong, how to cite it, and
	// its history. A person's name says nothing of trust.
	import { m } from '#lib/paraglide/messages.js';
	import { numbered, type FullName } from '#lib/people.ts';
	import { atLeast, type SessionUser } from '#lib/session.ts';
	import { getLocale, isBichig, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import Copy from '#lib/ui/Copy.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Letters from '#lib/ui/Letters.svelte';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { Status, Word } from '#lib/words.ts';

	type Props = {
		word: Word;
		user: SessionUser | null;
		people: Readonly<Record<number, { id: number; name: FullName | null }>>;
		/** Rejected spellings this one took the place of. */
		replaces: readonly { id: number; bichig: string; roman: string }[];
		/** Suggestions waiting on it, for an editor. */
		waiting: { count: number; tab: string } | null;
	};

	let { word, user, people, replaces, waiting }: Props = $props();

	const locale = getLocale();
	// A citation is pasted into running text: the bichig site gives it in Cyrillic.
	const citeIn = isBichig(locale) ? SPOKEN : locale;

	const SAID: Record<Status, Label> = {
		ruled: m.word_saidRuled,
		proposed: m.word_saidProposed,
		unreviewed: m.word_saidUnreviewed,
		rejected: m.word_saidRejected
	};
	const said = $derived(
		word.status === 'ruled' && word.review?.basis === 'rule'
			? m.word_saidRuledByRule
			: SAID[word.status]
	);
	const person = $derived(word.names?.includes('person') === true);
	const reviewer = $derived(
		word.review ? (people[word.review.by] ?? { id: word.review.by, name: null }) : null
	);
	// A rejected entry with the same spelling as a listed misspelling is that misspelling.
	const wrong = $derived([
		...(word.misspellings ?? []),
		...replaces.filter((r) => !word.misspellings?.some((w) => w.bichig === r.bichig))
	]);
	const citation = $derived(
		[
			`${m.word_citeAuthors({}, { locale: citeIn })}.`,
			citeIn === 'en' ? `“${word.cyrillic[0]}”` : `«${word.cyrillic[0]}»`,
			`(${word.roman}).`,
			`${m.siteName({}, { locale: citeIn })}, ${numbered(word.id)}.`,
			`${DATA_LICENCE.name}.`,
			`${siteOrigin()}/w/${word.id}`
		].join(' ')
	);
	const editor = $derived(!!user && atLeast(user.role, 'editor'));
	// The split form's own test: a live entry with several Cyrillic headwords.
	const splittable = $derived(editor && word.status !== 'rejected' && word.cyrillic.length > 1);
</script>

<details class="details">
	<summary>
		<Text of={m.entry_details} />
		<span class="turn"><Icon name="chevron-down" size={18} /></span>
	</summary>
	<div class="inside">
		{#if !person}
			<div class="trust">
				<p class={word.status}><Text of={said} /></p>
				{#if reviewer && word.review}
					<Byline person={reviewer} at={word.review.date} />
				{/if}
				{#if word.unstableN}<p><Text of={m.word_unstableText} /></p>{/if}
			</div>
		{/if}

		{#if wrong.length > 0}
			<Part title={m.word_misspellings} small>
				<Misspellings {wrong} right={word} />
			</Part>
		{/if}

		<Part title={m.word_letters} small>
			<Letters spelling={word.bichig} />
			<p class="roman">
				<span lang="mn-Latn">{word.roman}</span>
				<Copy text={word.roman} what={m.word_copyRoman} />
			</p>
		</Part>

		<Part title={m.word_cite} small>
			<p class="citation" lang={citeIn === 'en' ? 'en' : 'mn-Cyrl'}>{citation}</p>
			<Copy text={citation} />
		</Part>

		<ul class="links">
			<li>
				<a href={localize(`/w/${word.id}/history`)}><Text of={m.word_history} /></a>
			</li>
			{#if editor}
				<li><a href={localize(`/admin/entry/${word.id}`)}><Text of={m.admin_editTitle} /></a></li>
			{/if}
			{#if splittable}
				<li><a href={localize(`/w/${word.id}/split`)}><Text of={m.ed_splitTitle} /></a></li>
			{/if}
			{#if waiting}
				<li>
					<a
						href={localize(
							`/suggestions?entry=${word.id}${waiting.tab === 'open' ? '' : `&tab=${waiting.tab}`}`
						)}
					>
						<Text of={m.word_openSuggestions} />
						<span class="figure">{waiting.count}</span>
					</a>
				</li>
			{/if}
		</ul>
	</div>
</details>

<style>
	summary {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-dim);
		font-size: 1rem;
		font-weight: 550;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		color: var(--color-acc);
	}

	.turn {
		display: flex;
		transition: rotate 0.18s;
	}

	details[open] .turn {
		rotate: 180deg;
	}

	summary:has(:global(.mongol)) {
		flex-direction: column;
	}

	summary :global(.mongol) {
		--leading: 1.3;
		font-size: 1.25rem;
	}

	.inside {
		display: grid;
		gap: 2rem;
		max-width: 44rem;
		padding-top: 1.5rem;
	}

	p {
		margin: 0;
	}

	.trust {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem 1rem;
		color: var(--color-dim);
	}

	.trust :global(.mongol) {
		--leading: 1.45;
		max-height: 14rem;
		font-size: 1.0625rem;
	}

	.ruled {
		color: var(--color-ink);
	}

	.rejected {
		color: var(--color-danger);
	}

	.roman {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem 1rem;
		margin-top: 0.75rem;
	}

	.roman span {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.citation {
		margin-bottom: 0.5rem;
		overflow-wrap: anywhere;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.75rem;
		margin: 0;
		padding: 0;
		font-weight: 500;
		list-style: none;
	}

	.links a {
		display: inline-flex;
		gap: 0.375rem;
		color: var(--color-acc);
		text-decoration: none;
	}

	.links a:hover {
		color: var(--color-ink);
	}

	.links :global(.mongol) {
		--leading: 1.3;
		font-size: 1.1875rem;
	}
</style>
