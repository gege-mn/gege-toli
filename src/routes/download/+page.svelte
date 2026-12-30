<script lang="ts">
	// What a visitor can take away: the newest month in each format, or until the first the
	// repository on GitHub; the line that credits it; and the meanings, a file of their own under
	// another licence. What few look for is folded under them: how to check a download, the
	// earlier months, the files of every day, and what each field is.
	import Fold from '#lib/ui/Fold.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { FileLink, SnapshotFile } from '#lib/server/downloads.ts';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { COUNTS, DATA_LICENCE, MEANINGS, REPOSITORY, siteOrigin } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import Copy from '#lib/ui/Copy.svelte';
	import { FIELD_LABEL } from '#lib/ui/events.ts';
	import { formatBytes, formatDate, sayFormatted } from '#lib/ui/format.ts';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { say, type Message } from '#lib/ui/words.ts';
	import { FIELDS } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	// The line is pasted into running text: the bichig site gives it in Cyrillic, as it cites a word.
	const locale = isBichig() ? SPOKEN : getLocale();
	const AUTHORS = m.word_citeAuthors({}, { locale });
	const CREDIT = `${AUTHORS}, ${DATA_LICENCE.name}, ${REPOSITORY}`;

	const ZIP = `${REPOSITORY}/archive/refs/heads/main.zip`;
	const DATA = `${REPOSITORY}/tree/main/data`;
	const DEFINITIONS = 'definitions/definitions.jsonl';
	const README = `${REPOSITORY}#the-data`;

	const ABOUT: Readonly<Record<SnapshotFile['format'], { title: Message; line: Message }>> = {
		csv: { title: m.info_dlCsvTitle, line: m.info_dlCsvLine },
		sqlite: { title: m.info_dlSqliteTitle, line: m.info_dlSqliteLine },
		jsonl: { title: m.info_dlJsonlTitle, line: m.info_dlJsonlLine }
	};
	/** What most people can open comes first. */
	const ORDER = Object.keys(ABOUT);

	const snapshots = $derived(
		data.snapshots.map((snapshot) => ({
			...snapshot,
			files: snapshot.files.toSorted((a, b) => ORDER.indexOf(a.format) - ORDER.indexOf(b.format))
		}))
	);
	const newest = $derived(snapshots[0]);
	const older = $derived(snapshots.slice(1));
	const COMMANDS = $derived([
		{ system: 'Linux', command: 'sha256sum -c SHA256SUMS' },
		{ system: 'macOS', command: 'shasum -a 256 -c SHA256SUMS' },
		{ system: 'Windows', command: `Get-FileHash .\\${newest?.files[0]?.name} -Algorithm SHA256` }
	]);
</script>

<Seo
	title={m.seoInfoDownloadTitle()}
	description={m.seoInfoDownloadDescription()}
	bgTitle={m.info_dlTitle}
	bgDescription={m.info_dlLead}
	path="/download"
	data={{
		'@type': 'Dataset',
		name: m.seoSite(),
		description: m.seoInfoDownloadDescription(),
		url: siteOrigin() + '/download',
		license: DATA_LICENCE.href,
		creator: { '@type': 'Organization', name: AUTHORS },
		// Left out, not empty, before the first snapshot.
		distribution: newest?.files.map((f) => ({
			'@type': 'DataDownload',
			encodingFormat: f.label,
			contentUrl: siteOrigin() + f.href
		}))
	}}
/>

