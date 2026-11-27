<script lang="ts">
	// The head of every page of the bichig site, as a column down the left
	// edge, where a Mongolian text begins: the mark and the site's name, which
	// lead home; the places of the site, as icons, each named in bichig beside
	// it while pointed at or focused; then the language and the account.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Mark from '#lib/ui/Mark.svelte';
	import { shown, spoken } from '#lib/ui/words.ts';
	import AccountMenu from './AccountMenu.svelte';
	import LanguageMenu from './LanguageMenu.svelte';
	import { localize } from './locale.ts';
	import { PLACES, placeOf } from './nav.ts';

	type Props = {
		user: SessionUser | null;
		/** The page has moved under the rail: it turns to frosted glass. */
		glass?: boolean;
	};

	let { user, glass = false }: Props = $props();

	const current = $derived(placeOf(page.route.id));
	const home = $derived(page.route.id === '/');
</script>

<header class={['rail', glass && 'glass']}>
	<a
		class="brand"
		href={localize('/')}
		aria-label={spoken(m.goHome)}
		aria-current={home ? 'page' : undefined}
	>
		<Mark size={30} />
		<span class="mongol name" aria-hidden="true">{shown(m.siteName)}</span>
	</a>

	<nav aria-label={spoken(m.navLabel)}>
		<ul>
			{#each PLACES as place (place.id)}
				<li>
					<a
						class="place"
						href={localize(place.path)}
						aria-label={spoken(place.label)}
						aria-current={current === place ? 'page' : undefined}
					>
						<Icon name={place.icon} size={22} />
						<span class="tip mongol" aria-hidden="true">{shown(place.label)}</span>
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
	.rail {
		position: absolute;
		inset-block: 0;
		left: 0;
		z-index: 20;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.25rem;
		width: var(--rail);
		padding: max(1rem, env(safe-area-inset-top, 0px)) 0 max(1rem, env(safe-area-inset-bottom, 0px))
			env(safe-area-inset-left, 0px);
	}

	/* Frosted once the page has moved under it: CSS has no blur that fades, so
	   two masked layers stack, both at the edge and only the light one further
	   in, and there is no edge to draw. */
	.rail::before,
	.rail::after {
		content: '';
		position: absolute;
		inset-block: 0;
		left: 0;
		z-index: -1;
		width: 100%;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 0.2s,
			width 0.3s ease-out;
	}

	.glass::before,
	.glass::after {
		width: calc(100% + 3rem);
		opacity: 1;
	}

	.rail::before {
		background: color-mix(in srgb, var(--color-paper) 55%, transparent);
		-webkit-backdrop-filter: blur(3px) saturate(1.2);
		backdrop-filter: blur(3px) saturate(1.2);
		mask-image: linear-gradient(to right, #000 55%, transparent);
	}

	.rail::after {
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
		mask-image: linear-gradient(to right, #000 35%, transparent 75%);
	}

	@media (prefers-reduced-transparency: reduce) {
		.glass {
			background: var(--color-paper);
		}

		.glass::before,
		.glass::after {
			display: none;
		}
	}

	.brand {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.875rem;
		color: var(--color-ink);
		text-decoration: none;
		transition: color 0.18s;
	}

	.brand:hover {
		color: var(--color-acc);
	}

	.brand:focus-visible {
		border-radius: 0.75rem;
	}

	.name {
		--leading: 1.3;
		font-size: 1.1875rem;
		white-space: nowrap;
	}

	nav ul {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		margin: 0;
		padding: 0.25rem;
		border-radius: 1.5rem;
		background: var(--color-wash);
		list-style: none;
	}

	.place {
		position: relative;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 999px;
		color: var(--color-dim);
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	.place:hover {
		color: var(--color-ink);
	}

	.place[aria-current] {
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-acc);
	}

	.place:focus-visible {
		border-radius: 999px;
	}

	/* The place's name, in bichig beside its icon, while pointed at or focused. */
	.tip {
		--leading: 1.2;
		position: absolute;
		top: 0;
		left: calc(100% + 0.625rem);
		padding: 0.625rem 0.375rem;
		border-radius: 0.75rem;
		background: var(--color-bar);
		color: var(--color-on-bar);
		font-size: 1rem;
		white-space: nowrap;
		opacity: 0;
		translate: -0.25rem 0;
		pointer-events: none;
		transition:
			opacity 0.15s,
			translate 0.15s;
	}

	.place:hover .tip,
	.place:focus-visible .tip {
		opacity: 1;
		translate: 0;
	}

	.end {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		margin-top: auto;
	}

	/* A short window: the name goes, and what is left scrolls down, which
	   clips the names beside the icons, so they go too. */
	@media (height < 36rem) {
		.name,
		.tip {
			display: none;
		}

		.rail {
			gap: 0.75rem;
			overflow: hidden auto;
			scrollbar-width: none;
		}
	}

	@media (width < 40rem) {
		.name {
			font-size: 1.0625rem;
		}
	}
</style>
