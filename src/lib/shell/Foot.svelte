<script lang="ts">
	// What closes every page: the parts of the dictionary, the pages of the site, whose the words,
	// the meanings and the counts are, and the face the script is set in. On the bichig site the
	// links stand as columns; the names of licences, of those credited and of faces stay in the
	// letters they are written in.
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import Faces from './Faces.svelte';
	import { isVertical, localize } from './locale.ts';
	import { PARTS, SITE_PAGES } from './nav.ts';
	import { CODE_LICENCE, COUNTS, DATA_LICENCE, MEANINGS, REPOSITORY } from './site.ts';

	type Props = { user: SessionUser | null };

	let { user }: Props = $props();

	const vertical = isVertical();
</script>

{#snippet list(label: Message, links: readonly { path: string; label: Message }[])}
	<nav aria-label={spoken(label)}>
		<ul>
			{#each links as link (link.path)}
				<li><a href={localize(link.path)}><Text of={link.label} /></a></li>
			{/each}
			{@render extra(label)}
		</ul>
	</nav>
{/snippet}

{#snippet extra(label: Message)}
	{#if label === m.foot_site}
		<li><a href={REPOSITORY}><Text of={m.footerSource} /></a></li>
		{#if !user}<li><a href={localize('/signin')}><Text of={m.signIn} /></a></li>{/if}
	{/if}
{/snippet}

<footer class={['foot', vertical ? 'v' : 'h']}>
	{@render list(m.foot_parts, PARTS)}
	{@render list(m.foot_site, SITE_PAGES)}
	<div class="last">
		<ul class="credits">
			<li>
				<span class="what"><Text of={m.foot_words} /></span>
				<a href={DATA_LICENCE.href} rel="license" lang="en">{DATA_LICENCE.name}</a>
			</li>
			<li>
				<span class="what"><Text of={m.foot_meanings} /></span>
				<span class="both">
					<span>
						<a href={MEANINGS.href} lang="en">{MEANINGS.name}</a>,
						<a href={MEANINGS.licence.href} rel="license" lang="en">{MEANINGS.licence.name}</a>
					</span>
					<span>
						<a href={localize('/contributors')}>
							<Text of={m.info_peopleTitle} />
						</a>{#if !vertical},{/if}
						<a href={DATA_LICENCE.href} rel="license" lang="en">{DATA_LICENCE.name}</a>
					</span>
				</span>
			</li>
			<li>
				<span class="what"><Text of={m.foot_counts} /></span>
				<span>
					<a href={COUNTS.href}>{m.foot_statistics({}, { locale: COUNTS.locale() })}</a>,
					<a href={COUNTS.licence.href} rel="license" lang="en">{COUNTS.licence.name}</a>
				</span>
			</li>
			<li>
				<span class="what"><Text of={m.footerCode} /></span>
				<a href={CODE_LICENCE.href} lang="en">{CODE_LICENCE.name}</a>
			</li>
		</ul>
		<Faces />
	</div>
</footer>

<style>
	.foot {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1.6fr);
		gap: 2.5rem clamp(2rem, 5vw, 5rem);
		padding: 2.5rem var(--gutter) max(3rem, env(safe-area-inset-bottom, 0px));
		border-top: 1px solid var(--color-hairline);
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.h nav a {
		display: inline-block;
		padding-block: 0.3125rem;
		color: var(--color-ink);
	}

	.h nav a:hover {
		color: var(--color-acc);
	}

	.h nav:nth-child(2) ul {
		columns: 2;
	}

	.last {
		display: grid;
		align-content: start;
		gap: 2rem;
	}

	.credits {
		display: grid;
		align-content: start;
		gap: 0.625rem;
		font-size: 0.875rem;
	}

	.h .last {
		--label: 7.75rem;
	}

	.h .credits li {
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
	}

	/* Links as columns, and the rest at their right while the window has room, all in one band. */
	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 1.75rem clamp(1.5rem, 2.5vw, 2.5rem);
		padding-block: 1.75rem 2rem;
	}

	.v nav ul {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem 0.375rem;
	}

	.v nav a {
		display: block;
		min-width: 1.75rem;
		color: var(--color-ink);
		font-size: 1rem;
	}

	.v nav a:hover {
		color: var(--color-acc);
	}

	.v :global(.mongol) {
		--leading: 1.4;
		white-space: nowrap;
	}

	.both {
		display: grid;
	}

	.v .both {
		gap: 0.5rem;
	}

	.v .both > span {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.5rem;
	}

	.credits a[rel='license'] {
		white-space: nowrap;
	}

	.v .last {
		display: flex;
		flex: 1 1 36rem;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 1.75rem clamp(1.5rem, 2.5vw, 2.5rem);
	}

	.v .credits {
		display: grid;
		flex: 1 1 18rem;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1rem 1.5rem;
	}

	.v .credits li {
		display: flex;
		gap: 0.5rem;
		max-width: 15rem;
	}

	@media (width < 64rem) {
		.foot {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
		}

		.last {
			grid-column: 1 / -1;
		}
	}

	@media (width < 30rem) {
		.h nav:nth-child(2) ul {
			columns: 1;
		}

		.v .credits {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
