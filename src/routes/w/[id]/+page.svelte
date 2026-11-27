<script lang="ts">
	// An entry. The word in bichig is the subject in every language: large, in
	// its column, first. Around it its Cyrillic, its romanization and what its
	// review says, then what to do with it, then what is known about it.
	import { codePoints } from '#lib/bichig/codepoints.ts';
	import { BASIS_TERMS, STATUS_TERMS } from '#lib/content/glossary.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { atLeast } from '#lib/session.ts';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import EntryCard from '#lib/ui/EntryCard.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { kindLabel, posLabel, sayNumbered, termLabel, termMeaning } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);
	// A citation is pasted into running text: the bichig site gives it in Cyrillic.
	const citeIn = isBichig(locale) ? SPOKEN : locale;

	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
	const status = $derived(STATUS_TERMS[word.status]);
	const reviewer = $derived(
		word.review ? (data.people[word.review.by] ?? { id: word.review.by, name: null }) : null
	);
	const points = $derived(codePoints(word.bichig));
	const permanent = $derived(`${ORIGIN}/w/${word.id}`);
	const quoted = $derived(citeIn === 'en' ? `“${headword}”` : `«${headword}»`);
	const citation = $derived(
		[
			`${m.word_citeAuthors({}, { locale: citeIn })}.`,
			`${quoted} (${word.roman}).`,
			`${m.siteName({}, { locale: citeIn })}, ${numbered(word.id)}.`,
			`${DATA_LICENCE.name}.`,
			permanent
		].join(' ')
	);
	// The split form's own test: a live entry with several Cyrillic headwords, for an editor.
	const splittable = $derived(
		!!data.user &&
			atLeast(data.user.role, 'editor') &&
			word.status !== 'rejected' &&
			word.cyrillic.length > 1
	);
	// The script is set as large as its column allows: a long word gets a smaller face.
	const letters = $derived([...word.bichig].length);
</script>

