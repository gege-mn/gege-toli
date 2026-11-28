<script lang="ts">
	// An entry, as titem shows a name: the word in bichig is the hero, drawn
	// in ink on the dotted canvas, its Cyrillic a caption under it and its
	// toolbar beside it. Under it, in plain words, how far it can be trusted.
	// Then what else is known: the spellings people get wrong, the entries it
	// replaced or shares its spelling with, and, folded away for those who
	// look, the word letter by letter and how to cite it.
	import { STATUS_TERMS } from '#lib/content/glossary.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { atLeast } from '#lib/session.ts';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
	import type { Status } from '#lib/words.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import EntryActions from '#lib/ui/EntryActions.svelte';
	import { posLabel, termMeaning } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import { estimateLength, measureLength } from '#lib/ui/length.ts';
	import Letters from '#lib/ui/Letters.svelte';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import When from '#lib/ui/When.svelte';
	import { spoken, type Label } from '#lib/ui/words.ts';
	import { statusLabel } from '#lib/ui/format.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const locale = getLocale();
	const vertical = isVertical(locale);
	// A citation is pasted into running text: the bichig site gives it in Cyrillic.
	const citeIn = isBichig(locale) ? SPOKEN : locale;

	const word = $derived(data.word);
	const headword = $derived(word.cyrillic[0]);
	const others = $derived(word.cyrillic.slice(1));
	const rejected = $derived(word.status === 'rejected');
	const reviewer = $derived(
		word.review ? (data.people[word.review.by] ?? { id: word.review.by, name: null }) : null
	);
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
		!!data.user && atLeast(data.user.role, 'editor') && !rejected && word.cyrillic.length > 1
	);

	// How far the word can be trusted, said as a person would say it.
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

	const links = $derived([
		...(rejected
			? []
			: [
					{
						href: localize(`/w/${word.id}/suggest`),
						label: m.word_suggest,
						icon: 'suggest' as const
					}
				]),
		{ href: localize(`/w/${word.id}/history`), label: m.word_history, icon: 'changes' as const },
		...(splittable
			? [{ href: localize(`/w/${word.id}/split`), label: m.ed_splitTitle, icon: 'edit' as const }]
			: [])
	]);

	// The word is set as large as its column allows: its length in em, guessed
	// from its letters until the face has measured it.
	let measured = $state.raw<{ text: string; length: number }>();
	const length = $derived(
		measured?.text === word.bichig ? measured.length : estimateLength(word.bichig)
	);
	$effect(() => {
		const text = word.bichig;
		let live = true;
		void measureLength(text).then((l) => {
			if (live) measured = { text, length: l };
		});
		return () => (live = false);
	});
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
		alternateName: [...others, word.roman],
		termCode: String(word.id),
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

