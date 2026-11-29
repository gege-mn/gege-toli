<script lang="ts">
	// Every place one tap away: a tab bar on a phone, a bar floating at the
	// foot of the window on a computer. In bichig only the icons show, each
	// named in Cyrillic for screen readers, and no tooltip, which the system
	// would draw across in its own face; in a window too short for columns to
	// end above it, the bar stands up in the rail instead. While a search is
	// typed it steps aside, so the suggestions and the keyboard have the room.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import { isVertical, localize } from './locale.ts';
	import { PLACES, placeOf } from './nav.ts';

	const vertical = isVertical();
	const current = $derived(placeOf(page.route.id));
</script>

<nav class={['tray', vertical && 'icons']} aria-label={spoken(m.navLabel)}>
	{#each PLACES as place (place.id)}
		<a
			href={localize(place.path)}
			aria-label={vertical ? spoken(place.label) : undefined}
			aria-current={current === place ? 'page' : undefined}
		>
			<Icon name={place.icon} size={22} />
			{#if !vertical}<span class="label">{place.label()}</span>{/if}
		</a>
	{/each}
</nav>

<style>
	.tray {
		position: fixed;
		bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
		left: 50%;
		z-index: 30;
		display: flex;
		gap: 0.25rem;
		padding: 0.375rem;
		border-radius: 1.375rem;
		background: var(--color-bar);
		color: var(--color-on-bar);
		translate: -50% 0;
		transition:
			opacity 0.15s,
			visibility 0.15s;
	}

	.tray > * {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		min-width: 4.75rem;
		min-height: 3.5rem;
		padding: 0.375rem 0.625rem;
		border-radius: 1rem;
		color: color-mix(in srgb, var(--color-on-bar) 72%, transparent);
		font-size: 0.75rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	.tray a:hover {
		background: color-mix(in srgb, var(--color-on-bar) 10%, transparent);
		color: var(--color-on-bar);
	}

	.tray a[aria-current] {
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.tray > *:focus-visible {
		outline-color: var(--color-on-bar);
		outline-offset: -2px;
		border-radius: 1rem;
	}

	.icons > * {
		min-width: 3.5rem;
		min-height: 3rem;
	}

	:global(body:has(input[type='search']:focus:is([aria-expanded='true'], :not(:placeholder-shown))))
		.tray {
		visibility: hidden;
		opacity: 0;
	}

	@media (width < 40rem) {
		.tray {
			right: max(0.5rem, env(safe-area-inset-right, 0px));
			bottom: calc(0.5rem + env(safe-area-inset-bottom, 0px));
			left: max(0.5rem, env(safe-area-inset-left, 0px));
			justify-content: space-between;
			translate: none;
		}

		.tray > * {
			flex: 1;
			min-width: 0;
			padding-inline: 0.125rem;
			font-size: 0.6875rem;
		}

		.label {
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}

	/* A narrow phone: each as wide as its word, so that none is cut. */
	@media (width < 24rem) {
		.tray > * {
			flex: 1 1 auto;
		}
	}

	/* Down the rail, under the mark, where the page only slides under glass. */
	@media (height < 34rem) {
		.icons {
			right: auto;
			bottom: calc(0.5rem + env(safe-area-inset-bottom, 0px));
			left: calc((var(--rail) + env(safe-area-inset-left, 0px)) / 2);
			flex-direction: column;
			padding: 0.3125rem;
			border-radius: 1.125rem;
			translate: -50% 0;
		}

		.icons > * {
			flex: none;
			min-width: 2.75rem;
			min-height: 2.75rem;
			padding: 0;
			border-radius: 0.875rem;
		}
	}
</style>