{#snippet names(list: readonly FileLink[])}
	<ul class="names" lang="en">
		{#each list as file (file.name)}
			<li>
				<a href={file.href} download>{file.name.split('/').at(-1)}</a>
				<span class="size">{formatBytes(file.bytes)}</span>
			</li>
		{/each}
	</ul>
{/snippet}

<Page title={m.info_dlTitle} lead={m.info_dlLead}>
	{#snippet head()}
		{#if newest}
			<p class="date">
				<time datetime={newest.date}>
					<Text of={sayFormatted(m.info_updated, { date: { date: newest.date } })} />
				</time>
			</p>
		{/if}
	{/snippet}

	<div class={['download', vertical ? 'v' : 'h']}>
		{#if newest}
			<ul class="newest">
				{#each newest.files as file (file.name)}
					<li>
						<a href={file.href} download lang="en">{file.label}</a>
						<span class="size">{formatBytes(file.bytes)}</span>
						<div class="what">
							<strong><Text of={ABOUT[file.format].title} /></strong>
							<p><Text of={ABOUT[file.format].line} /></p>
						</div>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="until">
				<p><Text of={sayFormatted(m.info_dlFirst, { date: { date: data.next } })} /></p>
				<div class="ways">
					<Button href={ZIP} variant="primary" label={m.info_dlZip} />
					<a href={DATA}><Text of={m.info_dlBrowse} /></a>
				</div>
			</div>
		{/if}

		<div class="licences">
			<Part title={m.info_dlCredit}>
				<div class="terms">
					<p><Text of={m.info_dlCreditLead} /></p>
					<div class="line">
						<p lang={locale === 'en' ? 'en' : 'mn-Cyrl'}>{CREDIT}</p>
						<Copy text={CREDIT} what={m.info_dlCopyCredit} />
					</div>
					<div class="counts">
						<p><Text of={m.info_dlCounts} /></p>
						<a href={COUNTS.href}>{m.foot_statistics({}, { locale: COUNTS.locale() })}</a>
					</div>
				</div>
			</Part>

			<Part title={m.foot_meanings}>
				<div class="terms">
					<p><Text of={say(m.info_dlMeanings, { site: MEANINGS.name })} /></p>
					<ul class="own" lang="en">
						<li>
							<a href="{REPOSITORY}/blob/main/{DEFINITIONS}">{DEFINITIONS.split('/').at(-1)}</a>
						</li>
						<li><a href={MEANINGS.href}>{MEANINGS.name}</a></li>
						<li><a href={MEANINGS.licence.href} rel="license">{MEANINGS.licence.name}</a></li>
					</ul>
					{#if data.changes}
						<p>
							<Text
								of={say(m.info_dlMeaningChanges, {
									site: MEANINGS.name,
									set: MEANINGS.licence.name,
									own: DATA_LICENCE.name
								})}
							/>
						</p>
						<ul class="own" lang="en">
							<li>
								<a href={data.changes.href} download>{data.changes.href.split('/').at(-1)}</a>
								<span class="size">{formatBytes(data.changes.bytes)}</span>
							</li>
							<li><a href={DATA_LICENCE.href} rel="license">{DATA_LICENCE.name}</a></li>
						</ul>
					{/if}
				</div>
			</Part>
		</div>

		<div class="more">
			{#if newest}
				<Fold title={m.info_dlCheck} level={2}>
					<div class="fold">
						<div class="step">
							<p><Text of={m.info_dlCheckLead} /></p>
							<div class="run" lang="en">
								<a href={newest.sums} download>SHA256SUMS</a>
								<dl>
									{#each COMMANDS as { system, command } (system)}
										<dt>{system}</dt>
										<dd><code>{command}</code></dd>
									{/each}
								</dl>
							</div>
							<p><Text of={m.info_dlCheckOk} /></p>
						</div>
						<dl class="sums" lang="en">
							{#each newest.files as file (file.name)}
								<dt>{file.name}</dt>
								<dd><code>{file.sha256}</code></dd>
							{/each}
						</dl>
					</div>
				</Fold>
			{/if}

			{#if older.length > 0}
				<Fold title={m.info_dlOlder} level={2}>
					<ul class="months">
						{#each older as month (month.month)}
							<li>
								<time datetime={month.date}>{formatDate(month.date)}</time>
								{#each month.files as file (file.name)}
									<span lang="en">
										<a href={file.href} download>{file.label}</a>
										<span class="size">{formatBytes(file.bytes)}</span>
									</span>
								{/each}
								<a href={month.sums} download lang="en">SHA256SUMS</a>
							</li>
						{/each}
					</ul>
				</Fold>
			{/if}

			{#if data.today}
				{@const { exported, head, shards, people, months: events } = data.today}
				<Fold title={m.info_dlToday} level={2}>
					<div class="fold" id="today">
						<div class="step">
							<p><Text of={m.info_dlTodayLead} /></p>
							<p>
								<time datetime={exported}>
									<Text of={sayFormatted(m.info_dlExported, { date: { date: exported } })} />
								</time>
							</p>
							<p class="held">
								<a class="run" href={head} lang="en">head.json</a>
								<Text of={m.info_dlHead} />
							</p>
						</div>
						<Part title={m.foot_words} level={3} small>{@render names(shards)}</Part>
						<Part title={m.info_dlEvents} level={3} small>
							{#snippet aside()}
								<a href={localize('/log')}><Text of={m.log_verifyTitle} /></a>
							{/snippet}
							<div class="log">
								<p><Text of={m.log_verifyFiles} /></p>
								{@render names(events)}
							</div>
						</Part>
						<Part title={m.info_peopleTitle} level={3} small>{@render names(people)}</Part>
						<Part title={m.info_dlClone} level={3} small>
							<p class="run" lang="en"><code>git clone {REPOSITORY}.git</code></p>
						</Part>
					</div>
				</Fold>
			{/if}

			<Fold title={m.info_dlFields} level={2}>
				<div class="fold">
					<dl class="fields">
						{#each FIELDS as field (field)}
							<div>
								<dt lang="en"><code>{field}</code></dt>
								<dd><Text of={field === 'id' ? m.info_dlId : FIELD_LABEL[field]} /></dd>
							</div>
						{/each}
					</dl>
					<a href={README}><Text of={m.info_dlReadme} /></a>
				</div>
			</Fold>
		</div>
	</div>
</Page>

<style>
	p,
	ul,
	dl,
	dd {
		margin: 0;
		padding: 0;
	}

	ul {
		list-style: none;
	}

	.download,
	.licences {
		display: grid;
		gap: 3rem;
		align-content: start;
	}

	.download a {
		color: var(--color-acc);
		text-decoration: none;
	}

	.download a:hover {
		color: var(--color-ink);
	}

	code,
	.names,
	.sums,
	.months,
	.run {
		font-family: var(--font-mono);
		font-size: 0.875rem;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}

	dt,
	time,
	.size,
	.what p,
	.counts {
		color: var(--color-dim);
	}

	.date {
		font-size: 0.9375rem;
	}

	.size {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	/* A file is one link, wherever it is pressed. */
	.newest li {
		position: relative;
		display: grid;
		border-top: 1px solid var(--color-hairline);
	}

	.newest a {
		font-size: 1.125rem;
		font-weight: 600;
	}

	.newest a::after {
		position: absolute;
		inset: 0;
		content: '';
	}

	.newest li:hover a {
		color: var(--color-ink);
	}

	.ways,
	.line,
	.own,
	.months li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.375rem 1.5rem;
	}

	.ways {
		align-items: center;
		font-weight: 550;
	}

	.line p {
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.fold {
		display: grid;
		gap: 1.75rem;
	}

	.run {
		display: grid;
		gap: 0.5rem;
	}

	.run dl {
		display: grid;
		gap: 0.125rem;
	}

	.run dt:not(:first-child),
	.sums dt:not(:first-child) {
		margin-top: 0.5rem;
	}

	.run code {
		user-select: all;
	}

	.names {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 0.25rem 1.5rem;
	}

	.fields div {
		display: grid;
	}

	.fields code {
		color: var(--color-ink);
	}

	/* ---------- across ---------- */

	.h .newest,
	.h .more {
		max-width: 46rem;
	}

	.h .newest li {
		grid-template-columns: 5.5rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 1.25rem;
		padding-block: 0.9375rem;
	}

	.h .newest .size {
		order: 1;
	}

	.h .until,
	.h .terms,
	.h .step,
	.h .log {
		display: grid;
		gap: 0.875rem;
		max-width: 40rem;
		line-height: 1.55;
	}

	.h .until {
		gap: 1.25rem;
	}

	.h .log {
		max-width: none;
	}

	.h .log p {
		max-width: 40rem;
	}

	.h .counts p,
	.h .held {
		display: inline;
	}

	.h .months li {
		padding-block: 0.375rem;
	}

	.h .fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
		gap: 0.375rem 2rem;
	}

	.h .fields div {
		grid-template-columns: 7rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0.75rem;
	}

	/* With room for it, what the files may be used for stands beside them. */
	@media (width >= 64rem) {
		.h {
			grid-template-columns: minmax(0, 46rem) minmax(0, 20rem);
			grid-template-rows: auto 1fr;
			gap: 2.25rem clamp(3rem, 7vw, 6rem);
		}

		.h .licences {
			grid-area: 1 / 2 / span 2;
		}
	}

	/* ---------- in columns ---------- */

	/* The parts stand side by side while the window has room. */
	.v {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 2.5rem clamp(2rem, 4vw, 3.5rem);
	}

	.v .licences {
		display: contents;
	}

	.v .newest {
		flex: 1 1 36rem;
	}

	.v :global(.mongol) {
		--leading: 1.45;
		font-size: 1.1875rem;
	}

	.v .newest,
	.v .terms,
	.v .step,
	.v .log,
	.v .fields {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
	}

	/* The lines over the files of one row are one line. */
	.v .newest {
		row-gap: 2rem;
	}

	.v .newest li {
		--down: 11rem;
		flex: 1 1 10rem;
		grid-template-columns: auto 1fr;
		align-items: baseline;
		gap: 0.875rem 0.75rem;
		padding: 0.875rem 1.25rem 0 0;
	}

	.v .what {
		display: flex;
		grid-column: 1 / -1;
		gap: 0.75rem;
	}

	.v .what strong :global(.mongol) {
		--leading: 1.25;
		--weight: var(--bold);
		font-size: 1.5rem;
	}

	.v .until,
	.v .counts,
	.v .held {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem;
	}

	.v .ways {
		align-items: flex-start;
	}

	.v .terms,
	.v .step,
	.v .log {
		--down: 15rem;
		gap: 1.5rem 2rem;
	}

	.v .log .names {
		flex: 1 1 14rem;
	}

	.v .line {
		max-width: 16rem;
	}

	.v .counts a {
		max-width: 12rem;
	}

	.v .own {
		flex-direction: column;
	}

	.v .fields {
		--down: 9rem;
		gap: 1.5rem 1.75rem;
	}

	.v .fields div {
		gap: 0.5rem;
		justify-items: start;
	}

	/* The folded titles stand side by side, and what one holds opens under them all. */
	.v .more {
		display: flex;
		flex: 1 0 100%;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0 1.75rem;
	}

	.v .more > :global([open]) {
		flex: 1 0 100%;
	}

	@supports selector(::details-content) {
		.v .more {
			display: grid;
			grid-template-columns: repeat(4, auto) minmax(0, 1fr);
		}

		.v .more > :global(details) {
			display: contents;
		}

		.v .more > :global(details > summary) {
			grid-row: 1;
		}

		.v .more > :global(details::details-content) {
			grid-column: 1 / -1;
		}

		.v .more > :global(details[open]::details-content) {
			padding-top: 1rem;
		}
	}
</style>
