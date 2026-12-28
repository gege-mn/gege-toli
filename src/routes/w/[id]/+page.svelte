<script lang="ts">
	// An entry: the word, large, with what it is beside it, and what is known of it in tabs or, of
	// one with little to say, on the one page (`WordPage`). The address says which tab is open; the
	// history has a page beside this one.
	import { page } from '$app/state';
	import { STATUS_TERMS } from '#lib/content/glossary.ts';
	import type { Refused } from '#lib/editorial/errors.ts';
	import { tabOf } from '#lib/entry/tabs.ts';
	import WordPage from '#lib/entry/WordPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isBichig, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
	import { wordCard } from '#lib/ui/card.ts';
	import { termMeaning } from '#lib/ui/format.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const locale = getLocale();
	const ORIGIN = $derived(siteOrigin());
	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
	const rejected = $derived(word.status === 'rejected');
	const permanent = $derived(`${ORIGIN}/w/${word.id}`);
</script>

<Seo
	title={m.seo_wordTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_wordDescription({ cyrillic: headword, roman: word.roman })}
	bgTitle={word.bichig}
	image={rejected
		? undefined
		: {
				path: wordCard(word.id, data.updatedAt),
				alt: `${headword} · ${m.siteName({}, { locale: isBichig(locale) ? SPOKEN : locale })}`
			}}
	path="/w/{word.id}"
	type="article"
	data={{
		'@type': 'DefinedTerm',
		'@id': permanent,
		name: headword,
		alternateName: [...word.cyrillic.slice(1), ...(word.short ?? []), word.roman],
		termCode: String(word.id),
		// Never a meaning: those are under another licence than the one said here.
		description: termMeaning(STATUS_TERMS[word.status], locale === 'en' ? 'en' : 'mn-MN'),
		// The term is Mongolian in Cyrillic; the description is in the page's language.
		inLanguage: isBichig(locale)
			? ['mn-Mong', 'mn-Cyrl']
			: locale === 'en'
				? ['mn-Cyrl', 'en']
				: 'mn-Cyrl',
		url: ORIGIN + localize(`/w/${word.id}`),
		license: DATA_LICENCE.href,
		inDefinedTermSet: {
			'@type': 'DefinedTermSet',
			name: m.siteName({}, { locale: SPOKEN }),
			alternateName: 'Gege Toli',
			url: ORIGIN
		}
	}}
/>

<WordPage {data} tab={tabOf(page.url)} refused={form as Refused | null} />
