<script lang="ts">
	// One contributor: their name, their role and the day they joined, what
	// they have done counted, then their work day by day (the entries they
	// reviewed, the import the dictionary began with when it was theirs), their
	// changes on the site, and the entries they reviewed, each linking to it.
	// Someone shown by number is shown by their number and their work alone.
	import { m } from '#lib/paraglide/messages.js';
	import { fullName } from '#lib/contributors.ts';
	import { dayOf } from '#lib/day.ts';
	import { spokenName } from '#lib/people.ts';
	import { getLocale, isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList, { type ListedEvent } from '#lib/ui/EventList.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { letterLength } from '#lib/ui/length.ts';
	import {
		roleLabel,
		sayDate,
		sayFormatted,
		sayNumber,
		sayNumbered,
		statusLabel
	} from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import Pagination from '#lib/ui/Pagination.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import { ROLE_TONE } from '#lib/ui/roles.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Label, type Words } from '#lib/ui/words.ts';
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

	/** Their name in the other script read across, under the heading: data, as they gave it. */
	const caption = $derived.by(() => {
		if (!name) return null;
		if (locale === 'mn-Mong')
			return name.cyrillic ? { text: fullName(name.cyrillic), lang: 'mn-Cyrl' } : null;
		const other = locale === 'en' ? name.cyrillic : name.latin;
		return other ? { text: fullName(other), lang: locale === 'en' ? 'mn-Cyrl' : 'mn-Latn' } : null;
	});

	const ruled = $derived(data.days.reduce((n, d) => n + d.ruled, 0));
	const rejected = $derived(data.days.reduce((n, d) => n + d.rejected, 0));

	/** A word too long to stand readable in one cell of the canvas's grid, in em. */
	const LONG = 6;

	/** What they have done, counted, leaving out what they have not. */
	const tally = $derived(
		(
			[
				{ label: m.info_imported, n: data.imported?.count ?? 0 },
				{ label: m.info_reviews, n: data.tally.reviews },
				{ label: statusLabel('ruled'), n: ruled },
				{ label: statusLabel('rejected'), n: rejected },
				{ label: m.info_accepted, n: data.tally.accepted },
				{ label: m.info_changes, n: data.tally.changes }
			] satisfies { label: Label; n: number }[]
		).filter((t) => t.n > 0)
	);

	type Day = { key: string; date: string; icon: IconName; text: Words };
	/** Their work by day, the latest first: the days they reviewed on, and the import. */
	const timeline = $derived.by(() => {
		const out: Day[] = data.days.map((d) => ({
			key: `review-${d.date}`,
			date: d.date,
			icon: 'review',
			text: sayFormatted(d.count === 1 ? m.info_reviewedOne : m.info_reviewedCount, {
				count: { number: d.count }
			})
		}));
		if (data.imported)
			out.push({
				key: 'import',
				date: dayOf(data.imported.at),
				icon: 'book',
				text: sayFormatted(m.info_importedCount, { count: { number: data.imported.count } })
			});
		// The import is the oldest of a day: reviewed entries were imported first.
		return out.sort((a, b) => b.date.localeCompare(a.date) || (a.key === 'import' ? 1 : -1));
	});

	const work = $derived(
		data.work.items.map((w): ListedEvent => ({
			id: w.id,
			at: w.at,
			type: w.type,
			entry: w.entry,
			person: w.person,
			role: w.role,
			suggestion: w.suggestion
		}))
	);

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

<div class={['profile', vertical ? 'v' : 'h']}>
	<header class="hero">
		{#if name && !vertical}
			<span class="art" aria-hidden="true">
				<Bichig text={fullName(name.bichig)} size="clamp(1.5rem, 3vw, 2rem)" />
			</span>
		{/if}
		<div class="who">
			<h1>
				{#if vertical && !name}
					<Figure of={sayNumbered(person.id)} />
				{:else}
					<PersonName {person} />
				{/if}
			</h1>
			{#if caption}
				<p class="caption" lang={caption.lang} aria-hidden="true">{caption.text}</p>
			{/if}
			{#if name}
				<p class="facts">
					{#if person.role}<Badge
							label={roleLabel(person.role)}
							tone={ROLE_TONE[person.role]}
						/>{/if}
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
	</header>

	{#if tally.length > 0}
		<dl class="tally" style:--cols={Math.max(4, tally.length)}>
			{#each tally as t (t.label)}
				<div>
					<dt><Text of={t.label} /></dt>
					<dd><Figure of={sayNumber(t.n)} /></dd>
				</div>
			{/each}
		</dl>
	{/if}

	{#if tally.length === 0}
		<EmptyState icon="changes" title={m.info_noWork} />
	{/if}

	{#if timeline.length > 0}
		<section class="block" aria-labelledby="{id}-work">
			<h2 id="{id}-work"><Text of={m.info_work} /></h2>
			<ol class="days">
				{#each timeline as day (day.key)}
					<li class={day.key === 'import' ? 'import' : 'review'}>
						<span class="icon" aria-hidden="true"><Icon name={day.icon} size={16} /></span>
						<span class="text"><Text of={day.text} /></span>
						<time datetime={day.date}><Figure of={sayDate(day.date)} /></time>
					</li>
				{/each}
			</ol>
		</section>
	{/if}

	{#if data.roles.length > 0}
		<section class="block" aria-labelledby="{id}-roles">
			<h2 id="{id}-roles"><Text of={m.info_roleHistory} /></h2>
			<ol class="roles">
				{#each data.roles as change (change.id)}
					<li>
						<time datetime={change.at}><Figure of={sayDate(change.at)} /></time>
						<span class="change">
							<Badge label={roleLabel(change.from)} tone={ROLE_TONE[change.from]} />
							<Icon name="arrow-right" size={16} class="arrow" />
							<Badge label={roleLabel(change.to)} tone={ROLE_TONE[change.to]} />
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

	{#if data.work.items.length > 0}
		<section id="changes" class="block" aria-labelledby="{id}-changes">
			<h2 id="{id}-changes"><Text of={m.info_changes} /></h2>
			<EventList events={work} label={m.info_changes} />
			<Pagination
				page={data.work.page}
				pages={data.work.pages}
				href={(p: number) => at('page', p)}
			/>
		</section>
	{/if}

	{#if data.reviewed.items.length > 0}
		<section id="reviewed" class="block" aria-labelledby="{id}-reviewed">
			<h2 id="{id}-reviewed"><Text of={m.info_reviews} /></h2>
			<ol class="entries">
				{#each data.reviewed.items as item (item.id)}
					<li class={[vertical && letterLength(item.bichig) > LONG && 'long']}>
						<a
							class="entry"
							href={localize(`/w/${item.id}`)}
							style:--length={letterLength(item.bichig)}
							style:--letters={item.cyrillic.length}
						>
							<span class="script">
								<Bichig text={item.bichig} twin={item.cyrillic} size="var(--glyph)" />
							</span>
							{#if !vertical}
								<span class="cyrillic" lang="mn-Cyrl" aria-hidden="true">{item.cyrillic}</span>
							{/if}
							<span class={['state', item.status]}>
								<Icon name={item.status} size={14} />
								<span class="vh">{spoken(statusLabel(item.status))}</span>
							</span>
						</a>
					</li>
				{/each}
			</ol>
			<Pagination
				page={data.reviewed.page}
				pages={data.reviewed.pages}
				href={(p: number) => at('reviewed', p)}
			/>
		</section>
	{/if}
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
	.note,
	.caption {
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
	.by {
		display: inline-flex;
		align-items: center;
		gap: 0.625rem;
	}

	.change :global(.arrow) {
		color: var(--color-dim);
	}

	h2 {
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-acc) 12%, transparent);
		color: var(--color-acc);
	}

	.import .icon {
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.entry {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		height: 100%;
		padding: 0.625rem 0.75rem;
		border-radius: var(--radius-md);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
	}

	.entry:hover {
		box-shadow: inset 0 0 0 1px var(--color-acc);
	}

	.cyrillic {
		min-width: 0;
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.state {
		display: inline-flex;
		flex: none;
	}

	.state.ruled {
		color: var(--color-ok);
	}

	.state.proposed {
		color: var(--color-info);
	}

	.state.rejected {
		color: var(--color-danger);
	}

	.state.unreviewed {
		color: var(--color-dim);
	}

	/* Across: the name beside its bichig, the counts, then the work and the
	   reviewed entries down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: 2.25rem;
		max-width: 52rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .hero {
		display: flex;
		align-items: center;
		gap: 1.25rem;
	}

	.h .art {
		display: flex;
		max-height: 9rem;
	}

	.h .art :global(.bichig) {
		display: inline-block;
		max-height: 8.5rem;
	}

	.h .who {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.h .caption {
		font-size: 1.0625rem;
	}

	.h .facts {
		flex-wrap: wrap;
		margin-top: 0.25rem;
		font-size: 0.9375rem;
	}

	/* One row where there is room for all; narrower, rows that fill the width. */
	.h .tally {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.h .tally {
			display: grid;
			grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		}
	}

	.h .tally div {
		display: flex;
		flex: 1 1 8.5rem;
		flex-direction: column-reverse;
		justify-content: flex-end;
		gap: 0.125rem;
		padding: 0.875rem 1rem;
		border-radius: var(--radius-md);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
	}

	.h .tally dt {
		font-size: 0.875rem;
	}

	.h .tally dd {
		font-size: 1.75rem;
		font-weight: 300;
		font-variant-numeric: tabular-nums;
		line-height: 1.15;
	}

	.h .block {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
		scroll-margin-top: calc(var(--bar) + 1rem);
	}

	.h .days li,
	.h .roles li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.875rem;
		min-height: 3.25rem;
		padding: 0.5rem 0.25rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	.h .days li:first-child,
	.h .roles li:first-child {
		border-top: 1px solid var(--color-hairline);
	}

	.h .days .text {
		flex: 1;
	}

	.h .days time {
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	.h .entries {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
		gap: 0.5rem;
	}

	/* The script in a slot of its own, its card as tall as it needs; beside it
	   the Cyrillic, on one line however long, over its standing. */
	.h .entry {
		--glyph: clamp(0.875rem, calc(3.5rem / var(--length)), 1.5rem);
		display: grid;
		grid-template-columns: 1.75rem minmax(0, 1fr);
		grid-template-rows: 1fr auto auto 1fr;
		gap: 0.125rem 0.625rem;
		min-height: 4.75rem;
	}

	.h .entry .script {
		display: flex;
		grid-row: 1 / -1;
		align-self: center;
		justify-content: center;
	}

	.h .entry :global(.bichig) {
		max-height: none;
		line-height: 1.15;
		white-space: nowrap;
	}

	.h .cyrillic {
		grid-row: 2;
		grid-column: 2;
		font-size: clamp(0.8125rem, calc(11.5rem / var(--letters)), 1rem);
		line-height: 1.3;
	}

	.h .state {
		grid-row: 3;
		grid-column: 2;
	}

	/* On the canvas, from the left: the name and the facts in columns, the
	   counts, then the work, the changes and the reviewed entries, each after
	   a hairline. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v .hero,
	.v .who,
	.v .facts,
	.v .tally,
	.v .tally div,
	.v .block,
	.v .days,
	.v .days li,
	.v .roles,
	.v .roles li,
	.v .change,
	.v .by {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 0.75rem;
		max-height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		max-height: var(--room);
	}

	.v h1 {
		--leading: 1.2;
		font-size: clamp(1.875rem, 3.4vw, 2.75rem);
		font-weight: 400;
	}

	.v .caption {
		font-size: 0.9375rem;
		white-space: nowrap;
		writing-mode: vertical-lr;
	}

	.v .facts,
	.v .change,
	.v .by,
	.v .tally div {
		flex-direction: column;
		align-items: center;
	}

	.v .tally {
		gap: 0;
		height: 100%;
	}

	.v .tally div {
		height: 100%;
		padding: 0 0.75rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .tally dd {
		font-size: 1.75rem;
		font-weight: 300;
	}

	.v .block {
		height: 100%;
		padding-left: clamp(1rem, 2vw, 1.75rem);
		border-left: 1px solid var(--color-hairline);
	}

	.v h2 {
		font-size: 1.375rem;
		font-weight: 400;
	}

	/* A day a strip, as many under one another as the column holds. */
	.v .days {
		display: grid;
		grid-template-rows: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		align-items: stretch;
		gap: 0;
		height: 100%;
		max-height: var(--room);
	}

	.v .roles {
		height: 100%;
	}

	.v .days li,
	.v .roles li {
		gap: 0.5rem;
		padding: 0 0.75rem;
	}

	.v .days li,
	.v .roles li + li {
		border-left: 1px solid var(--color-hairline);
	}

	.v .change :global(.arrow) {
		rotate: 90deg;
	}

	.v .entries {
		display: grid;
		flex: none;
		grid-template-rows: repeat(auto-fill, minmax(min(9rem, 100%), 1fr));
		grid-auto-columns: 3rem;
		grid-auto-flow: column;
		gap: 0.5rem;
		height: 100%;
		max-height: var(--room);
	}

	/* A card holds its word whole and its standing under it, at the foot: the
	   word is set by the card's own height, a long one over two cells. */
	.v .entries li {
		container-type: size;
	}

	.v .entries .long {
		grid-row: span 2;
	}

	.v .entry {
		--glyph: clamp(0.75rem, calc((100cqh - 3.5rem) / var(--length)), 1.375rem);
		flex-direction: column;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.75rem 0.5rem;
	}

	.v .entry .script {
		flex: none;
	}

	.v .entry :global(.mongol) {
		max-height: none;
		white-space: nowrap;
	}
</style>