<Seo
	title={m.seo_wordTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_wordDescription({ cyrillic: headword, roman: word.roman })}
	path="/w/{word.id}"
	type="article"
	data={{
		'@type': 'DefinedTerm',
		'@id': permanent,
		name: headword,
		alternateName: [...word.cyrillic.slice(1), word.roman],
		termCode: String(word.id),
		description: termMeaning(status, locale === 'en' ? 'en' : 'mn-MN'),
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

<article class={['entry', vertical ? 'v' : 'h']} style:--letters={letters}>
	{#if word.status === 'rejected'}
		<Notice tone="warning" title={m.word_rejectedTitle} class="rejected">
			{#if data.replacement}
				<p class="replaced"><Text of={m.word_replacedBy} /></p>
				<EntryCard entry={data.replacement} size="md" />
				{#if data.onward}
					<p class="replaced"><Text of={m.word_onward} /></p>
					<EntryCard entry={data.onward} size="md" />
				{/if}
			{/if}
		</Notice>
	{/if}

	<header class="hero">
		<p class="number">
			<span class={vertical ? 'upright-number' : undefined}>
				<Figure of={sayNumbered(word.id)} />
			</span>
		</p>
		<h1 class="title">
			<Bichig text={word.bichig} twin={headword} size="var(--hero)" class="script" />
		</h1>
		<div class="names">
			<p class="headword" lang="mn-Cyrl" aria-hidden="true">{headword}</p>
			<p class="roman">
				<span class="label"><Text of={m.word_romanization} /></span>
				<span class="value" lang="mn-Latn">{word.roman}</span>
			</p>
			{#if word.cyrillic.length > 1}
				<p class="spellings">
					<span class="label"><Text of={m.word_spellings} /></span>
					<span class="value" lang="mn-Cyrl">{word.cyrillic.join(', ')}</span>
				</p>
			{/if}
		</div>
		<div class="facts">
			<StatusBadge status={word.status} />
			<Badge label={kindLabel(word.kind)} />
			{#if word.pos}<Badge label={posLabel(word.pos)} />{/if}
		</div>
		<p class="meaning" lang={locale === 'en' ? 'en' : 'mn-Cyrl'}>{termMeaning(status)}</p>
		<div class="actions" role="group" aria-label={spoken(m.word_actions)}>
			<Button
				href={localize(`/w/${word.id}/suggest`)}
				label={m.word_suggest}
				icon="suggest"
				variant="primary"
			/>
			{#if splittable}
				<Button href={localize(`/w/${word.id}/split`)} label={m.ed_splitTitle} icon="edit" />
			{/if}
			<Button href={localize(`/w/${word.id}/history`)} label={m.word_history} icon="changes" />
			<CopyButton text={word.bichig} label={m.word_copyBichig} />
			<CopyButton text={word.roman} label={m.word_copyRoman} />
		</div>
	</header>

	{#if data.needsSplit || word.unstableN}
		<div class="notes">
			{#if data.needsSplit}
				<Notice tone="info" title={m.word_splitTitle} text={m.word_splitText} />
			{/if}
			{#if word.unstableN}
				<Notice tone="info" title={m.word_unstableTitle} text={m.word_unstableText} />
			{/if}
		</div>
	{/if}

	{#if word.misspellings}
		<Card as="section" class="panel" aria-labelledby="misspellings">
			<h2 id="misspellings"><Text of={m.word_misspellings} /></h2>
			<ul class="misspellings">
				{#each word.misspellings as wrong (wrong.bichig)}
					<li>
						<Bichig
							text={wrong.bichig}
							twin={wrong.roman}
							twinLang="mn-Latn"
							size="xl"
							class="wrong"
						/>
						<span class="roman" lang="mn-Latn" aria-hidden="true">{wrong.roman}</span>
					</li>
				{/each}
			</ul>
		</Card>
	{/if}

	{#if word.review && reviewer}
		<Card as="section" class="panel" aria-labelledby="review">
			<h2 id="review"><Text of={m.word_review} /></h2>
			<dl class="review">
				<div>
					<dt><Text of={m.word_reviewedBy} /></dt>
					<dd><PersonName person={reviewer} link /></dd>
				</div>
				<div>
					<dt><Text of={m.word_reviewedOn} /></dt>
					<dd><When at={word.review.date} /></dd>
				</div>
				<div>
					<dt><Text of={m.word_basis} /></dt>
					<dd>
						<Text of={termLabel(BASIS_TERMS[word.review.basis])} class="basis" />
						<span class="hint" lang={locale === 'en' ? 'en' : 'mn-Cyrl'}>
							{termMeaning(BASIS_TERMS[word.review.basis])}
						</span>
					</dd>
				</div>
			</dl>
		</Card>
	{/if}

	{#if data.replaces.length > 0}
		<Card as="section" class="panel" aria-labelledby="replaces">
			<h2 id="replaces"><Text of={m.word_replaces} /></h2>
			<p class="lead"><Text of={m.word_replacesHint} /></p>
			<ul class="cards">
				{#each data.replaces as other (other.id)}
					<EntryCard entry={other} as="li" size="md" />
				{/each}
			</ul>
		</Card>
	{/if}

	{#if data.homographs.length > 0}
		<Card as="section" class="panel" aria-labelledby="homographs">
			<h2 id="homographs"><Text of={m.word_homographs} /></h2>
			<ul class="cards">
				{#each data.homographs as other (other.id)}
					<EntryCard entry={other} as="li" size="md" />
				{/each}
			</ul>
		</Card>
	{/if}

	<Card as="section" class="panel" aria-labelledby="codepoints">
		<h2 id="codepoints"><Text of={m.word_codePoints} /></h2>
		<p class="lead"><Text of={m.word_codePointsHint} /></p>
		<ol class="points" style:--rows={Math.min(points.length, 8)}>
			{#each points as point (point.index)}
				<li>
					{#if point.glyph}
						<span class="glyph" lang="mn-Mong" aria-hidden="true">{point.glyph}</span>
					{:else}
						<span class="glyph tag">{point.name}</span>
					{/if}
					<code>{point.hex}</code>
					{#if point.glyph && point.name}<span class="name" lang="mn-Latn">{point.name}</span>{/if}
				</li>
			{/each}
		</ol>
	</Card>

	<Card as="section" class="panel cite" aria-labelledby="cite">
		<h2 id="cite"><Text of={m.word_cite} /></h2>
		<p class="citation" lang={citeIn === 'en' ? 'en' : 'mn-Cyrl'}>{citation}</p>
		<p class="lead"><Text of={m.word_citeHint} /></p>
		<p class="updated">
			<Text of={m.word_updated} />
			<a href={localize(`/w/${word.id}/history`)}><When at={data.updatedAt} /></a>
		</p>
		<CopyButton text={citation} label={m.word_cite} />
	</Card>
</article>

<style>
	h1,
	h2,
	p,
	ul,
	ol,
	dl,
	dd {
		margin: 0;
	}

	ul,
	ol {
		padding: 0;
		list-style: none;
	}

	.entry {
		--hero: clamp(4rem, 9vw, 8.5rem);
	}

	.number {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		font-weight: 500;
		letter-spacing: 0.02em;
	}

	.title :global(.script) {
		color: var(--color-acc);
	}

	.label {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.roman .value,
	.misspellings .roman,
	.points .name {
		font-style: italic;
	}

	.facts,
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.meaning,
	.hint,
	.lead {
		color: var(--color-dim);
	}

	h2 {
		font-size: var(--text-lg);
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	.misspellings {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
	}

	.misspellings li {
		display: flex;
		align-items: center;
		gap: 0.625rem;
	}

	.misspellings :global(.wrong) {
		color: var(--color-ink);
		opacity: 0.75;
		max-height: 8rem;
	}

	.review {
		display: grid;
		gap: 0.75rem;
	}

	.review div {
		display: grid;
		grid-template-columns: minmax(7rem, 9rem) minmax(0, 1fr);
		gap: 0.75rem;
	}

	.review dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.review dd {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
	}

	.review :global(.basis) {
		font-weight: 500;
	}

	.hint {
		font-size: 0.875rem;
	}

	.cards {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.points {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		gap: 0.5rem;
		writing-mode: horizontal-tb;
	}

	.points li {
		display: grid;
		grid-template-columns: 2.25rem auto;
		grid-template-rows: auto auto;
		align-items: center;
		column-gap: 0.5rem;
		padding: 0.5rem 0.625rem;
		border-radius: var(--radius-sm);
		background: var(--color-wash);
	}

	.glyph {
		grid-row: span 2;
		font-family: var(--font-mongol);
		font-size: 1.5rem;
		line-height: 1;
		text-align: center;
	}

	.glyph.tag {
		padding: 0.25rem 0;
		border: 1px dashed var(--color-hairline);
		border-radius: 0.375rem;
		color: var(--color-acc);
		font-family: var(--font-sans);
		font-size: 0.6875rem;
		font-weight: 600;
	}

	.points code {
		font-family: var(--font-mono);
		font-size: 0.8125rem;
	}

	.points .name {
		color: var(--color-dim);
		font-size: 0.8125rem;
	}

	.citation {
		padding: 0.875rem 1rem;
		border-left: 3px solid var(--color-acc);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--color-wash);
		font-size: 0.9375rem;
		line-height: 1.6;
		overflow-wrap: anywhere;
		user-select: all;
	}

	.updated {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.updated a {
		color: inherit;
	}

	.replaced {
		margin-top: 0.5rem;
		font-size: 0.875rem;
	}

	/* Across: the script stands at the left of the hero and the rest beside it;
	   the panels follow, two abreast where there is room. */
	.h {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.25rem;
	}

	.h > :global(*) {
		grid-column: 1 / -1;
	}

	.h > :global(.panel) {
		grid-column: auto;
	}

	.h > :global(.panel.cite) {
		grid-column: 1 / -1;
	}

	.h :global(.rejected) {
		align-items: flex-start;
	}

	.h :global(.rejected .entry-card) {
		margin-top: 0.5rem;
		width: fit-content;
	}

	.h .hero {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-areas:
			'title number'
			'title names'
			'title facts'
			'title meaning'
			'title actions';
		grid-template-rows: auto auto auto 1fr auto;
		column-gap: clamp(1.5rem, 5vw, 3.5rem);
		row-gap: 0.75rem;
		padding: clamp(1.5rem, 4vw, 2.75rem);
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
		margin-bottom: 0.75rem;
	}

	.h .title {
		grid-area: title;
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 6rem;
		padding-right: clamp(1.5rem, 5vw, 3.5rem);
		border-right: 1px solid var(--color-hairline);
	}

	.h .title :global(.script) {
		font-size: min(var(--hero), calc(26rem / (var(--letters) * 0.62))) !important;
		line-height: 1;
	}

	.h .number {
		grid-area: number;
	}

	.h .names {
		grid-area: names;
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.h .headword {
		font-size: var(--text-display);
		font-weight: 300;
		letter-spacing: -0.035em;
		line-height: var(--text-display--line-height);
	}

	.h .roman,
	.h .spellings {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
		font-size: var(--text-lg);
	}

	.h .facts {
		grid-area: facts;
	}

	.h .meaning {
		grid-area: meaning;
		max-width: 36rem;
	}

	.h .actions {
		grid-area: actions;
		margin-top: 0.5rem;
	}

	.h .notes {
		display: grid;
		gap: 0.75rem;
	}

	@media (width < 40rem) {
		.h {
			grid-template-columns: minmax(0, 1fr);
		}

		.h .hero {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'number' 'title' 'names' 'facts' 'meaning' 'actions';
			grid-template-rows: none;
		}

		.h .title {
			justify-content: flex-start;
			padding: 0 0 1rem;
			border-right: 0;
			border-bottom: 1px solid var(--color-hairline);
		}

		.h .title :global(.script) {
			font-size: min(5.5rem, calc(18rem / (var(--letters) * 0.62))) !important;
		}

		.h .review div {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.125rem;
		}
	}

	/* In columns, from the left: the word as tall as the page, its Cyrillic and
	   romanization lying beside it, the badges and the actions standing up, then
	   each panel a group of columns. */
	.v {
		display: flex;
		align-items: stretch;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v > :global(*) {
		flex: none;
		max-height: 100%;
	}

	.v .hero {
		display: flex;
		align-items: flex-start;
		gap: clamp(0.75rem, 2vw, 1.5rem);
		height: 100%;
	}

	.v .title {
		align-self: stretch;
		display: flex;
		align-items: center;
	}

	.v .title :global(.script) {
		font-size: min(
			clamp(3.5rem, 14vh, 8rem),
			calc((100dvh - 7rem) / (var(--letters) * 0.62))
		) !important;
		line-height: 1;
	}

	.v .names {
		display: flex;
		gap: 0.5rem;
		height: 100%;
	}

	.v .names p,
	.v .meaning {
		display: flex;
		gap: 0.375rem;
		max-height: 100%;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	.v .names .label,
	.v .names .label :global(.mongol) {
		writing-mode: vertical-lr;
	}

	.v .headword {
		font-size: 1.75rem;
		font-weight: 300;
	}

	.v .roman,
	.v .spellings {
		font-size: 1.0625rem;
	}

	/* Cyrillic that wraps into several columns needs a definite length of
	   column (its height) to count them by; without one it is laid out as a
	   single column and the rest is clipped. The window gives the length. */
	.v .meaning {
		max-width: none;
		font-size: 0.875rem;
		white-space: normal;
		height: min(22rem, calc(100dvh - 8rem));
		max-height: none;
	}

	.v .facts,
	.v .actions {
		flex-direction: column;
		flex-wrap: wrap;
		align-items: flex-start;
		align-content: flex-start;
		max-height: 100%;
	}

	.v .notes {
		display: flex;
		gap: 1rem;
	}

	.v h2 {
		font-size: 1.375rem;
		font-weight: 400;
	}

	.v :global(.panel) {
		max-height: 100%;
	}

	.v :global(.panel .mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.v .lead,
	.v .updated {
		max-height: 100%;
	}

	.v .misspellings,
	.v .cards {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		height: 100%;
	}

	.v .misspellings li {
		flex-direction: column;
		align-items: center;
	}

	.v .misspellings .roman,
	.v .citation,
	.v .hint {
		writing-mode: vertical-lr;
	}

	.v .misspellings .roman {
		font-size: 0.9375rem;
	}

	.v .review {
		display: flex;
		gap: 1rem;
		max-height: 100%;
	}

	.v .review div {
		display: flex;
		gap: 0.5rem;
		max-height: 100%;
	}

	.v .review dd {
		flex-direction: row;
		gap: 0.375rem;
	}

	.v .hint {
		max-height: 14rem;
		font-size: 0.8125rem;
	}

	.v .points {
		grid-template-columns: none;
		grid-template-rows: repeat(var(--rows), auto);
		grid-auto-flow: column;
		grid-auto-columns: 9rem;
		align-self: flex-start;
	}

	.v .citation {
		height: min(24rem, calc(100dvh - 8rem));
		border-left: 0;
		border-top: 3px solid var(--color-acc);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
		padding: 1rem 0.75rem;
		font-size: 0.875rem;
	}

	.v .updated {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
	}
</style>
