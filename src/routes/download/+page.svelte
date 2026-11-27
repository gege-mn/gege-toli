<script lang="ts">
	// What can be downloaded and how to use it: which file to take, the
	// monthly snapshots with their sums, how to check them, last night's
	// export, the GitHub mirror, the licence and the credit line, and where
	// the fields are described. On the bichig canvas the words stand in
	// columns, and what is Latin (file names, sums, commands) lies across in
	// panels between them.
	import { m } from '#lib/paraglide/messages.js';
	import type { FileLink, SnapshotFile } from '#lib/server/downloads.ts';
	import { getLocale, isBichig, isVertical, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, REPOSITORY, siteOrigin } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { formatBytes, sayFormatted, sayNumber } from '#lib/ui/format.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	const ORIGIN = $derived(siteOrigin());

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const id = $props.id();

	const CREDIT = `Gege Toli contributors, ${DATA_LICENCE.name}, ${REPOSITORY}`;
	const README = `${REPOSITORY}#the-data`;
	const ZIP = `${REPOSITORY}/archive/refs/heads/main.zip`;

	const WHICH: { label: Label; href: string }[] = [
		{ label: m.info_dlWhichCsv, href: '#snapshots' },
		{ label: m.info_dlWhichSqlite, href: '#snapshots' },
		{ label: m.info_dlWhichJsonl, href: '#today' },
		{ label: m.info_dlWhichEvents, href: '#today' }
	];

	const newest = $derived(data.snapshots[0]);
	const example = $derived(
		newest?.files.find((f) => f.format === 'csv')?.name ?? 'gege-toli-YYYY-MM-DD.csv.gz'
	);
	const COMMANDS = $derived([
		{ system: 'Linux', command: 'sha256sum -c SHA256SUMS' },
		{ system: 'macOS', command: 'shasum -a 256 -c SHA256SUMS' },
		{
			system: 'Windows (PowerShell)',
			command: `Get-FileHash .\\${example} -Algorithm SHA256`
		}
	]);
</script>

<Seo
	title={m.seoInfoDownloadTitle()}
	description={m.seoInfoDownloadDescription()}
	path="/download"
	data={{
		'@type': 'Dataset',
		name: m.seoSite(),
		description: m.seoInfoDownloadDescription(),
		url: ORIGIN + '/download',
		license: DATA_LICENCE.href,
		// Cyrillic on the bichig site, as its other metadata is.
		creator: {
			'@type': 'Organization',
			name: m.word_citeAuthors({}, { locale: isBichig() ? SPOKEN : getLocale() })
		},
		// Left out, not empty, before the first snapshot.
		distribution: newest?.files.map((f) => ({
			'@type': 'DataDownload',
			encodingFormat: f.label,
			contentUrl: ORIGIN + f.href
		}))
	}}
/>

