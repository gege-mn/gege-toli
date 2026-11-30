<script lang="ts">
	// An entry, as titem shows a name: the search field on top, so the next
	// word is one keystroke away; then the word in bichig, the hero, drawn in
	// ink on the dotted canvas, its Cyrillic the page's heading centred under
	// it and its toolbar beside it. A rejected entry stands beside the right
	// one, the same size, and the way to the right one is the main action.
	// Beside the canvas (under it on a narrow screen), in plain words, how far
	// the word can be trusted and the spellings people get wrong; then the
	// entries it replaced or shares its spelling with, and, folded away for
	// those who look, the word letter by letter and how to cite it.
	import { STATUS_TERMS } from '#lib/content/glossary.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { atLeast } from '#lib/session.ts';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
	import type { Status } from '#lib/words.ts';
	import { PLACEHOLDER, SHORT_PLACEHOLDER } from '#lib/search/examples.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Byline from '#lib/ui/Byline.svelte';
	import { wordCard } from '#lib/ui/card.ts';
	import { differs } from '#lib/ui/differ.ts';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import EntryActions from '#lib/ui/EntryActions.svelte';
	import { fitted } from '#lib/ui/fitted.svelte.ts';
	import { posLabel, termMeaning } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import Letters from '#lib/ui/Letters.svelte';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import SearchBox from '#lib/ui/SearchBox.svelte';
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

	// What stands beside the canvas is short: there is room under it for the rest.
	const brief = $derived((word.misspellings?.length ?? 0) <= 6);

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

	// The spelling a rejected entry was replaced by, at the end of the chain.
	const right = $derived(rejected ? (data.onward ?? data.replacement) : null);

	const links = $derived([
		...(rejected
			? []
			: [
					{
						href: localize(`/w/${word.id}/suggest`),
						label: m.word_suggest,
						short: m.word_fix,
						icon: 'suggest' as const
					}
				]),
		{ href: localize(`/w/${word.id}/history`), label: m.word_history, icon: 'changes' as const },
		...(splittable
			? [
					{
						href: localize(`/w/${word.id}/split`),
						label: m.ed_splitTitle,
						short: m.word_split,
						icon: 'edit' as const
					}
				]
			: [])
	]);
	// Where the rejected romanization parts from the right one, marked.
	const wrongRoman = $derived.by(() => {
		if (!right) return null;
		const parts = differs(word.roman, right.roman);
		return parts[1] ? parts : null;
	});
	const waiting = $derived(
		data.waiting &&
			localize(
				`/suggestions?entry=${word.id}${data.waiting.tab === 'open' ? '' : `&tab=${data.waiting.tab}`}`
			)
	);

	// The word is set as large as its column allows. A rejected word and the
	// right one are set by the longer of the two, so they stand the same size.
	const fit = fitted(() => (right ? [word.bichig, right.bichig] : [word.bichig]));

	// The longer of the Cyrillic captions under them, in letters.
	const letters = $derived(
		Math.max(1, headword.length, right ? right.cyrillic.join(', ').length : 0)
	);
</script>

