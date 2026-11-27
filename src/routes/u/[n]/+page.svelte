<script lang="ts">
	// One contributor: their name in every script they gave, their role and
	// how it changed, the day they joined, and their work: the entries they
	// reviewed and what they did, each linking to the entry. Someone shown by
	// number is shown by their number and their work alone.
	import { EVENT_LABELS, roleLabel } from '#lib/info/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered, spokenName } from '#lib/people.ts';
	import { fullName } from '#lib/contributors.ts';
	import { getLocale, isBichig, isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayFormatted, sayNumber, sayNumbered } from '#lib/ui/format.ts';
	import Pagination from '#lib/ui/Pagination.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const locale = getLocale();
	const id = $props.id();

	const person = $derived(data.profile);
	const name = $derived(person.name);
	const path = $derived(`/u/${person.id}`);

	// What search engines and shared links call them: never the script, which few can read there.
	const title = $derived.by(() => {
		if (!name) return m.seoInfoPersonNumbered({ n: String(person.id) });
		const first = locale === 'en' ? (name.latin ?? name.cyrillic) : (name.cyrillic ?? name.latin);
		return first ? fullName(first) : spokenName(name, person.id);
	});

	/** The names they gave in the scripts the heading does not show. */
	const others = $derived.by(() => {
		if (!name) return [];
		const out: { label: Label; text: string; lang: string }[] = [];
		if (name.cyrillic)
			out.push({ label: m.info_scriptCyrillic, text: fullName(name.cyrillic), lang: 'mn-Cyrl' });
		if (name.latin)
			out.push({ label: m.info_scriptLatin, text: fullName(name.latin), lang: 'mn-Latn' });
		return out;
	});

	const tally = $derived([
		{ label: m.info_accepted, n: data.tally.accepted },
		{ label: m.info_reviews, n: data.tally.reviews },
		{ label: m.info_changes, n: data.tally.changes }
	]);

	/** `?reviewed=…&page=…`, leaving out a list at its first page. */
	const query = (pages: { page: number; reviewed: number }) => {
		const parts = [];
		if (pages.reviewed > 1) parts.push(`reviewed=${pages.reviewed}`);
		if (pages.page > 1) parts.push(`page=${pages.page}`);
		return parts.length > 0 ? `?${parts.join('&')}` : '';
	};

	/** The address of a page of one list, keeping the other list where it is. */
	const at = (list: 'page' | 'reviewed', page: number) =>
		localize(path + query({ page: data.work.page, reviewed: data.reviewed.page, [list]: page })) +
		(list === 'page' ? '#changes' : '#reviewed');

	const canonical = $derived(path + query({ page: data.work.page, reviewed: data.reviewed.page }));
</script>

<Seo {title} description={m.seoInfoPersonDescription()} path={canonical} type="profile" />

