<script lang="ts">
	// One person, as an entry shows a word: their name standing large at the left, and beside it
	// their name in the other script, what they have done, and what they did last. Someone shown by
	// number is shown by their number and their work alone.
	import Fold from '#lib/ui/Fold.svelte';
	import { fullName } from '#lib/contributors.ts';
	import { dayOf } from '#lib/day.ts';
	import Line from '#lib/editorial/Line.svelte';
	import Tally from '#lib/editorial/Tally.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { shownName, spokenName } from '#lib/people.ts';
	import { atLeast } from '#lib/session.ts';
	import Rack from '#lib/shelf/Rack.svelte';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { getLocale, isVertical, localize } from '#lib/shell/locale.ts';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList from '#lib/ui/EventList.svelte';
	import { day, roleLabel, sayFormatted, statusLabel } from '#lib/ui/format.ts';
	import Pagination from '#lib/ui/Pagination.svelte';
	import Part from '#lib/ui/Part.svelte';
	import PersonName from '#lib/ui/PersonName.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const locale = getLocale();

	const person = $derived(data.profile);
	const name = $derived(person.name);
	const path = $derived(`/u/${person.id}`);
	// Across, a name given in the script alone is the heading itself.
	const standing = $derived(name && (vertical || shownName(name, locale).script !== 'bichig'));

	// What search engines and shared links call them: never the script, which few can read there.
	const title = $derived.by(() => {
		if (!name) return m.seoInfoPersonNumbered({ n: String(person.id) });
		const first = locale === 'en' ? (name.latin ?? name.cyrillic) : (name.cyrillic ?? name.latin);
		return first ? fullName(first) : spokenName(name, person.id);
	});

	/** Their name in the other script read across, under the heading: data, as they gave it. */
	const caption = $derived.by(() => {
		if (!name) return null;
		if (vertical) return name.cyrillic ? { text: fullName(name.cyrillic), lang: 'mn-Cyrl' } : null;
		const other = locale === 'en' ? name.cyrillic : name.latin;
		return other ? { text: fullName(other), lang: locale === 'en' ? 'mn-Cyrl' : 'mn-Latn' } : null;
	});

	const sum = (count: (day: (typeof data.days)[number]) => number) =>
		data.days.reduce((n, d) => n + count(d), 0);
	const counts = $derived([
		{ label: m.info_imported, n: data.imported?.count ?? 0 },
		{ label: m.info_reviews, n: data.tally.reviews },
		{ label: statusLabel('ruled'), n: sum((d) => d.ruled) },
		{ label: statusLabel('rejected'), n: sum((d) => d.rejected) },
		{ label: m.info_accepted, n: data.tally.accepted },
		{ label: m.info_changes, n: data.tally.changes }
	]);

	/** Their work by day, the latest first: the days they reviewed on, and the import. */
	const days = $derived.by(() => {
		const out = data.days.map((d) => ({
			date: d.date,
			first: false,
			text: sayFormatted(d.count === 1 ? m.info_reviewedOne : m.info_reviewedCount, {
				count: { number: d.count }
			})
		}));
		if (data.imported)
			out.push({
				date: dayOf(data.imported.at),
				first: true,
				text: sayFormatted(m.info_importedCount, { count: { number: data.imported.count } })
			});
		// The import is the oldest of a day: reviewed entries were imported first.
		return out.sort((a, b) => b.date.localeCompare(a.date) || (a.first ? 1 : -1));
	});
	/** How many of the days stand open; the rest wait under a line. */
	const DAYS = 12;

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
</script>

<Seo
	{title}
	description={m.seoInfoPersonDescription()}
	path={path + query({ page: data.work.page, reviewed: data.reviewed.page })}
	type="profile"
/>