<Seo
	title={m.seo_wordTitle({ cyrillic: headword, roman: word.roman })}
	description={m.seo_wordDescription({ cyrillic: headword, roman: word.roman })}
	bgTitle={word.bichig}
	image={rejected
		? undefined
		: {
				path: wordCard(word.id, data.updatedAt),
				alt: `${headword} · ${m.siteName({}, { locale: citeIn })}`
			}}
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
			<span class="words"><Text of={said} /></span>
		</p>
		{#if reviewer && word.review}
			<p class="by"><Byline person={reviewer} at={word.review.date} /></p>
		{/if}
		{#if word.unstableN}
			<p class="said note">
				<span class="icon"><Icon name="info" size={18} /></span>
				<span class="words"><Text of={m.word_unstableText} /></span>
			</p>
		{/if}
		{#if data.waiting && waiting}
			<a class="waiting" href={waiting}>
				<span class="icon"><Icon name="suggest" size={18} /></span>
				<span class="words"><Text of={m.word_openSuggestions} /></span>
				<span class="count figure">{formatCount(data.waiting.count)}</span>
				<span class="go-on" aria-hidden="true"><Icon name="chevron-right" size={16} /></span>
			</a>
		{/if}
	</div>
{/snippet}

{#snippet also()}
	<p class="also">
		<span class="also-label"><Text of={m.word_also} /></span>
		<span class="forms" lang="mn-Cyrl">{others.join('\u00a0· ')}</span>
	</p>
{/snippet}

{#snippet related(other: (typeof data.replaces)[number], wrong: boolean)}
	<li>
		<a class={['other', wrong && 'wrong']} href={localize(`/w/${other.id}`)}>
			<span class="mark">
				<Icon name={wrong ? 'close' : other.status} size={14} />
				<span class="vh">{spoken(wrong ? m.word_wrong : statusLabel(other.status))}</span>
			</span>
			<span class="spelling" style:--length={letterLength(other.bichig)}>
				<Bichig text={other.bichig} twin={other.cyrillic[0]} size="1em" />
			</span>
			<span class="cyr" lang="mn-Cyrl" aria-hidden="true">{other.cyrillic.join(', ')}</span>
		</a>
	</li>
{/snippet}

<div
	class={['entry', vertical ? 'v' : 'h', word.status]}
	style:--length={fit.length}
	style:--letters={letters}
>
	<!-- The next word one keystroke away, as titem's name page has it. On the
	     page of one word the word is the heading; these words are only what
	     the field is for. -->
	<section class="ask" aria-label={spoken(m.search_title)}>
		<p class="heading"><Text of={m.search_title} /></p>
		<SearchBox
			q={headword}
			selects
			placeholder={PLACEHOLDER}
			short={SHORT_PLACEHOLDER}
			class="field"
		/>
	</section>

	<div class={['stage', brief && 'brief']}>
		<section class={['panel', 'dotted', right && 'pair']} aria-labelledby="headword">
			<div class="panel-head">
				<span class="layer"><Text of={m.scriptName} /></span>
			</div>

			<div class="objects">
				<figure class="word">
					{#if rejected}
						<p class="tag bad">
							<Icon name="close" size={14} />
							<Text of={m.word_wrongTitle} class="tag-words" />
						</p>
					{/if}
					<p class="script">
						<Bichig text={word.bichig} twin={word.roman} twinLang="mn-Latn" size="1em" />
					</p>
					{#if !right}
						<div class="tools">
							<EntryActions
								text={rejected ? undefined : word.bichig}
								{links}
								label={m.word_actions}
							/>
						</div>
					{/if}
					{#if vertical && others.length > 0}{@render also()}{/if}
					<figcaption class="caption">
						<h1 id="headword" class="cyrillic" lang="mn-Cyrl">{headword}</h1>
						{#if !vertical}
							<p class="roman" lang="mn-Latn">
								{#if wrongRoman}{wrongRoman[0]}<mark>
										{wrongRoman[1]}
									</mark>{wrongRoman[2]}{:else}{word.roman}{/if}
							</p>
							{#if others.length > 0}{@render also()}{/if}
						{/if}
					</figcaption>
				</figure>

				{#if right}
					<span class="towards" aria-hidden="true"><Icon name="arrow-right" size={24} /></span>
					<figure class="word right">
						<p class="tag good">
							<Icon name="done" size={14} />
							<Text of={m.word_rightOne} class="tag-words" />
						</p>
						<a class="script" href={localize(`/w/${right.id}`)}>
							<Bichig text={right.bichig} twin={right.cyrillic[0]} size="1em" />
						</a>
						<figcaption class="caption">
							<p class="cyrillic" lang="mn-Cyrl" aria-hidden="true">{right.cyrillic.join(', ')}</p>
							{#if !vertical}<p class="roman" lang="mn-Latn">{right.roman}</p>{/if}
						</figcaption>
					</figure>
					<div class="act">
						<div class="lead-on">
							<Button
								href={localize(`/w/${right.id}`)}
								label={m.word_goRight}
								icon="arrow-right"
								variant="primary"
								class="go"
							/>
						</div>
						<div class="tools">
							<EntryActions text={right.bichig} {links} label={m.word_actions} />
						</div>
					</div>
				{/if}
			</div>
		</section>

		<aside class="side">
			{@render trust()}

			{#if splittable && data.needsSplit}
				<Notice tone="info" title={m.word_splitTitle} text={m.word_splitText} class="split-note" />
			{/if}

			{#if word.misspellings}
				<section class="part" aria-labelledby="misspellings">
					<h2 id="misspellings"><Text of={m.word_misspellings} /></h2>
					<Misspellings wrong={word.misspellings} right={word} labelledby="misspellings" />
				</section>
			{/if}
		</aside>

		<div class="about">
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

			<div class="more-row">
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
							<Text
								of={word.kind === 'stem' ? m.word_kindStem : m.word_kindForm}
							/>{#if word.pos}<span class="pos">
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
		</div>
	</div>
</div>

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

	.heading {
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		white-space: nowrap;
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
		gap: 1rem;
		color: var(--color-dim);
		font-size: 0.8125rem;
	}

	.objects {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: 1.5rem;
		min-width: 0;
	}

	/* The word in the middle column, its toolbar to its right, and as much
	   room to its left, so that the word, its tag and the Cyrillic under it
	   share one centre. */
	.word {
		display: grid;
		flex: none;
		grid-template-areas:
			'. tag .'
			'. script tools'
			'caption caption caption';
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: start;
		justify-items: center;
		gap: 0.75rem 1rem;
	}

	.h .word {
		max-width: 100%;
	}

	.tag {
		grid-area: tag;
	}

	.word .script {
		grid-area: script;
	}

	/* Over the word, whose line is wider than its ink. */
	.tools {
		position: relative;
		z-index: 1;
		grid-area: tools;
		justify-self: start;
	}

	.caption {
		grid-area: caption;
	}

	/* Leading enough that the ink of the tails stays in its own box. The
	   column moved so the face's spine, not the middle of its line, stands
	   on the centre the tag and the caption share. */
	.script {
		translate: calc(-1 * var(--vui-spine)) 0;
		--leading: 1.5;
		--hyphen: var(--color-acc);
		display: flex;
		color: var(--color-ink);
		font-size: clamp(
			var(--min, 1.5rem),
			min(calc(var(--room) / var(--length)), calc(var(--across) / 1.6)),
			var(--max)
		);
		text-decoration: none;
		white-space: nowrap;
	}

	.rejected .word:not(.right) .script {
		color: var(--color-danger);
	}

	a.script {
		border-radius: 1rem;
		transition: background-color 0.15s;
	}

	a.script:hover {
		background: color-mix(in srgb, var(--color-acc) 8%, transparent);
	}

	.caption {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		max-width: 100%;
		text-align: center;
	}

	.cyrillic {
		color: var(--color-ink);
		font-weight: 600;
		letter-spacing: -0.015em;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	/* Romanization stands upright: in italic γ reads as y. */
	.roman {
		color: var(--color-dim);
		font-size: 1rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.roman mark {
		background: none;
		color: var(--color-danger);
		font-weight: 600;
		text-decoration: underline dotted;
		text-underline-offset: 0.2em;
	}

	.also {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.125rem 0.375rem;
		color: var(--color-dim);
		font-size: 1rem;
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
		flex: none;
		color: var(--color-dim);
	}

	.act {
		display: contents;
	}

	/* Over the empty edge of the word's wide line, which would take their touch. */
	.act > * {
		position: relative;
		z-index: 1;
	}

	.lead-on {
		display: flex;
		flex: none;
		justify-content: center;
	}

	/* A rejected word and the right one: the word, its tag and its caption one
	   under another, with no room beside it for tools, which are the pair's. */
	.pair .word {
		grid-template-areas: 'tag' 'script' 'caption';
		grid-template-columns: minmax(0, auto);
	}

	.pair .tools {
		justify-self: auto;
	}

	/* ---------- trust ---------- */

	.trust {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.said,
	.waiting {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		color: var(--color-ink);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.icon {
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

	.said.note {
		color: var(--color-dim);
	}

	/* The byline under the sentence, level with its words. */
	.by {
		padding-inline-start: 1.625rem;
		font-size: 0.9375rem;
	}

	.waiting {
		align-items: center;
		width: fit-content;
		margin-top: 0.25rem;
		padding: 0.375rem 0.625rem 0.375rem 0.5rem;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--color-acc) 9%, var(--color-paper));
		color: var(--color-acc);
		font-weight: 500;
		text-decoration: none;
	}

	.waiting .icon,
	.waiting .go-on {
		display: inline-flex;
		padding: 0;
		color: inherit;
	}

	.waiting:hover {
		background: color-mix(in srgb, var(--color-acc) 15%, var(--color-paper));
	}

	.count {
		font-weight: 600;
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

	/* A long word is set smaller, never too small to read, and its card grows. */
	.other .spelling {
		--leading: 1.5;
		display: flex;
		justify-content: center;
		min-width: 2.25rem;
		font-size: clamp(1rem, calc(8rem / var(--length)), 1.625rem);
	}

	.other .spelling :global(.mongol) {
		max-height: none;
		white-space: nowrap;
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

	/* As titem's name page: the heading and the field in one row; under them
	   the canvas, as tall as the window leaves it, and at desktop width a
	   column beside it with how far the word can be trusted and how it is
	   mistyped; the rest under the canvas. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.h .ask {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem 2rem;
	}

	.h .heading {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
	}

	.h .ask :global(.field) {
		max-width: none;
	}

	.h .stage {
		/* The canvas's share of the page: the page, less its edges and the
		   canvas's own. */
		--wide: calc(min(100vw, var(--page)) - 2 * var(--space) - 2.5rem);
		/* Room the toolbar takes beside a word, and as much again on its other
		   side, so the word stays centred. */
		--tools: 12.5rem;
		display: grid;
		grid-template-areas: 'panel' 'side' 'about';
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: 1.25rem;
	}

	.h .panel {
		grid-area: panel;
		/* Room along the column: the window, less the bar, the field, the
		   canvas's head and edges, the caption and the tool bar. */
		--room: clamp(7rem, 100dvh - var(--bar) - var(--tray) - 19.5rem, 34rem);
		--across: calc(var(--wide) - var(--tools));
		--max: 12rem;
		flex-direction: column;
		padding: 1rem 1.25rem 1.5rem;
	}

	/* As tall as the longest word it could hold, so the canvas keeps its size
	   while the face loads and measures the word. */
	.h .objects {
		min-height: calc(var(--room) + 5.5rem);
		padding-block: 0.25rem 0.5rem;
	}

	/* A rejected word and the right one side by side, the arrow between them
	   and the way to the right one directly under them, the pair in the middle
	   of the canvas and the toolbar beside the right one, all of it above the
	   tool bar. */
	.h .panel.pair {
		--room: clamp(6rem, 100dvh - var(--bar) - var(--tray) - 22.75rem, 34rem);
		--across: calc((var(--wide) - 14rem) / 2);
	}

	.h .pair .objects {
		display: grid;
		grid-template-areas:
			'. wrong towards right tools'
			'lead lead lead lead lead';
		grid-template-columns: minmax(0, 1fr) auto auto auto minmax(0, 1fr);
		grid-template-rows: auto auto;
		align-content: center;
		align-items: start;
		justify-items: center;
		gap: 1rem 1.5rem;
		min-height: calc(var(--room) + 10rem);
		padding-block: 0;
	}

	.h .pair .word {
		grid-area: wrong;
	}

	.h .pair .word.right {
		grid-area: right;
	}

	.h .pair .towards {
		grid-area: towards;
		align-self: center;
	}

	.h .pair .tools {
		grid-area: tools;
		justify-self: start;
		padding-top: 2.375rem;
	}

	.h .pair .lead-on {
		grid-area: lead;
	}

	.h .cyrillic {
		font-size: clamp(1.75rem, 3vw, 2.5rem);
	}

	/* Two long captions leave the toolbar its room beside them. */
	.h .pair .cyrillic {
		--col: calc((var(--wide) - 2 * 6.25rem - 8rem) / 2);
		font-size: clamp(0.875rem, min(calc(var(--col) / (0.6 * var(--letters))), 3vw), 2.5rem);
	}

	.h .side {
		grid-area: side;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1.25rem clamp(1rem, 3vw, 1.5rem);
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
	}

	.h .side .part {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h .about {
		grid-area: about;
		display: flex;
		flex-direction: column;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
	}

	.h .about .part {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 1.25rem clamp(1rem, 3vw, 1.75rem);
		border-bottom: 1px solid var(--color-hairline);
	}

	/* Letter by letter and the citation: one quiet row of two, the one
	   opened taking the row. */
	.h .more-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.5rem;
		padding: 0.5rem clamp(0.5rem, 2vw, 1.125rem);
	}

	.h .about .part.more {
		flex: none;
		padding: 0;
		border: 0;
	}

	.h .part.more[open] {
		flex-basis: 100%;
		order: -1;
		padding: 0 0 1rem 0.625rem;
	}

	.h .part.more[open] summary {
		margin-inline-start: -0.625rem;
	}

	.h .part.more .inside {
		padding-top: 0.5rem;
	}

	/* A desktop: the trust and the misspellings in a column beside the
	   canvas, from its top. */
	@media (width >= 64rem) {
		.h .stage {
			--wide: calc(min(100vw, var(--page)) - 2 * var(--space) - 22rem - 1.25rem - 2.5rem);
			grid-template-areas: 'panel side' 'about side';
			grid-template-columns: minmax(0, 1fr) 22rem;
			/* The column beside may run longer than the canvas: what is under
			   the canvas still follows it closely. */
			grid-template-rows: auto 1fr;
		}

		.h .stage.brief {
			grid-template-areas: 'panel side' 'panel about';
		}

		.h .side .part {
			gap: 0.625rem;
		}
	}

	/* A phone: the heading over the field, the toolbar as icons. */
	@media (width < 48rem) {
		.h {
			gap: 1rem;
		}

		.h .ask {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.75rem;
		}
	}

	@media (width < 40rem) {
		.h .stage {
			--wide: calc(100vw - 2 * var(--space) - 2rem);
			--tools: 7.5rem;
			gap: 1rem;
		}

		.h .panel {
			--room: clamp(9.125rem, 100dvh - var(--bar) - var(--tray) - 21rem, 22rem);
			--max: 8rem;
			padding: 0.75rem 1rem 1rem;
		}

		.h .objects {
			gap: 0.75rem;
		}

		/* The toolbar beside the way to the right word, so that the pair has
		   the canvas's whole width. */
		.h .panel.pair {
			--room: clamp(5.75rem, 100dvh - var(--bar) - var(--tray) - 20.5rem, 26rem);
			--across: calc((var(--wide) - 4rem) * 0.7);
			/* A face's line reaches past its ink, and would widen the page. */
			overflow-x: clip;
			--max: 9rem;
			--min: 1.25rem;
			--toolbar: row;
		}

		.h .pair .objects {
			grid-template-areas: 'wrong towards right' 'act act act';
			grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
			gap: 0.75rem;
			min-height: 0;
		}

		.h .act {
			grid-area: act;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: center;
			gap: 0.5rem;
		}

		.h .pair .tools {
			padding-top: 0;
		}

		.h .lead-on :global(.go) {
			padding-inline: 0.75rem;
			font-size: 0.9375rem;
		}

		.h .lead-on :global(.go svg) {
			display: none;
		}

		.h .pair .panel-head {
			display: none;
		}

		.h .pair .script {
			--leading: 1.15;
		}

		.h .pair .roman {
			font-size: 0.875rem;
		}

		.h .pair .cyrillic {
			--col: calc((var(--wide) - 3rem) / 2);
			font-size: clamp(0.875rem, calc(var(--col) / (0.56 * var(--letters))), 1.5rem);
		}

		.h .word {
			column-gap: 0.75rem;
		}
	}

	@media (width < 22.5rem) {
		.h .panel.pair {
			--wide: calc(100vw - 2 * var(--space) - 1rem);
			padding-inline: 0.5rem;
		}
	}

	/* Little room: a tag over a word is its mark alone, its words read out. */
	@media (width < 40rem), (height < 34rem) {
		.h .tag {
			padding: 0.25rem;
		}

		.h .tag :global(.tag-words) {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	/* A phone on its side: the heading and the field to the left of the
	   canvas, which has the window's height to itself; the toolbar a row of
	   icons beside the word. */
	@media (height < 34rem) and (width >= 40rem) {
		.h {
			display: grid;
			grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr);
			align-items: start;
			margin-top: -0.75rem;
		}

		.h .ask {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.625rem;
		}

		.h .heading {
			font-size: 1.5rem;
		}

		.h .stage {
			--wide: calc(100vw - 2 * var(--space) - 16rem - 1.25rem - 2rem);
			--tools: 15rem;
			grid-template-areas: 'panel' 'side' 'about';
			grid-template-columns: minmax(0, 1fr);
		}

		.h .panel {
			position: relative;
			--room: max(4rem, 100dvh - var(--bar) - var(--tray) - 6.75rem);
			--min: 1rem;
			--max: 8rem;
			gap: 0.5rem;
			padding: 0.625rem 1rem 0.75rem;
		}

		/* In the canvas's corner, the word's height its own. */
		.h .panel-head {
			position: absolute;
			top: 0.625rem;
			left: 1rem;
		}

		.h .objects {
			padding: 0;
		}

		/* The pair's way on and its toolbar beside it, where the window has no
		   height for them under it. */
		.h .panel.pair {
			--room: max(4rem, 100dvh - var(--bar) - var(--tray) - 6.75rem);
			--across: calc((100vw - 2 * var(--space) - 16rem - 1.25rem - 2rem - 17.5rem) / 2);
			--toolbar: row;
		}

		.h .pair .panel-head {
			display: none;
		}

		.h .pair .objects {
			grid-template-areas: 'wrong towards right act';
			grid-template-columns: auto auto auto auto;
			grid-template-rows: auto;
			justify-content: center;
			gap: 0.75rem;
			min-height: 0;
		}

		.h .act {
			grid-area: act;
			display: flex;
			flex-direction: column;
			align-items: center;
			align-self: center;
			gap: 0.75rem;
		}

		.h .pair .tools {
			padding-top: 0;
		}

		.h .word {
			gap: 0.375rem 0.75rem;
		}

		/* One word: under its toolbar how it is romanized and spelt otherwise,
		   so under the word its Cyrillic alone, clear of the tool bar. */
		.h .panel:not(.pair) {
			--room: max(4rem, 100dvh - var(--bar) - var(--tray) - 4.75rem);
		}

		.h .panel:not(.pair) .objects {
			min-height: calc(var(--room) + 2.25rem);
		}

		.h .panel:not(.pair) .word {
			grid-template-areas:
				'. tag .'
				'. script tools'
				'. script roman'
				'. script also'
				'caption caption caption';
			grid-template-rows: auto auto auto 1fr auto;
		}

		.h .panel:not(.pair) .caption {
			display: contents;
		}

		.h .panel:not(.pair) .cyrillic {
			grid-area: caption;
		}

		.h .panel:not(.pair) :is(.roman, .also) {
			justify-self: start;
			justify-content: flex-start;
			max-width: 9.5rem;
			padding-inline: 0.5rem;
			text-align: start;
		}

		.h .panel:not(.pair) .roman {
			grid-area: roman;
		}

		.h .panel:not(.pair) .also {
			grid-area: also;
		}

		/* The tag beside its word, not over it. */
		.h .pair .word {
			grid-template-areas: 'tag script .' 'caption caption caption';
			grid-template-columns: 1.75rem auto 1.75rem;
			column-gap: 0;
		}

		.h .script {
			--leading: 1.2;
		}

		.h .lead-on :global(.go) {
			padding-inline: 0.75rem;
			font-size: 0.9375rem;
		}

		.h .lead-on :global(.go svg) {
			display: none;
		}

		.h .cyrillic {
			font-size: 1.375rem;
		}

		.h .pair .cyrillic {
			--col: 7.5rem;
			font-size: clamp(0.875rem, calc(var(--col) / (0.56 * var(--letters))), 1.375rem);
		}

		.h .roman,
		.h .also {
			font-size: 0.875rem;
		}
	}

	/* A narrower one: the words over the pair's way on and its toolbar. */
	@media (height < 34rem) and (40rem <= width < 48rem) {
		.h {
			grid-template-columns: 13rem minmax(0, 1fr);
		}

		.h .stage {
			--wide: calc(100vw - 2 * var(--space) - 13rem - 1.25rem - 2rem);
		}

		.h .panel:not(.pair) {
			--max: 4rem;
		}

		.h .panel.pair {
			--room: max(4.375rem, 100dvh - var(--bar) - var(--tray) - 11rem);
			--across: calc((var(--wide) - 7rem) / 2);
		}

		.h .pair .objects {
			grid-template-areas: 'wrong towards right' 'act act act';
			grid-template-columns: auto auto auto;
			gap: 0.5rem 1rem;
		}

		.h .act {
			flex-direction: row;
		}
	}

	/* ---------- in columns ---------- */

	/* Read left to right: what the page is; the field lying flat at the top
	   and under it the canvas, the word filling it; how far the word can be
	   trusted and how it is mistyped; then each thing known a group of
	   columns behind a hairline. */
	.v {
		--field: clamp(15rem, 24vw, 20rem);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		gap: 1rem clamp(1.25rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .ask,
	.v .stage {
		display: contents;
	}

	.v .heading {
		grid-row: 1 / -1;
		grid-column: 1;
		padding-top: 0.25rem;
		font-size: clamp(1.875rem, min(3.4vw, 6vh), 2.75rem);
		font-weight: 400;
		letter-spacing: 0;
	}

	.v .heading :global(.mongol) {
		--leading: 1.2;
		max-height: var(--room);
	}

	.v :global(.field) {
		grid-row: 1;
		grid-column: 2;
	}

	.v .panel {
		grid-row: 2;
		grid-column: 2;
		/* Room down the column: the page's, less the field above, the
		   canvas's edges and the caption under the word. */
		--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - 12rem);
		--across: 30rem;
		--max: 12rem;
		gap: 1.5rem;
		min-width: var(--field);
		min-height: 0;
		padding: 1.5rem;
	}

	.v .side,
	.v .about {
		grid-row: 1 / -1;
		display: flex;
		gap: var(--space);
		max-height: 100%;
		min-height: 0;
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

	.v .objects {
		align-items: flex-start;
		align-self: center;
	}

	/* In columns the toolbar and the other Cyrillic spellings stand beside
	   the word, the Cyrillic headword under the word alone. */
	.v .word {
		grid-template-areas:
			'tag tools also'
			'script tools also'
			'caption tools also';
		grid-template-columns: auto auto auto;
		grid-template-rows: auto auto 1fr;
		justify-items: center;
	}

	.v .cyrillic {
		font-size: 1.5rem;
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
		max-height: calc(var(--room) + 4rem - 3.5rem);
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

	.v .lead-on {
		align-self: center;
	}

	.v .pair .word {
		grid-template-areas: 'tag also' 'script also' 'caption also';
		grid-template-columns: auto auto;
		grid-template-rows: auto auto 1fr;
	}

	.v .pair .tools {
		padding-top: 2.125rem;
	}

	/* With room, the tag's words stand in a column beside the word. */
	@media (width >= 64rem) and (height >= 40rem) {
		.v.rejected .word {
			grid-template-areas: 'side script tools also' '. caption tools also';
			grid-template-columns: auto auto auto auto;
			grid-template-rows: auto 1fr;
		}

		.v.rejected .pair .word {
			grid-template-areas: 'side script also' '. caption also';
			grid-template-columns: auto auto auto;
		}

		.v.rejected .tag {
			grid-area: side;
			flex-direction: column;
			padding: 0.375rem 0.125rem 0.5rem;
			font-weight: 400;
		}

		.v.rejected .tag :global(.mongol) {
			display: inline-block;
			--leading: 1.4;
		}

		.v.rejected .pair .tools {
			padding-top: 0;
		}
	}

	/* The button's words are whole: only the words on the canvas are cut to its room. */
	.v .act :global(.mongol) {
		max-height: none;
	}

	.v .trust {
		flex: none;
		flex-direction: row;
		gap: 1rem;
		max-height: 100%;
	}

	.v .said,
	.v .waiting {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
		font-size: 1.0625rem;
	}

	.v .said .words :global(.mongol),
	.v .waiting .words :global(.mongol) {
		--leading: 1.5;
		max-height: calc(var(--room) - 3rem);
	}

	.v .by {
		padding: 1.75rem 0 0;
		font-size: 0.9375rem;
	}

	.v .waiting {
		align-self: flex-start;
		margin: 0;
		padding: 0.625rem 0.375rem;
	}

	.v .waiting .go-on {
		rotate: 90deg;
	}

	.v :global(.split-note) {
		flex: none;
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

	/* The mark over the word, its Cyrillic beside it, as a misspelling's card
	   has its romanization. */
	.v .other {
		display: grid;
		grid-template-areas: 'mark .' 'spelling cyr';
		align-items: start;
		gap: 0.5rem 0.375rem;
		max-height: 100%;
		padding: 0.625rem 0.625rem 0.875rem 0.5rem;
	}

	.v .other .mark {
		grid-area: mark;
		justify-self: center;
	}

	.v .other .spelling {
		grid-area: spelling;
		font-size: clamp(
			1rem,
			min(calc(16rem / var(--length)), calc((var(--room) - 5rem) / var(--length))),
			1.75rem
		);
	}

	.v .other .cyr {
		grid-area: cyr;
		max-height: calc(var(--room) - 4rem);
		font-size: 0.9375rem;
		writing-mode: vertical-lr;
	}

	.v .more-row {
		display: flex;
		gap: var(--space);
		max-height: 100%;
	}

	.v summary {
		flex-direction: column;
		width: auto;
		padding: 0.75rem 0.5rem;
		font-size: 1.0625rem;
		font-weight: 400;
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

	/* A phone, as titem's: the heading and the field across the top, the
	   field at the foot of the heading; under them the canvas, as wide as the
	   window, the word filling it. */
	@media (width < 40rem) {
		.v {
			--window: calc(100vw - var(--rail) - 2 * var(--space));
			--field: calc(var(--window) - 3.25rem - 1rem);
			--head: 8.75rem;
			column-gap: 1rem;
		}

		.v {
			/* A word written beside the right one may widen the canvas, and the page. */
			grid-template-columns: 3.25rem minmax(var(--field), max-content);
		}

		/* The row is as tall as the heading, which is whole: the field at its
		   foot, the canvas under both. */
		.v .heading {
			grid-row: 1;
			padding-top: 0;
			font-size: 1.5rem;
		}

		.v .heading :global(.mongol) {
			max-height: var(--head);
		}

		.v :global(.field) {
			align-self: end;
		}

		.v .panel {
			grid-column: 1 / span 2;
			--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - var(--head) - 8.25rem);
			--across: calc(var(--window) - 2rem - 6.25rem);
			gap: 0.875rem;
			min-width: var(--window);
			padding: 1rem 0.875rem;
		}

		/* Too narrow for two words side by side: the wrong one over the right
		   one, each half the room down, the arrow turned to point down; the
		   toolbar and the way to the right one in a column beside them. */
		.v .panel.pair {
			--room: calc(
				(100dvh - var(--bar) - var(--tray) - 0.25rem - var(--head) - 1rem - 2rem - 8rem) / 2
			);
			--across: calc(var(--window) - 2rem - 8rem);
			--min: 1.125rem;
		}

		.v .pair .objects {
			display: grid;
			grid-template-areas: 'wrong tools' 'towards lead' 'right lead';
			grid-template-columns: minmax(0, 1fr) auto;
			align-self: stretch;
			align-content: center;
			align-items: center;
			justify-items: center;
			gap: 0.5rem;
		}

		.v .pair .word {
			grid-area: wrong;
			gap: 0.5rem;
		}

		.v .pair .word.right {
			grid-area: right;
		}

		.v .pair .towards {
			grid-area: towards;
			rotate: 90deg;
		}

		.v .pair .tools {
			grid-area: tools;
			align-self: start;
			padding-top: 0;
		}

		.v .pair .lead-on {
			grid-area: lead;
			align-self: end;
		}

		.v .cyrillic {
			font-size: clamp(0.875rem, calc(var(--across) / (0.56 * var(--letters))), 1.375rem);
		}

		.v .panel-head {
			padding-right: 0.75rem;
			font-size: 0.875rem;
		}
	}

	/* A small phone, with no width for the canvas's own label. */
	@media (width < 24rem) {
		.v .panel {
			--across: calc(var(--window) - 2rem - 5rem);
		}

		.v .panel-head {
			display: none;
		}
	}

	/* A short phone, where a long word is set smaller still. */
	@media (width < 40rem) and (height < 44rem) {
		.v .panel {
			--min: 1rem;
		}
	}

	/* A short phone, with no height for one word over the other: side by side,
	   the toolbar under them and the way to the right one beside. */
	@media (width < 40rem) and (34rem <= height < 44rem) {
		.v .panel.pair {
			--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - var(--head) - 1rem - 6.5rem);
			--across: calc(var(--window) / 2 - 4rem);
			--toolbar: row;
			/* The way on clear of the fade at the window's edge. */
			padding-inline: 0.5rem 1rem;
		}

		.v .towards :global(svg) {
			width: 16px;
			height: 16px;
		}

		.v .pair .objects {
			gap: 0.25rem;
			grid-template-areas: 'wrong towards right lead' 'tools tools tools lead';
			grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto;
		}

		.v .pair .towards {
			rotate: none;
		}

		.v .pair .tools,
		.v .pair .lead-on {
			align-self: center;
		}
	}

	/* The word's Cyrillic lies beside it, not under it, where the column is
	   short or two words stand side by side on a phone. */
	@media (height < 34rem) {
		.v .word {
			grid-template-areas: 'tag . tools also' 'script caption tools also';
			grid-template-columns: auto auto auto auto;
			grid-template-rows: auto 1fr;
		}

		.v .cyrillic {
			max-height: var(--room);
			font-size: 1rem;
			writing-mode: vertical-lr;
			white-space: nowrap;
		}
	}

	@media (height < 34rem), (width < 40rem) {
		.v .pair .word {
			grid-template-areas: 'tag . also' 'script caption also';
			grid-template-columns: auto auto auto;
			grid-template-rows: auto 1fr;
			column-gap: 0.125rem;
		}

		.v .pair .script :global(.mongol) {
			--leading: 1.15;
		}

		.v .pair .lead-on :global(.go) {
			padding-block: 0.75rem;
			font-size: 1rem;
		}

		.v .pair .cyrillic {
			max-height: var(--room);
			font-size: min(1rem, calc(var(--room) / (0.56 * var(--letters))));
			writing-mode: vertical-lr;
			white-space: nowrap;
		}
	}

	/* A phone on its side: the heading, then the field over the canvas, the
	   word as tall as the rest of the column. */
	@media (height < 34rem) {
		.v {
			row-gap: 0.75rem;
		}

		.v .panel {
			--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - 5.75rem);
			--across: 12rem;
			--min: 1rem;
			padding: 0.875rem 1rem;
		}

		.v .objects {
			align-self: stretch;
			align-items: center;
		}

		.v .also {
			max-height: var(--room);
		}

		.v .also .forms {
			max-height: calc(var(--room) - 3rem);
		}

		.v .facts dd,
		.v .cite-foot {
			flex-direction: row;
			align-items: flex-start;
		}

		/* The pair and the way on in the first screen. */
		.v .panel.pair {
			--room: calc(100dvh - var(--bar) - var(--tray) - 0.25rem - 7.5rem);
			--across: calc((100vw - var(--rail) - 20rem) / 2);
			--min: 0.875rem;
		}

		.v .pair .panel-head {
			display: none;
		}

		.v .pair .objects {
			align-self: center;
			gap: 0.75rem;
		}
	}
</style>
