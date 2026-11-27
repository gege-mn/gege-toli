<script lang="ts">
	// The head of every page of the horizontal site: the mark and the site's
	// name, which lead home; the places of the site; the language and the
	// account. On a phone the places move to a row of their own under it,
	// which scrolls sideways if it must.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Mark from '#lib/ui/Mark.svelte';
	import AccountMenu from './AccountMenu.svelte';
	import LanguageMenu from './LanguageMenu.svelte';
	import { localize } from './locale.ts';
	import { PLACES, placeOf } from './nav.ts';

	type Props = { user: SessionUser | null };

	let { user }: Props = $props();

	const current = $derived(placeOf(page.route.id));
	const home = $derived(page.route.id === '/');
</script>

<header class="top">
	<a class="brand" href={localize('/')} aria-current={home ? 'page' : undefined}>
		<Mark size={30} />
		<span class="name">{m.siteName()}</span>
	</a>

	<nav aria-label={m.navLabel()}>
		<ul>
			{#each PLACES as place (place.id)}
				<li>
					<a href={localize(place.path)} aria-current={current === place ? 'page' : undefined}>
						<Icon name={place.icon} size={18} />
						<span>{place.label()}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>

	<div class="end">
		<LanguageMenu />
		<AccountMenu {user} />
	</div>
</header>

<style>
	.top {
		position: sticky;
		top: 0;
		z-index: 30;
		display: grid;
		grid-template-columns: auto 1fr auto;
		grid-template-areas: 'brand nav end';
		align-items: center;
		gap: 0.5rem 1.5rem;
		min-height: var(--bar);
		padding: env(safe-area-inset-top, 0px) max(var(--space), env(safe-area-inset-right, 0px)) 0
			max(var(--space), env(safe-area-inset-left, 0px));
		border-bottom: 1px solid var(--color-hairline);
		background: color-mix(in srgb, var(--color-paper) 86%, transparent);
		-webkit-backdrop-filter: blur(12px) saturate(1.2);
		backdrop-filter: blur(12px) saturate(1.2);
	}

	@media (prefers-reduced-transparency: reduce) {
		.top {
			background: var(--color-paper);
		}
	}

	.brand {
		grid-area: brand;
		display: flex;
		align-items: center;
		gap: 0.625rem;
		color: var(--color-ink);
		font-size: 1.125rem;
		font-weight: 650;
		letter-spacing: -0.015em;
		text-decoration: none;
		white-space: nowrap;
		transition: color 0.18s;
	}

	.brand:hover {
		color: var(--color-acc);
	}

	.brand:focus-visible {
		border-radius: 0.75rem;
	}

	nav {
		grid-area: nav;
		min-width: 0;
	}

	ul {
		display: flex;
		gap: 0.125rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	nav a {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.4375rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		border-radius: 999px;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	nav a:hover {
		background: var(--color-wash);
		color: var(--color-ink);
	}

	nav a[aria-current] {
		color: var(--color-ink);
	}

	/* The place you are in: a short accent line under its name. */
	nav a[aria-current]::after {
		content: '';
		position: absolute;
		right: 0.75rem;
		bottom: 0.125rem;
		left: 0.75rem;
		height: 2px;
		border-radius: 2px;
		background: var(--color-acc);
	}

	nav a :global(svg) {
		color: var(--color-dim);
	}

	nav a[aria-current] :global(svg) {
		color: var(--color-acc);
	}

	nav a:focus-visible {
		border-radius: 999px;
	}

	.end {
		grid-area: end;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	/* Not enough room on one line: the places take a row of their own. */
	@media (width < 60rem) {
		.top {
			grid-template-columns: auto 1fr;
			grid-template-areas: 'brand end' 'nav nav';
			padding-bottom: 0.25rem;
		}

		.end {
			justify-content: flex-end;
		}

		nav {
			margin-inline: calc(-1 * var(--space));
			padding-inline: calc(var(--space) - 0.75rem);
			overflow-x: auto;
			scrollbar-width: none;
		}

		nav::-webkit-scrollbar {
			display: none;
		}
	}

	@media (width < 26rem) {
		.name {
			font-size: 1rem;
		}

		nav a :global(svg) {
			display: none;
		}
	}
</style>
