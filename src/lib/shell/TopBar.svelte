<script lang="ts">
	// The head of every page: the mark and the site's name, which lead home;
	// the account; and the language. The places are in the tool bar at the
	// foot. The vertical site stands its mark and name in the rail, so its bar
	// holds only the right end, and the offer of another language beside it.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import Mark from '#lib/ui/Mark.svelte';
	import AccountMenu from './AccountMenu.svelte';
	import LanguageMenu from './LanguageMenu.svelte';
	import LanguageOffer from './LanguageOffer.svelte';
	import { localize } from './locale.ts';

	type Props = {
		user: SessionUser | null;
		/** The mark and the name; the vertical site stands them in a column of their own. */
		brand?: boolean;
	};

	let { user, brand = true }: Props = $props();

	const home = $derived(page.route.id === '/');
</script>

<header class={['top', !brand && 'end-only']}>
	{#if brand}
		<a class="brand" href={localize('/')} aria-current={home ? 'page' : undefined}>
			<Mark size={28} />
			<span>{m.siteName()}</span>
		</a>
	{:else}
		<!-- In the bar's own row, so it covers nothing of the page. -->
		<LanguageOffer />
	{/if}
	<div class="end">
		<AccountMenu {user} />
		<LanguageMenu />
	</div>
</header>

<style>
	.top {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		height: var(--bar);
		padding: env(safe-area-inset-top, 0px) max(var(--space), env(safe-area-inset-right, 0px)) 0
			max(var(--space), env(safe-area-inset-left, 0px));
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		color: var(--color-ink);
		font-size: 1.125rem;
		font-weight: 600;
		letter-spacing: -0.01em;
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

	.end-only {
		justify-content: flex-end;
		padding-left: calc(var(--rail) + 0.5rem);
	}

	.end {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}
</style>