{#snippet files(list: (FileLink | SnapshotFile)[])}
	<ul class="files">
		{#each list as file (file.name)}
			<li>
				{#if 'label' in file}<span class="format">{file.label}</span>{/if}
				<a class="name" href={file.href} download>{file.name.split('/').at(-1)}</a>
				<span class="size">{formatBytes(file.bytes)}</span>
				<code class="sum" title="SHA-256"><span class="vh">SHA-256 </span>{file.sha256}</code>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet heading(label: Label, anchor: string)}
	<h2 id="{id}-{anchor}"><Text of={label} /></h2>
{/snippet}

<div class={['download', vertical ? 'v' : 'h']}>
	<header class="intro">
		<h1><Text of={m.info_dlTitle} /></h1>
		<p class="lead"><Text of={m.info_dlLead} /></p>
	</header>

	<section class="block" aria-labelledby="{id}-which">
		{@render heading(m.info_dlWhich, 'which')}
		<ul class="which">
			{#each WHICH as item, i (i)}
				<li><a href={item.href}><Text of={item.label} /></a></li>
			{/each}
		</ul>
	</section>

	<section id="snapshots" class="block" aria-labelledby="{id}-snapshots">
		{@render heading(m.info_dlSnapshots, 'snapshots')}
		<p class="text"><Text of={m.info_dlSnapshotsLead} /></p>
		{#if data.snapshots.length === 0}
			<EmptyState
				icon="download"
				title={m.info_dlNoSnapshot}
				text={sayFormatted(m.info_dlNoSnapshotHint, { date: { date: data.next } })}
			/>
		{:else}
			<ol class="snapshots">
				{#each data.snapshots as snapshot (snapshot.month)}
					<li class="snapshot">
						<p class="taken">
							<time datetime={snapshot.date}>
								<Text of={sayFormatted(m.info_dlTaken, { date: { date: snapshot.date } })} />
							</time>
						</p>
						<div class="panel" lang="en">
							{@render files(snapshot.files)}
							<a class="sums" href={snapshot.sums} download>SHA256SUMS</a>
						</div>
					</li>
				{/each}
			</ol>
		{/if}
	</section>

	<section class="block" aria-labelledby="{id}-check">
		{@render heading(m.info_dlCheck, 'check')}
		<p class="text"><Text of={m.info_dlCheckLead} /></p>
		<div class="panel commands" lang="en">
			{#each COMMANDS as c (c.system)}
				<p class="system">{c.system}</p>
				<pre><code>{c.command}</code></pre>
			{/each}
		</div>
		<p class="text"><Text of={m.info_dlCheckOk} /></p>
	</section>

	<section id="today" class="block" aria-labelledby="{id}-today">
		{@render heading(m.info_dlToday, 'today')}
		<p class="text"><Text of={m.info_dlTodayLead} /></p>
		{#if data.today}
			{@const today = data.today}
			<dl class="counts">
				{#each [{ label: m.info_dlWords, n: today.words }, { label: m.info_peopleTitle, n: today.contributors }, { label: m.info_dlEvents, n: today.events }] as count, i (i)}
					<div>
						<dt><Text of={count.label} /></dt>
						<dd><Figure of={sayNumber(count.n)} class="number" /></dd>
					</div>
				{/each}
			</dl>
			<p class="text">
				<Text of={sayFormatted(m.info_dlExported, { date: { date: today.exported } })} />
			</p>
			<div class="panel" lang="en">
				<p class="group">
					<a class="name" href={today.head}>head.json</a>
					<span class="note"><Text of={m.info_dlHead} /></span>
				</p>
				{@render files(today.people)}
				<p class="group"><Text of={m.info_dlWords} /></p>
				{@render files(today.shards)}
				<p class="group"><Text of={m.info_dlEvents} /></p>
				{@render files(today.months)}
			</div>
		{:else}
			<EmptyState icon="download" title={m.info_dlNoExport} text={m.info_dlNoExportHint} />
		{/if}
	</section>

	<section class="block" aria-labelledby="{id}-github">
		{@render heading(m.info_dlGithub, 'github')}
		<p class="text"><Text of={m.info_dlGithubLead} /></p>
		<div class="panel" lang="en">
			<pre><code>git clone {REPOSITORY}.git</code></pre>
		</div>
		<div class="actions">
			<Button href={REPOSITORY} label={m.info_dlRepo} icon="external" variant="primary" />
			<Button href={ZIP} label={m.info_dlZip} icon="download" />
		</div>
	</section>

	<section class="block" aria-labelledby="{id}-licence">
		{@render heading(m.info_dlLicence, 'licence')}
		<p class="text">
			<Text of={m.info_dlLicenceLead} />
		</p>
		<div class="panel" lang="en">
			<blockquote class="credit"><p>{CREDIT}</p></blockquote>
			<a class="licence" href={DATA_LICENCE.href} rel="license">{DATA_LICENCE.name}</a>
		</div>
	</section>

	<section class="block" aria-labelledby="{id}-fields">
		{@render heading(m.info_dlFields, 'fields')}
		<p class="text"><Text of={m.info_dlFieldsLead} /></p>
		<div class="actions">
			<Button href={README} label={m.info_dlReadme} icon="book" />
		</div>
	</section>
</div>

<style>
	h1,
	h2,
	p,
	ul,
	ol,
	dl,
	dd,
	pre,
	blockquote {
		margin: 0;
	}

	ul,
	ol {
		padding: 0;
		list-style: none;
	}

	a {
		color: var(--color-acc);
	}

	/* What lies across in both modes: file lists, commands, the credit line. */
	.panel {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
		padding: 1rem 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		font-size: 0.9375rem;
	}

	.files {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	.files li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: baseline;
		column-gap: 0.75rem;
	}

	.format {
		min-width: 4rem;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.files .name {
		grid-column: 2;
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.size {
		grid-column: 3;
		color: var(--color-dim);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.sum {
		grid-column: 2 / -1;
		color: var(--color-dim);
		font-family: var(--font-mono);
		font-size: 0.75rem;
		word-break: break-all;
	}

	.sums,
	.licence {
		align-self: flex-start;
		font-family: var(--font-mono);
		font-size: 0.875rem;
	}

	.group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		align-items: baseline;
		padding-top: 0.25rem;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.group .name {
		font-family: var(--font-mono);
		font-size: 0.9375rem;
	}

	.note {
		font-weight: 400;
	}

	.system {
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	pre {
		padding: 0.625rem 0.875rem;
		border-radius: var(--radius-sm);
		background: var(--color-wash);
		font-family: var(--font-mono);
		font-size: 0.875rem;
		overflow-x: auto;
	}

	.credit {
		padding: 0.75rem 1rem;
		border-left: 2px solid var(--color-acc);
		background: var(--color-wash);
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.counts {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem;
	}

	.counts div {
		display: flex;
		flex-direction: column-reverse;
		gap: 0.125rem;
	}

	.counts dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.counts dd :global(.number) {
		font-size: var(--text-2xl);
		font-variant-numeric: tabular-nums;
	}

	/* Across: one column of sections down the page. */
	.h {
		display: flex;
		flex-direction: column;
		gap: clamp(2.5rem, 5vw, 3.5rem);
		max-width: 46rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.h .intro {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.h h1 {
		font-size: clamp(2rem, 4.5vw, 2.75rem);
		font-weight: 400;
		letter-spacing: -0.025em;
		line-height: 1.15;
	}

	.h .lead {
		color: var(--color-dim);
		font-size: var(--text-lg);
		line-height: 1.5;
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
		line-height: var(--text-xl--line-height);
	}

	.h .text {
		line-height: 1.6;
	}

	.h .which {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.h .which a {
		color: var(--color-ink);
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
	}

	.h .which a:hover {
		color: var(--color-acc);
	}

	.h .snapshots {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.h .snapshot {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.h .taken {
		font-weight: 600;
	}

	/* On the canvas: each section a run of columns, left to right, and the
	   Latin panels standing between them, as tall as they need. */
	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(2rem, 4vw, 3.5rem);
		height: 100%;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v .intro,
	.v .block,
	.v .which,
	.v .snapshots,
	.v .snapshot,
	.v .counts,
	.v .actions {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 1rem;
		height: 100%;
	}

	.v .block + .block {
		padding-left: clamp(1.25rem, 2.5vw, 2rem);
		border-left: 1px solid var(--color-hairline);
	}

	.v :global(.mongol) {
		--leading: 1.55;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(2rem, min(4.5vw, 6.5vh), 3.25rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
	}

	.v .lead,
	.v .text {
		color: var(--color-dim);
		font-size: 1.125rem;
	}

	.v h2 {
		color: var(--color-acc);
		font-size: 1.5rem;
		font-weight: 400;
	}

	.v .which {
		font-size: 1.125rem;
	}

	.v .which a {
		color: var(--color-ink);
		text-decoration: none;
	}

	/* A panel is a vertical box whose lines run down and advance to the
	   right, so its rows, set across, fill a column and then start the next:
	   a long list of files never runs off the foot of the canvas. In this box
	   `column-gap` is between rows, `row-gap` between columns. */
	.v .panel {
		--measure: min(22rem, calc(100vw - var(--rail) - 5 * var(--space)));
		flex: none;
		flex-flow: row wrap;
		align-content: flex-start;
		align-items: flex-start;
		column-gap: 0.625rem;
		row-gap: 1.5rem;
		max-height: 100%;
		writing-mode: vertical-lr;
	}

	.v .panel > :global(*),
	.v .files li {
		inline-size: var(--measure);
		writing-mode: horizontal-tb;
	}

	.v .files {
		display: contents;
	}

	.v .panel > :is(.sums, .licence) {
		inline-size: auto;
	}

	.v .counts div {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
		height: 100%;
	}

	.v .counts :global(.number) {
		color: var(--color-acc);
		font-size: 1.75rem;
	}
</style>
