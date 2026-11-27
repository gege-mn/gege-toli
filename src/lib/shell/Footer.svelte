<script lang="ts">
	// What closes every page: what the site is, the licences of the data and
	// the code, where the code lives, and the pages about the rules. Across it
	// is the foot of the page; in the bichig site it stands at the far right
	// end of the canvas, in columns.
	import { m } from '#lib/paraglide/messages.js';
	import Text from '#lib/ui/Text.svelte';
	import type { Message } from '#lib/ui/words.ts';
	import { isVertical, localize } from './locale.ts';
	import { CODE_LICENCE, DATA_LICENCE, REPOSITORY } from './site.ts';

	const vertical = isVertical();

	const PAGES: { path: string; label: Message }[] = [
		{ path: '/about', label: m.navAbout },
		{ path: '/policy', label: m.policyTitle },
		{ path: '/terms', label: m.termsTitle },
		{ path: '/privacy', label: m.privacyTitle }
	];
</script>

<footer class={['foot', vertical && 'upright']}>
	<p class="what">
		<Text of={m.siteName} class="site" />
		<Text of={m.siteDescription} />
	</p>
	<ul class="licences">
		<li>
			<Text of={m.footerData} />
			<a class="latin" href={DATA_LICENCE.href} rel="license" lang="en">{DATA_LICENCE.name}</a>
		</li>
		<li>
			<Text of={m.footerCode} />
			<a class="latin" href={CODE_LICENCE.href} rel="license" lang="en">{CODE_LICENCE.name}</a>
		</li>
		<li>
			<a href={REPOSITORY}><Text of={m.footerSource} /></a>
		</li>
	</ul>
	<ul class="pages">
		{#each PAGES as item (item.path)}
			<li><a href={localize(item.path)}><Text of={item.label} /></a></li>
		{/each}
	</ul>
</footer>

<style>
	.foot {
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr);
		gap: 1.5rem 2rem;
		width: 100%;
		max-width: var(--page);
		margin: 0 auto;
		padding: 2.5rem var(--space) max(2.5rem, env(safe-area-inset-bottom, 0px));
		border-top: 1px solid var(--color-hairline);
		color: var(--color-dim);
		font-size: 0.875rem;
		line-height: 1.5;
	}

	p,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.what {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.what :global(.site) {
		color: var(--color-ink);
		font-size: 1rem;
		font-weight: 650;
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.licences li {
		display: flex;
		gap: 0.375rem;
	}

	a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--color-hairline);
		text-underline-offset: 0.2em;
		transition:
			color 0.15s,
			text-decoration-color 0.15s;
	}

	a:hover {
		color: var(--color-acc);
		text-decoration-color: currentColor;
	}

	.pages a,
	.licences li:last-child a {
		text-decoration: none;
	}

	@media (width < 40rem) {
		.foot {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		.what {
			grid-column: 1 / -1;
		}
	}

	/* At the far right end of the canvas: columns, read left to right, behind
	   a hairline. Links are never underlined in a column, where a rule would
	   read as a stray stroke. */
	.upright {
		display: flex;
		align-items: flex-start;
		gap: 1.75rem;
		width: auto;
		max-width: none;
		height: 100%;
		margin: 0;
		padding: 0.5rem 0 0 var(--space);
		border-top: 0;
		border-left: 1px solid var(--color-hairline);
		font-size: 1rem;
	}

	.upright :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.upright .what,
	.upright ul {
		flex-direction: row;
		gap: 0.75rem;
		height: 100%;
	}

	.upright .what :global(.site) {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.upright .licences li {
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.upright a {
		text-decoration: none;
	}

	/* Latin lies on its side in a column; a licence name is short enough. */
	.upright .latin {
		writing-mode: vertical-lr;
		font-size: 0.875rem;
		font-weight: 600;
		white-space: nowrap;
	}
</style>