{#snippet work(list: typeof days)}
	<dl>
		{#each list as { date, first, text } (`${date} ${first}`)}
			<Line label={day(date)}><Text of={text} /></Line>
		{/each}
	</dl>
{/snippet}

<article class={['profile', vertical ? 'v' : 'h', !standing && 'alone']}>
	{#if name && standing}
		{@const script = fullName(name.bichig)}
		<svelte:element this={vertical ? 'h1' : 'div'} class="name">
			<span aria-hidden="true"><Spelling text={script} columns={2} /></span>
			{#if vertical}<span class="vh" lang="mn-Cyrl">{spokenName(name, person.id)}</span>{/if}
		</svelte:element>
	{/if}

	<header>
		{#if !(vertical && standing)}<h1><PersonName {person} /></h1>{/if}
		{#if caption}
			<p class="caption" lang={caption.lang} aria-hidden="true">{caption.text}</p>
		{/if}
		{#if !name}
			<p class="about"><Text of={m.info_numberedNote} /></p>
		{:else if person.role && person.joined}
			<p class="about">
				<span><Text of={roleLabel(person.role)} /></span>
				<time datetime={person.joined}>
					<Text of={sayFormatted(m.info_joined, { date: { date: person.joined } })} />
				</time>
			</p>
		{/if}
		<Tally {counts} />
	</header>

	<div class="inside">
		{#if counts.every((count) => count.n === 0)}<EmptyState title={m.info_noWork} quiet />{/if}

		{#if data.work.items.length > 0}
			<Part title={m.info_changes} id="changes">
				<EventList events={data.work.items} label={m.info_changes} />
				<Pagination
					page={data.work.page}
					pages={data.work.pages}
					href={(page: number) => at('page', page)}
				/>
			</Part>
		{/if}

		{#if data.reviewed.items.length > 0}
			<Part title={m.info_reviews} id="reviewed">
				<Rack
					words={data.reviewed.items.map((entry) => ({
						id: entry.id,
						bichig: entry.bichig,
						caption: entry.cyrillic,
						wrong: entry.status === 'rejected',
						under: entry.status === 'rejected' ? spoken(statusLabel('rejected')) : undefined
					}))}
					labelledby="reviewed"
				/>
				<Pagination
					page={data.reviewed.page}
					pages={data.reviewed.pages}
					href={(page: number) => at('reviewed', page)}
				/>
			</Part>
		{/if}

		{#if days.length > 0}
			<Part title={m.info_work}>
				{@render work(days.slice(0, DAYS))}
				{#if days.length > DAYS}
					<Fold title={m.ed_older}>{@render work(days.slice(DAYS))}</Fold>
				{/if}
			</Part>
		{/if}

		{#if name && data.roles.length > 0}
			<Part title={m.info_roleHistory}>
				<EventList
					events={data.roles.map(({ id, at, from, to, by }) => ({
						id,
						at,
						type: 'role.change',
						actor: by,
						role: { from, to }
					}))}
					label={m.info_roleHistory}
					about={{ bichig: fullName(name.bichig), roman: '' }}
				/>
			</Part>
		{/if}

		{#if data.user && atLeast(data.user.role, 'editor')}
			<Fold title={m.admin}>
				<ul>
					<li>
						<a href={localize(`/admin/people/${person.id}`)}><Text of={m.info_roleTools} /></a>
					</li>
					<li>
						<a href={localize(`/admin/rollback?of=${person.id}`)}>
							<Text of={m.admin_rollbackTitle} />
						</a>
					</li>
					<li>
						<a href={localize(`/suggestions?person=${person.id}`)}>
							<Text of={m.navSuggestions} />
						</a>
					</li>
				</ul>
			</Fold>
		{/if}
	</div>
</article>

<style>
	.profile {
		display: grid;
		grid-template-areas: 'name top' 'name inside';
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		column-gap: clamp(1.5rem, 4vw, 3.5rem);
		width: 100%;
		max-width: calc(var(--page) + 2 * var(--gutter));
		padding: 2rem var(--gutter) 4.5rem;
	}

	.alone {
		column-gap: 0;
	}

	h1,
	p,
	ul,
	dl {
		margin: 0;
	}

	.name {
		--max: 4.5rem;
		--room: clamp(14rem, calc(100dvh - var(--head) - 5rem), 28rem);
		--across: 14rem;
		position: sticky;
		top: 1.5rem;
		grid-area: name;
		align-self: start;
		color: var(--color-ink);
		font-weight: 400;
	}

	header {
		display: grid;
		grid-area: top;
		justify-items: start;
		gap: 0.375rem;
	}

	header h1 {
		font-size: 2.5rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.caption {
		font-size: 1.25rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.about {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1.25rem;
		color: var(--color-dim);
	}

	.inside {
		display: grid;
		grid-area: inside;
		gap: 3rem;
		align-content: start;
		min-width: 0;
		padding-top: 2.5rem;
	}

	dl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
		gap: 0.375rem 2rem;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
		padding: 0;
		list-style: none;
	}

	li a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-ink);
		text-decoration: none;
	}

	li a:hover {
		color: var(--color-acc);
	}

	.v {
		max-width: none;
	}

	/* What is said of them, in columns side by side under their name. */
	.v header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem 1.5rem;
	}

	.v .caption {
		width: 100%;
		font-size: 1.75rem;
		font-weight: 600;
	}

	.v .about {
		gap: 0.875rem;
		font-size: 1.125rem;
	}

	.v dl {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem 1.75rem;
	}

	.v li a {
		align-items: flex-start;
		min-width: 2.75rem;
		font-size: 1.1875rem;
	}

	@media (width < 48rem) {
		.profile {
			grid-template-areas: 'name top' 'inside inside';
			padding: 1.25rem var(--gutter) 3.5rem;
		}

		.profile:not(.alone) {
			column-gap: 1.25rem;
		}

		.name {
			--max: 2.5rem;
			--room: 11rem;
			--across: 6rem;
			position: static;
		}

		header {
			align-self: center;
		}

		/* A name of seventeen letters stays whole. */
		header h1 {
			font-size: clamp(1.25rem, 6.4vw, 1.875rem);
		}

		.v .caption {
			font-size: clamp(1.0625rem, 5.4vw, 1.375rem);
		}
	}
</style>
