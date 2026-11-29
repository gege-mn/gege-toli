<script lang="ts">
	// What a visitor can take away, in the order they need it: the whole
	// dictionary in one download (the newest monthly snapshot, or until the
	// first one the repository on GitHub as a ZIP), which format suits what,
	// and the credit line to keep with it. What developers look for (sums,
	// the daily export, commands) follows in a smaller section; the bichig
	// site leaves the commands to the README and keeps to the files.
	import { m } from '#lib/paraglide/messages.js';
	import type { FileLink, SnapshotFile } from '#lib/server/downloads.ts';
	import { getLocale, isBichig, isVertical, localize, SPOKEN } from '#lib/shell/locale.ts';
	import { DATA_LICENCE, REPOSITORY, siteOrigin } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import CopyButton from '#lib/ui/CopyButton.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import { formatBytes, sayFormatted } from '#lib/ui/format.ts';
	import { scriptHtml } from '#lib/ui/html.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const ORIGIN = $derived(siteOrigin());
	const vertical = isVertical();
	const id = $props.id();

	// In the page's language: the bichig site's line is in the script, standing in its column.
	const CREDIT = `${m.word_citeAuthors()}, ${DATA_LICENCE.name}, ${REPOSITORY}`;
	const CREDIT_LANG = { 'mn-Mong': 'mn-Mong', 'mn-MN': 'mn-Cyrl', en: 'en' }[getLocale()];
	const CREDIT_SAID = `${m.word_citeAuthors({}, { locale: SPOKEN })}, ${DATA_LICENCE.name}, ${REPOSITORY}`;
	const README = `${REPOSITORY}#the-data`;
	const ZIP = `${REPOSITORY}/archive/refs/heads/main.zip`;
	const DATA = `${REPOSITORY}/tree/main/data`;

	const newest = $derived(data.snapshots[0]);
	const older = $derived(data.snapshots.slice(1));
	const sizeOf = (format: SnapshotFile['format']) =>
		newest?.files.find((f) => f.format === format)?.bytes;

	const FORMATS: {
		format: SnapshotFile['format'];
		name: string;
		icon: IconName;
		title: Label;
		line: Label;
	}[] = [
		{ format: 'csv', name: 'CSV', icon: 'book', title: m.info_dlCsvTitle, line: m.info_dlCsvLine },
		{
			format: 'sqlite',
			name: 'SQLite',
			icon: 'search',
			title: m.info_dlSqliteTitle,
			line: m.info_dlSqliteLine
		},
		{
			format: 'jsonl',
			name: 'JSONL',
			icon: 'menu',
			title: m.info_dlJsonlTitle,
			line: m.info_dlJsonlLine
		}
	];

	const example = $derived(
		newest?.files.find((f) => f.format === 'csv')?.name ?? 'gege-toli-YYYY-MM-DD.csv.gz'
	);
	const COMMANDS = $derived([
		{ system: 'Linux', command: 'sha256sum -c SHA256SUMS' },
		{ system: 'macOS', command: 'shasum -a 256 -c SHA256SUMS' },
		{ system: 'Windows (PowerShell)', command: `Get-FileHash .\\${example} -Algorithm SHA256` }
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
	<ul class="files" lang="en">
		{#each list as file (file.name)}
			<li>
				<a class="name" href={file.href} download>{file.name.split('/').at(-1)}</a>
				<span class="size">{formatBytes(file.bytes)}</span>
				<code class="sum"><span class="vh">SHA-256 </span>{file.sha256}</code>
			</li>
		{/each}
	</ul>
{/snippet}

<div class={['download', vertical ? 'v' : 'h']}>
	<ToolHead heading={m.info_dlTitle} about={m.info_dlLead} />

	<section class="all" aria-labelledby="{id}-all">
		<span class="tile"><Icon name="download" size={28} /></span>
		<div class="words">
			<h2 id="{id}-all"><Text of={m.info_dlAllTitle} /></h2>
			<p class="line">
				<Text of={sayFormatted(m.info_dlAllCount, { count: { number: data.words } })} />
			</p>
		</div>
		{#if newest}
			<div class="get">
				{#each newest.files as file (file.name)}
					<Button
						href={file.href}
						download
						icon="download"
						variant={file.format === 'csv' ? 'primary' : 'secondary'}
						label={`${file.label} · ${formatBytes(file.bytes)}`}
					/>
				{/each}
			</div>
			<p class="note">
				<Text of={sayFormatted(m.info_dlTaken, { date: { date: newest.date } })} />
			</p>
		{:else}
			<div class="get">
				<Button href={ZIP} icon="download" variant="primary" label={m.info_dlZip} />
				<Button href={DATA} icon="external" label={m.info_dlBrowse} />
			</div>
			<p class="note"><Text of={m.info_dlZipHint} /></p>
			<p class="note">
				<Text of={sayFormatted(m.info_dlFirst, { date: { date: data.next } })} />
			</p>
		{/if}
	</section>

	<section class="formats" aria-labelledby="{id}-formats">
		<h2 id="{id}-formats" class="label"><Text of={m.info_dlFormats} /></h2>
		<ul>
			{#each FORMATS as f (f.format)}
				{@const bytes = sizeOf(f.format)}
				<li class="format">
					<span class="tag" lang="en">
						{f.name}{#if bytes !== undefined}<span class="bytes"> · {formatBytes(bytes)}</span>{/if}
					</span>
					<strong><Text of={f.title} /></strong>
					<span class="line"><Text of={f.line} /></span>
				</li>
			{/each}
		</ul>
	</section>

	<section class="credit" aria-labelledby="{id}-credit">
		<h2 id="{id}-credit" class="label"><Text of={m.info_dlCredit} /></h2>
		<p class="line"><Text of={m.info_dlCreditLead} /></p>
		<blockquote lang={CREDIT_LANG} class={{ mongol: vertical }}>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
			<p aria-hidden={vertical || undefined}>{@html scriptHtml(CREDIT)}</p>
			{#if vertical}<p class="vh" lang="mn-Cyrl">{CREDIT_SAID}</p>{/if}
		</blockquote>
		<div class="copy">
			<CopyButton text={CREDIT} label={m.info_dlCopyCredit} size="md" />
		</div>
	</section>

	<section class="dev" aria-labelledby="{id}-dev">
		<h2 id="{id}-dev" class="label"><Text of={m.info_dlDev} /></h2>
		<p class="line"><Text of={m.info_dlDevLead} /></p>
		<div class="links">
			<Button href={README} icon="book" variant="quiet" size="sm" label={m.info_dlReadme} />
			<Button
				href={localize('/log')}
				icon="changes"
				variant="quiet"
				size="sm"
				label={m.info_dlEvents}
			/>
		</div>
		{#if !vertical}
			{#if newest}
				<div class="part">
					<h3>
						<Text of={sayFormatted(m.info_dlSnapshotFiles, { date: { date: newest.date } })} />
					</h3>
					{@render files(newest.files)}
					<a class="plain" href={newest.sums} download lang="en">SHA256SUMS</a>
				</div>
			{/if}
			{#each older as snapshot (snapshot.month)}
				<div class="part">
					<h3>
						<Text of={sayFormatted(m.info_dlSnapshotFiles, { date: { date: snapshot.date } })} />
					</h3>
					{@render files(snapshot.files)}
					<a class="plain" href={snapshot.sums} download lang="en">SHA256SUMS</a>
				</div>
			{/each}
			<div class="part">
				<h3>{m.info_dlCheck()}</h3>
				<p>{m.info_dlCheckLead()}</p>
				<dl class="commands" lang="en">
					{#each COMMANDS as c (c.system)}
						<dt>{c.system}</dt>
						<dd><code>{c.command}</code></dd>
					{/each}
				</dl>
				<p>{m.info_dlCheckOk()}</p>
			</div>
			<div class="part">
				<h3>{m.info_dlToday()}</h3>
				<p>{m.info_dlTodayLead()}</p>
				{#if data.today}
					{@const today = data.today}
					<p><Text of={sayFormatted(m.info_dlExported, { date: { date: today.exported } })} /></p>
					<p lang="en"><a class="plain" href={today.head}>head.json</a> · {m.info_dlHead()}</p>
					{@render files([...today.people, ...today.shards, ...today.months])}
				{:else}
					<p>{m.info_dlNoExport()}. {m.info_dlNoExportHint()}</p>
				{/if}
			</div>
			<div class="part">
				<h3>{m.info_dlClone()}</h3>
				<dl class="commands" lang="en">
					<dd><code>git clone {REPOSITORY}.git</code></dd>
				</dl>
			</div>
		{:else if newest}
			<div class="links">
				<Button
					href={newest.sums}
					download
					icon="download"
					variant="quiet"
					size="sm"
					label="SHA256SUMS"
				/>
			</div>
		{/if}
	</section>
</div>

<style>
	h2,
	h3,
	p,
	ul,
	dl,
	dd,
	blockquote {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.75rem;
		height: 3.75rem;
		border-radius: 1.125rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.all {
		display: flex;
		border-radius: 1.75rem;
		background: color-mix(in srgb, var(--color-ink) 4%, var(--color-paper));
	}

	.all h2 {
		font-weight: 600;
	}

	.line,
	.note {
		color: var(--color-dim);
	}

	.get,
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.label {
		color: var(--color-ink);
		font-weight: 600;
	}

	.format {
		display: flex;
		border-radius: 1.25rem;
		box-shadow: inset 0 0 0 1px var(--color-hairline);
	}

	.tag {
		align-self: flex-start;
		padding: 0.125rem 0.5rem;
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--color-acc) 10%, var(--color-paper));
		color: var(--color-acc);
		font-size: 0.8125rem;
		font-weight: 600;
		white-space: nowrap;
	}

	.bytes {
		font-weight: 400;
	}

	.format strong {
		font-weight: 600;
	}

	blockquote {
		padding: 0.875rem 1rem;
		border-radius: 1rem;
		background: color-mix(in srgb, var(--color-ink) 4%, var(--color-paper));
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.dev {
		color: var(--color-dim);
	}

	.plain {
		color: var(--color-acc);
	}

	/* ---------- across ---------- */

	.h {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: clamp(2rem, 4vw, 3rem);
	}

	.h .all {
		flex-wrap: wrap;
		align-items: center;
		gap: 1.25rem 1.5rem;
		padding: clamp(1.25rem, 3vw, 2rem);
	}

	.h .all .words {
		display: flex;
		flex: 1 1 18rem;
		flex-direction: column;
		gap: 0.375rem;
	}

	.h .all h2 {
		font-size: 1.375rem;
		letter-spacing: -0.01em;
	}

	.h .all .line {
		font-size: 1rem;
		line-height: 1.45;
	}

	.h .all .get {
		flex: 0 1 auto;
	}

	.h .all .note {
		flex-basis: 100%;
		font-size: 0.875rem;
	}

	.h .all .note + .note {
		margin-top: -1rem;
	}

	.h .label {
		margin-bottom: 0.875rem;
		font-size: 1.125rem;
	}

	.h .formats ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.75rem;
	}

	.h .format {
		flex-direction: column;
		gap: 0.375rem;
		padding: 1.25rem;
	}

	.h .format .tag {
		margin-bottom: 0.5rem;
	}

	.h .format strong {
		font-size: 1.0625rem;
	}

	.h .format .line {
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.h .credit {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
		max-width: 46rem;
	}

	.h .credit .label {
		margin-bottom: 0;
	}

	.h .credit .line {
		line-height: 1.5;
	}

	.h .copy {
		margin-left: -0.5rem;
	}

	@media (width < 40rem) {
		.h .all .get {
			flex: 1 1 100%;
			flex-direction: column;
		}
	}

	.h .dev {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-top: clamp(1.5rem, 3vw, 2.25rem);
		border-top: 1px solid var(--color-hairline);
		font-size: 0.875rem;
		line-height: 1.5;
	}

	.h .dev .label {
		margin-bottom: 0;
		font-size: 1rem;
	}

	.h .dev .links {
		margin-left: -0.5rem;
	}

	.h .part {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 46rem;
		padding-top: 0.75rem;
	}

	.h h3 {
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.files {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.files li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 0.75rem;
	}

	.files .name {
		color: var(--color-acc);
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.size {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.sum {
		grid-column: 1 / -1;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		word-break: break-all;
	}

	/* A command scrolls in its own box rather than widen the page. */
	.commands {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.25rem;
	}

	.commands dd {
		min-width: 0;
		margin: 0;
	}

	.commands dt {
		margin-top: 0.25rem;
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.commands code {
		display: block;
		padding: 0.5rem 0.75rem;
		border-radius: 0.625rem;
		background: var(--color-wash);
		color: var(--color-ink);
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		overflow-x: auto;
		white-space: pre;
	}

	/* ---------- in columns ----------
	   From the left: the heading, the download itself, the formats as cards,
	   the credit line, and the developers' note. Every part is as tall as it
	   needs and no taller, pinned to the top of the canvas. */

	.v {
		display: flex;
		align-items: flex-start;
		gap: clamp(1.5rem, 3vw, 2.5rem);
		height: 100%;
	}

	.v section,
	.v .words,
	.v .formats ul,
	.v .format,
	.v .get,
	.v .links {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: var(--room);
	}

	/* Inside a card, the card's padding comes off the room. */
	.v :is(.all, .format) :global(.mongol) {
		max-height: calc(var(--room) - 2.5rem);
	}

	.v .all {
		gap: 1rem;
		padding: 1.25rem;
	}

	.v .all .words {
		gap: 0.75rem;
	}

	.v .all h2 {
		font-size: 1.5rem;
		font-weight: 400;
	}

	.v .all h2 :global(.mongol) {
		--leading: 1.25;
	}

	.v .all .line {
		font-size: 1.0625rem;
	}

	.v .note {
		font-size: 0.9375rem;
	}

	.v .get,
	.v .links {
		gap: 0.375rem;
	}

	.v section {
		gap: 0.875rem;
	}

	.v .label {
		font-size: 1.375rem;
		font-weight: 400;
	}

	.v .label :global(.mongol) {
		--leading: 1.25;
	}

	.v .formats ul {
		gap: 0.625rem;
	}

	.v .format {
		gap: 0.625rem;
		padding: 1rem 0.875rem;
	}

	.v .tag {
		padding: 0.5rem 0.125rem;
		writing-mode: vertical-lr;
	}

	.v .format strong {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v .format .line {
		font-size: 1rem;
	}

	.v .credit .line {
		font-size: 1.0625rem;
	}

	/* The credit stands in its column; its licence and address lie on their side, as any
	   Latin run does. */
	.v blockquote {
		max-height: 100%;
		padding: 1rem 0.625rem;
		writing-mode: vertical-lr;
		overflow-wrap: normal;
	}

	.v .dev {
		padding-left: clamp(1.25rem, 2.5vw, 2rem);
		border-left: 1px solid var(--color-hairline);
	}

	.v .dev .label {
		font-size: 1.125rem;
	}

	.v .dev .line {
		font-size: 0.9375rem;
	}
</style>
