<script lang="ts">
	// The site written across: an ordinary page that scrolls down, under the
	// bar at its head, with quiet closing lines at its foot and the places in
	// the tool bar that floats over it.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { dayOf } from '#lib/day.ts';
	import type { SessionUser } from '#lib/session.ts';
	import { LEGAL } from './legal.ts';
	import { localize } from './locale.ts';
	import { CODE_LICENCE, DATA_LICENCE, REPOSITORY } from './site.ts';
	import ToolTray from './ToolTray.svelte';
	import TopBar from './TopBar.svelte';

	type Props = { user: SessionUser | null; children: Snippet };

	let { user, children }: Props = $props();

	const year = dayOf(new Date()).slice(0, 4);
</script>

<a class="skip pill pill-solid" href="#main">{m.skipToContent()}</a>

<div class="shell">
	<TopBar {user} />

	<main id="main" tabindex="-1">
		{@render children()}
	</main>

	<!-- What closes every page, in four quiet lines as titem's: what the site
     is, what anyone may do with it, the pages about its rules, and whose it
     is under which licence. -->
	<footer class="foot">
		<p>{m.siteDescription()}</p>
		<p>{m.footerFree()}</p>
		<p class="legal">
			{#each LEGAL as item (item.path)}
				<a href={localize(item.path)}>{item.label()}</a>
			{/each}
			<a href={REPOSITORY}>{m.footerSource()}</a>
		</p>
		<p>
			© {year}
			{m.word_citeAuthors()} ·
			<a href={DATA_LICENCE.href} rel="license" lang="en">{DATA_LICENCE.name}</a>
			<span aria-hidden="true">·</span>
			<a href={CODE_LICENCE.href}>{m.footerCode()} {CODE_LICENCE.name}</a>
		</p>
	</footer>
</div>

<ToolTray />

<style>
	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		translate: 0 -300%;
		transition: translate 0.18s;
	}

	.skip:focus-visible {
		translate: 0;
	}

	/* A short page is as tall as the window, its closing lines in it and clear
	   of the tool bar. */
	.shell {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
	}

	/* A page as wide as the bar's ends at most, starting a little under it. */
	main {
		flex: 1 0 auto;
		width: 100%;
		max-width: var(--page);
		margin: 0 auto;
		padding: clamp(1rem, 4vw, 3.5rem) var(--space) 0;
		outline: none;
	}

	.foot {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		width: 100%;
		max-width: var(--page);
		margin: 0 auto;
		padding: 3rem var(--space) calc(var(--tray) + 1rem);
		color: var(--color-dim);
		font-size: 0.8125rem;
	}

	.foot p {
		margin: 0;
	}

	.foot a {
		color: inherit;
		text-decoration: none;
	}

	.foot a:hover {
		color: var(--color-ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.legal {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
	}
</style>