{#snippet trust()}
	<div class="trust">
		<p class={['said', word.status]}>
			<span class="icon"><Icon name={word.status} size={18} /></span>
			<span class="text">
				<span class="words"><Text of={said} /></span>
				{#if reviewer && word.review}
					<span class="by">
						<PersonName person={reviewer} link />
						<When at={word.review.date} />
					</span>
				{/if}
			</span>
		</p>
		{#if word.unstableN}
			<p class="said note">
				<span class="icon"><Icon name="info" size={18} /></span>
				<span class="text"><span class="words"><Text of={m.word_unstableText} /></span></span>
			</p>
		{/if}
	</div>
{/snippet}

{#snippet also()}
	<p class="also">
		<span class="also-label"><Text of={m.word_also} /></span>
		<span class="forms" lang="mn-Cyrl">{others.join(' · ')}</span>
	</p>
{/snippet}

{#snippet related(other: (typeof data.replaces)[number], wrong: boolean)}
	<li>
		<a class={['other', wrong && 'wrong']} href={localize(`/w/${other.id}`)}>
			<span class="mark">
				<Icon name={wrong ? 'close' : other.status} size={14} />
				<span class="vh">{spoken(wrong ? m.word_wrong : statusLabel(other.status))}</span>
			</span>
			<span class="spelling">
				<Bichig text={other.bichig} twin={other.cyrillic[0]} size="1em" />
			</span>
			<span class="cyr" lang="mn-Cyrl" aria-hidden="true">{other.cyrillic.join(', ')}</span>
		</a>
	</li>
{/snippet}

<article class={['entry', vertical ? 'v' : 'h', word.status]} style:--length={length}>
	<section class="panel dotted" aria-labelledby="headword">
		<div class="panel-head">
			<span class="layer"><Text of={m.scriptName} /></span>
			{#if vertical}<span class="dot" aria-hidden="true"></span>{/if}
		</div>

		<div class="objects">
			<figure class="word">
				{#if rejected}
					<p class="tag bad">
						<Icon name="close" size={14} />
						<Text of={m.word_wrongTitle} />
					</p>
				{/if}
				<p class="script">
					<Bichig text={word.bichig} twin={word.roman} twinLang="mn-Latn" size="1em" />
				</p>
				<div class="tools">
					<EntryActions text={word.bichig} {links} label={m.word_actions} />
				</div>
				{#if vertical && others.length > 0}{@render also()}{/if}
				<figcaption class="caption">
					<h1 id="headword" class="cyrillic" lang="mn-Cyrl">{headword}</h1>
					{#if !vertical && others.length > 0}{@render also()}{/if}
				</figcaption>
			</figure>

			{#if data.replacement}
				<span class="towards" aria-hidden="true"><Icon name="arrow-right" size={24} /></span>
				<div class="rights">
					{#each [data.replacement, data.onward].filter((e) => e !== null) as right, i (right.id)}
						<a
							class={['right', i > 0 && 'onward']}
							href={localize(`/w/${right.id}`)}
							style:--length={estimateLength(right.bichig)}
						>
							<span class="tag good">
								<Icon name="done" size={14} />
								<Text of={i === 0 ? m.word_rightOne : m.word_onward} />
							</span>
							<span class="script">
								<Bichig text={right.bichig} twin={right.cyrillic[0]} size="1em" />
							</span>
							<span class="cyrillic" lang="mn-Cyrl" aria-hidden="true">
								{right.cyrillic.join(', ')}
							</span>
						</a>
					{/each}
				</div>
			{/if}
		</div>

		{#if !vertical}{@render trust()}{/if}
	</section>

	{#if vertical}{@render trust()}{/if}

	{#if splittable && data.needsSplit}
		<Notice tone="info" title={m.word_splitTitle} text={m.word_splitText} class="split-note" />
	{/if}

	<div class="about">
		{#if word.misspellings}
			<section class="part" aria-labelledby="misspellings">
				<h2 id="misspellings"><Text of={m.word_misspellings} /></h2>
				<Misspellings wrong={word.misspellings} right={word} labelledby="misspellings" />
			</section>
		{/if}

		{#if data.replaces.length > 0}
			<section class="part" aria-labelledby="replaces">
				<h2 id="replaces"><Text of={m.word_replaces} /></h2>
				<p class="hint"><Text of={m.word_replacesHint} /></p>
				<ul class="others">
					{#each data.replaces as other (other.id)}{@render related(other, true)}{/each}
				</ul>
			</section>
		{/if}

		{#if data.homographs.length > 0}
			<section class="part" aria-labelledby="homographs">
				<h2 id="homographs"><Text of={m.word_homographs} /></h2>
				<ul class="others">
					{#each data.homographs as other (other.id)}{@render related(
							other,
							other.status === 'rejected'
						)}{/each}
				</ul>
			</section>
		{/if}

		<details class="part more">
			<summary>
				<Icon name="chevron-right" size={16} />
				<span id="letters" class="summary"><Text of={m.word_letters} /></span>
			</summary>
			<div class="inside">
				<dl class="facts">
					<div>
						<dt><Text of={m.word_latin} /></dt>
						<dd>
							<span class="latin figure" lang="mn-Latn">{word.roman}</span>
							<CopyButton text={word.roman} label={m.word_copy} />
						</dd>
					</div>
				</dl>
				<p class="hint">
					<Text of={word.kind === 'stem' ? m.word_kindStem : m.word_kindForm} />{#if word.pos}<span
							class="pos"
						>
							· <Text of={posLabel(word.pos)} />
						</span>{/if}
				</p>
				<p class="hint"><Text of={m.word_codePointsHint} /></p>
				<Letters spelling={word.bichig} labelledby="letters" />
			</div>
		</details>

		<details class="part more">
			<summary>
				<Icon name="chevron-right" size={16} />
				<span class="summary"><Text of={m.word_cite} /></span>
			</summary>
			<div class="inside">
				<p class="citation" lang={citeIn === 'en' ? 'en' : 'mn-Cyrl'}>{citation}</p>
				<div class="cite-foot">
					<CopyButton text={citation} label={m.word_copy} />
					<p class="updated">
						<Text of={m.word_updated} />
						<a href={localize(`/w/${word.id}/history`)}><When at={data.updatedAt} /></a>
					</p>
				</div>
			</div>
		</details>
	</div>
</article>

<style>
	h1,
	h2,
	p,
	ul,
	dl,
	dd,
	figure {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	/* ---------- the canvas ---------- */

	.panel {
		display: flex;
		gap: 0.75rem;
	}

	.panel-head {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		color: var(--color-dim);
		font-size: 0.8125rem;
	}

	.objects {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: 1.5rem 2.5rem;
		min-width: 0;
	}

	/* The word, its toolbar level with its top, its Cyrillic under it. */
	.word {
		display: grid;
		flex: none;
		grid-template-areas:
			'script tools'
			'caption caption';
		grid-template-columns: auto auto;
		align-items: start;
		justify-items: start;
		gap: 0.625rem 1rem;
	}

	.rejected .word {
		grid-template-areas:
			'tag tag'
			'script tools'
			'caption caption';
	}

	.tag {
		grid-area: tag;
	}

	.word .script {
		grid-area: script;
	}

	.tools {
		grid-area: tools;
	}

	.caption {
		grid-area: caption;
	}

	/* Leading enough that the ink of the tails stays in its own box. */
	.script {
		--leading: 1.5;
		--hyphen: var(--color-acc);
		display: flex;
		color: var(--color-ink);
		font-size: clamp(
			1.5rem,
			min(calc(var(--room) / var(--length)), calc(var(--across) / 1.6)),
			var(--max)
		);
		white-space: nowrap;
	}

	.rejected .word .script {
		color: var(--color-danger);
	}

	.caption {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		max-width: 100%;
	}

	.cyrillic {
		color: var(--color-ink);
		font-size: 1.375rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	.also {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 0.375rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	.forms {
		color: var(--color-ink);
	}

	.tag {
		display: inline-flex;
		align-items: center;
		gap: 0.3125rem;
		padding: 0.1875rem 0.5rem;
		border-radius: 0.375rem;
		font-size: 0.8125rem;
		font-weight: 600;
		line-height: 1.25rem;
		white-space: nowrap;
	}

	.tag.bad {
		background: var(--color-danger);
		color: var(--color-paper);
	}

	.tag.good {
		background: var(--color-ok);
		color: var(--color-paper);
	}

	.towards {
		display: inline-flex;
		color: var(--color-dim);
	}

	.rights {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.right {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		padding: 0.75rem;
		border-radius: 1rem;
		color: var(--color-ink);
		text-decoration: none;
		transition: background-color 0.15s;
	}

	.right:hover {
		background: color-mix(in srgb, var(--color-acc) 8%, transparent);
	}

	.right .script {
		font-size: clamp(1.5rem, calc(var(--room) * 0.7 / var(--length)), 5rem);
	}

	.right .cyrillic {
		font-size: 1.125rem;
	}

	.onward .script {
		font-size: clamp(1.25rem, calc(var(--room) * 0.4 / var(--length)), 3rem);
	}

	/* ---------- trust ---------- */

	.trust {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.said {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		color: var(--color-ink);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.said .icon {
		display: inline-flex;
		flex: none;
		padding-top: 0.0625rem;
		color: var(--color-dim);
	}

	.said.ruled .icon {
		color: var(--color-ok);
	}

	.said.proposed .icon {
		color: var(--color-info);
	}

	.said.rejected .icon {
		color: var(--color-danger);
	}

	.by {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.5rem;
		margin-inline-start: 0.5rem;
		color: var(--color-dim);
	}

	.by::before {
		content: '·';
	}

	.said.note {
		color: var(--color-dim);
	}

	/* ---------- what else is known ---------- */

	h2 {
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: -0.005em;
	}

	.hint {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.others {
		display: flex;
		flex-wrap: wrap;
		gap: 0.625rem;
	}

	.other {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.5rem 0.875rem 0.5rem 0.625rem;
		border: 1px solid var(--color-hairline);
		border-radius: 1rem;
		background: var(--color-paper);
		color: var(--color-ink);
		text-decoration: none;
		transition: border-color 0.15s;
	}

	.other:hover {
		border-color: var(--color-acc);
	}

	.other .spelling {
		--leading: 1.5;
		display: flex;
		font-size: 1.625rem;
		max-height: 6rem;
	}

	.other.wrong .spelling {
		color: var(--color-danger);
	}

	.other .cyr {
		font-weight: 600;
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 999px;
		background: var(--color-wash);
		color: var(--color-dim);
	}

	.wrong .mark {
		background: color-mix(in srgb, var(--color-danger) 14%, var(--color-paper));
		color: var(--color-danger);
	}

	summary {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: fit-content;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem 0.5rem 0.625rem;
		border-radius: 0.875rem;
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 500;
		list-style: none;
		cursor: pointer;
		transition: background-color 0.15s;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		background: var(--color-wash);
	}

	summary :global(svg) {
		flex: none;
		color: var(--color-dim);
		transition: rotate 0.18s;
	}

	details[open] > summary :global(svg) {
		rotate: 90deg;
	}

	.inside {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.facts div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}

	.facts dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.facts dd {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.latin {
		font-size: 1.0625rem;
		font-style: italic;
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

	.cite-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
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

	/* ---------- across ---------- */

	/* The canvas as tall as the window leaves it, the word in its middle and
	   what it is worth under it; then one sheet of what else is known. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.h .panel {
		/* Room along the column: the window, less the bar, the canvas's own
		   head and edges, the caption, the trust line and the tool bar. */
		--room: clamp(7rem, 100dvh - var(--bar) - var(--tray) - 16rem, 24rem);
		/* Room across: the page, less the canvas's edges and the toolbar. */
		--across: calc(min(100vw, var(--page)) - 2 * var(--space) - 16rem);
		--max: 9rem;
		flex-direction: column;
		min-height: min(32rem, calc(100dvh - var(--bar) - var(--tray) - 2rem));
		padding: 1rem 1.25rem 1.5rem;
	}

	.h .objects {
		flex-wrap: wrap;
		padding-block: 0.5rem;
	}

	.h .trust {
		align-items: center;
		text-align: center;
	}

	.h .said {
		text-align: start;
	}

	@media (width < 40rem) {
		.h .by {
			display: flex;
			margin: 0;
		}

		.h .by::before {
			content: none;
		}
	}

	.h .about {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
	}

	.h .part {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 1.25rem clamp(1rem, 3vw, 1.75rem);
	}

	.h .part + .part {
		border-top: 1px solid var(--color-hairline);
	}

	.h .part.more {
		padding-block: 0.625rem;
	}

	.h .part.more summary {
		margin-inline-start: -0.625rem;
	}

	.h .part.more[open] {
		padding-bottom: 1.25rem;
	}

	.h .part.more .inside {
		padding-top: 0.5rem;
	}

	@media (width < 40rem) {
		.h .panel {
			--room: clamp(7rem, 100dvh - var(--bar) - var(--tray) - 19rem, 20rem);
			--across: calc(100vw - 2 * var(--space) - 15rem);
			--max: 6rem;
			min-height: 0;
			padding: 0.75rem 1rem 1rem;
		}

		.h.rejected .objects {
			flex-direction: column;
			align-items: flex-start;
		}

		.h.rejected .towards {
			rotate: 90deg;
			margin-inline-start: 1rem;
		}

		.h .trust {
			align-items: flex-start;
			text-align: start;
		}
	}

	/* ---------- in columns ---------- */

	/* Read left to right: the canvas, as tall as the page, the word filling
	   it; what it is worth; then each thing known a group of columns behind a
	   hairline, pinned to the top. */
	.v {
		display: flex;
		flex: 1 0 auto;
		align-items: stretch;
		gap: clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .panel {
		/* Room down the column: the page's, less the canvas's edges and the
		   caption under the word. */
		--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - 7.5rem);
		--across: 30rem;
		--max: 10rem;
		flex: none;
		gap: 1.5rem;
		height: 100%;
		padding: 1.5rem;
	}

	.v .panel-head {
		flex-direction: column;
		padding-right: 1.25rem;
		border-right: 1px solid var(--color-hairline);
		font-size: 0.9375rem;
	}

	.v .panel-head :global(.mongol) {
		--leading: 1.4;
	}

	.dot {
		width: 0.3125rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--color-acc);
	}

	.v .objects {
		align-items: flex-start;
		align-self: center;
	}

	/* In columns the toolbar and the other Cyrillic spellings stand beside
	   the word, the Cyrillic headword under the word alone. */
	.v .word {
		grid-template-areas:
			'script tools also'
			'caption tools also';
		grid-template-columns: auto auto auto;
		grid-template-rows: auto 1fr;
	}

	.v.rejected .word {
		grid-template-areas:
			'tag tools also'
			'script tools also'
			'caption tools also';
		grid-template-rows: auto auto 1fr;
	}

	.v .also {
		grid-area: also;
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		gap: 0.5rem;
		max-height: calc(var(--room) + 4rem);
	}

	.v .also .forms {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	/* A tag over the word is a mark alone in a column: its words are read out. */
	.v .tag {
		padding: 0.25rem;
	}

	.v .tag :global(.mongol) {
		display: none;
	}

	.v .towards {
		align-self: center;
	}

	.v .trust {
		flex: none;
		flex-direction: row;
		gap: 1rem;
		max-height: 100%;
	}

	.v .said {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
		font-size: 1.0625rem;
	}

	.v .said .text {
		display: flex;
		gap: 0.5rem;
		max-height: 100%;
	}

	.v .said .words :global(.mongol) {
		--leading: 1.5;
		max-height: calc(var(--room) - 3rem);
	}

	.v .by {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		margin: 0;
		font-size: 0.9375rem;
	}

	.v .by::before {
		content: none;
	}

	.v .by :global(a),
	.v .by :global([lang='mn-Cyrl']),
	.v .by :global([lang='mn-Latn']) {
		writing-mode: vertical-lr;
	}

	.v :global(.split-note) {
		flex: none;
	}

	.v .about {
		display: flex;
		flex: none;
		gap: var(--space);
		max-height: 100%;
	}

	.v .part {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 0.875rem;
		max-height: 100%;
		padding-inline-start: var(--space);
		border-inline-start: 1px solid var(--color-hairline);
	}

	.v h2 {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: var(--room);
	}

	.v .hint {
		font-size: 1rem;
	}

	.v .hint :global(.mongol) {
		--leading: 1.5;
	}

	.v .others {
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	.v .other {
		flex-direction: column;
		padding: 0.625rem 0.5rem;
	}

	.v .other .cyr {
		writing-mode: vertical-lr;
		font-size: 0.9375rem;
	}

	.v summary {
		flex-direction: column;
		width: auto;
		padding: 0.75rem 0.5rem;
		font-size: 1.0625rem;
		font-weight: 400;
	}

	.v details[open] > summary :global(svg) {
		rotate: 90deg;
	}

	.v .part.more {
		display: flex;
	}

	.v .inside {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.875rem;
		max-height: 100%;
	}

	.v .facts div {
		flex-direction: column;
		flex-wrap: nowrap;
	}

	.v .facts dd {
		flex-direction: column;
	}

	.v .latin {
		writing-mode: vertical-lr;
	}

	.v .pos {
		display: none;
	}

	/* A citation is Cyrillic or English; on its side its lines run right to
	   left, so they read in order with the head tilted. */
	.v .citation {
		writing-mode: vertical-rl;
		height: min(22rem, var(--room));
		border-left: 0;
		border-top: 3px solid var(--color-acc);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
		padding: 1rem 0.75rem;
		font-size: 0.875rem;
	}

	.v .cite-foot,
	.v .updated {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
	}

	@media (width < 40rem) {
		.v .panel {
			--across: calc(100vw - var(--rail) - 2 * var(--space) - 10rem);
			gap: 0.875rem;
			padding: 1rem 0.875rem;
		}

		.v .panel-head {
			padding-right: 0.75rem;
			font-size: 0.875rem;
		}
	}

	@media (height < 34rem) {
		.v .panel {
			--room: calc(26rem - 0.25rem - 7.5rem);
		}
	}
</style>