{#snippet entry(e: { id: number; bichig: string; cyrillic: string })}
	<a class="entry" href={localize(`/w/${e.id}`)}>
		<Bichig text={e.bichig} twin={e.cyrillic} size={vertical ? '1.5rem' : '1.375rem'} />
		{#if !vertical}<span class="cyrillic" lang="mn-Cyrl" aria-hidden="true">{e.cyrillic}</span>{/if}
	</a>
{/snippet}

<div class={['profile', vertical ? 'v' : 'h']}>
	<header class="hero">
		<div class="who">
			<h1>
				{#if vertical && !name}
					<span class="upright-number"><Figure of={sayNumbered(person.id)} /></span>
				{:else}
					<PersonName {person} />
				{/if}
			</h1>
			{#if name}
				{#if !isBichig()}<p class="number">{numbered(person.id)}</p>{/if}
				{#if others.length > 0}
					<dl class="scripts">
						{#each others as other (other.lang)}
							<div>
								<dt><Text of={other.label} /></dt>
								<dd lang={other.lang}>{other.text}</dd>
							</div>
						{/each}
					</dl>
				{/if}
				{#if isBichig()}<p class="number upright-number">
						<Figure of={sayNumbered(person.id)} />
					</p>{/if}
				<p class="facts">
					{#if person.role}<Badge label={roleLabel(person.role)} tone="accent" />{/if}
					{#if person.joined}
						<time datetime={person.joined}>
							<Text of={sayFormatted(m.info_joined, { date: { date: person.joined } })} />
						</time>
					{/if}
				</p>
			{:else}
				<p class="note"><Text of={m.info_numberedNote} /></p>
			{/if}
		</div>
		{#if name && !vertical && (name.cyrillic || name.latin)}
			<span class="art" aria-hidden="true">
				<Bichig text={fullName(name.bichig)} size="display" />
			</span>
		{/if}
	</header>

	<dl class="tally">
		{#each tally as t, i (i)}
			<div>
				<dt><Text of={t.label} /></dt>
				<dd><Figure of={sayNumber(t.n)} /></dd>
			</div>
		{/each}
	</dl>

	{#if data.roles.length > 0}
		<section class="block" aria-labelledby="{id}-roles">
			<h2 id="{id}-roles"><Text of={m.info_roleHistory} /></h2>
			<ol class="roles">
				{#each data.roles as change (change.id)}
					<li>
						<time datetime={change.at}><Figure of={sayDate(change.at)} /></time>
						<span class="change">
							<Badge label={roleLabel(change.from)} />
							<Icon name="arrow-right" size={16} class="arrow" />
							<Badge label={roleLabel(change.to)} tone="accent" />
						</span>
						<span class="by">
							<Text of={m.info_changedBy} />
							<PersonName person={change.by} link />
						</span>
					</li>
				{/each}
			</ol>
		</section>
	{/if}

	<section id="reviewed" class="block" aria-labelledby="{id}-reviewed">
		<h2 id="{id}-reviewed"><Text of={m.info_reviews} /></h2>
		{#if data.reviewed.items.length === 0}
			<EmptyState icon="review" title={m.info_noReviews} />
		{:else}
			<ol class="items">
				{#each data.reviewed.items as item (item.id)}
					<li>
						{@render entry(item)}
						<StatusBadge status={item.status} />
						<time datetime={item.date}><Figure of={sayDate(item.date)} /></time>
					</li>
				{/each}
			</ol>
			<Pagination
				page={data.reviewed.page}
				pages={data.reviewed.pages}
				href={(p: number) => at('reviewed', p)}
			/>
		{/if}
	</section>

	<section id="changes" class="block" aria-labelledby="{id}-changes">
		<h2 id="{id}-changes"><Text of={m.info_changes} /></h2>
		{#if data.work.items.length === 0}
			<EmptyState icon="changes" title={m.info_noWork} />
		{:else}
			<ol class="items">
				{#each data.work.items as work (work.id)}
					<li>
						<span class="what">
							{#if work.type !== 'word.import'}<Text of={EVENT_LABELS[work.type]} />{/if}
						</span>
						{#if work.entry}{@render entry(work.entry)}{/if}
						{#if work.role}
							<span class="change">
								<Badge label={roleLabel(work.role.from)} />
								<Icon name="arrow-right" size={16} class="arrow" />
								<Badge label={roleLabel(work.role.to)} tone="accent" />
							</span>
						{/if}
						{#if work.person}<PersonName person={work.person} link class="whom" />{/if}
						{#if work.suggestion !== null}
							<a class="suggestion" href={localize(`/suggestions/${work.suggestion}`)}>
								<Text of={m.info_suggestion} />
								<span class="upright-number"><Figure of={sayNumbered(work.suggestion)} /></span>
							</a>
						{/if}
						<time datetime={work.at}><Figure of={sayDate(work.at)} /></time>
					</li>
				{/each}
			</ol>
			<Pagination
				page={data.work.page}
				pages={data.work.pages}
				href={(p: number) => at('page', p)}
			/>
		{/if}
	</section>
</div>

<style>
	h1,
	h2,
	p,
	ol,
	dl,
	dd {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	dt,
	time,
	.number,
	.note {
		color: var(--color-dim);
	}

	a {
		color: var(--color-ink);
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.facts,
	.change,
	.by,
	.suggestion {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.change :global(.arrow) {
		color: var(--color-dim);
	}

	/* Across: the name and the facts, the bichig name beside them, then the
	   counts and the lists, down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: clamp(2rem, 4vw, 3rem);
		max-width: 52rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .hero {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
	}

	.h .who {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	.h h1 {
		font-size: clamp(2rem, 4.5vw, 2.75rem);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.h .scripts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
	}

	.h .scripts div {
		display: flex;
		gap: 0.5rem;
	}

	.h .art {
		color: var(--color-acc);
	}

	.h .tally {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2.5rem;
		padding: 1.25rem 0;
		border-block: 1px solid var(--color-hairline);
	}

	.h .tally div {
		display: flex;
		flex-direction: column-reverse;
	}

	.h .tally dt {
		font-size: 0.875rem;
	}

	.h .tally :global(.figure) {
		font-size: var(--text-2xl);
		font-variant-numeric: tabular-nums;
	}

	.h .block {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		scroll-margin-top: calc(var(--bar) + 1rem);
	}

	.h h2 {
		font-size: var(--text-xl);
		font-weight: 600;
	}

	.h .roles,
	.h .items {
		display: flex;
		flex-direction: column;
	}

	.h .roles li,
	.h .items li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .items time {
		margin-left: auto;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	.h .entry {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
	}

	.h .cyrillic {
		font-weight: 500;
	}

	.h .what {
		min-width: 11rem;
	}

	@media (width < 34rem) {
		.h .hero {
			flex-direction: column-reverse;
			align-items: flex-start;
		}

		.h .art :global(.bichig) {
			font-size: 3rem !important;
		}
	}

	/* On the canvas, from the left: the name and the facts in columns, the
	   counts, the role's history, then the entries and the changes, a strip
	   each. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v .hero,
	.v .who,
	.v .scripts,
	.v .scripts div,
	.v .facts,
	.v .tally,
	.v .tally div,
	.v .block,
	.v .roles,
	.v .roles li,
	.v .items,
	.v .items li,
	.v .change,
	.v .by,
	.v .suggestion {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(2.25rem, min(5vw, 7vh), 3.5rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.15;
	}

	/* The other scripts' names, Cyrillic and Latin, lie on their side in a column. */
	.v .scripts dd {
		font-size: 0.9375rem;
		white-space: nowrap;
		writing-mode: vertical-lr;
	}

	.v .number,
	.v .facts,
	.v .change,
	.v .suggestion {
		height: auto;
	}

	.v .facts,
	.v .change,
	.v .by,
	.v .suggestion,
	.v .tally div {
		flex-direction: column;
		align-items: center;
	}

	.v .tally :global(.figure) {
		color: var(--color-acc);
		font-size: 1.5rem;
	}

	.v .block {
		padding-left: clamp(1rem, 2vw, 1.75rem);
		border-left: 1px solid var(--color-hairline);
	}

	.v h2 {
		color: var(--color-acc);
		font-size: 1.5rem;
		font-weight: 400;
	}

	.v .roles li,
	.v .items li {
		gap: 0.5rem;
		padding: 0 0.75rem;
	}

	.v .items li + li,
	.v .roles li + li {
		border-left: 1px solid var(--color-hairline);
	}

	.v .change :global(.arrow) {
		rotate: 90deg;
	}
</style>
