<script lang="ts">
	// The head of every page, the same in both modes: the mark, with the site's name beside it
	// where words run across, the search field, and the language at the far end, with what someone
	// signed in comes for and their account before it, or the offer of a visitor's own language.
	// On a phone the field has a line of its own under the rest.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import SearchField from '#lib/ui/SearchField.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import type { Word } from '#lib/words.ts';
	import AccountMenu from './AccountMenu.svelte';
	import LanguageMenu from './LanguageMenu.svelte';
	import LanguageOffer from './LanguageOffer.svelte';
	import { isVertical, localize } from './locale.ts';
	import Mark from './Mark.svelte';
	import Shortcuts from './Shortcuts.svelte';

	type Props = { user: SessionUser | null; waiting: number | null };

	let { user, waiting }: Props = $props();

	const vertical = isVertical();
	const home = $derived(page.route.id === '/');
	// The field holds what the page is about, ready to be typed over.
	const q = $derived.by(() => {
		const data = page.data as { q?: string; word?: Word };
		if (page.route.id === '/search') return data.q ?? '';
		const about = page.route.id === '/w/[id]' || page.route.id === '/w/[id]/history';
		return about ? (data.word?.cyrillic[0] ?? '') : '';
	});
</script>

<header class={['head', vertical ? 'v' : 'h', user && 'known']}>
	<a
		class="home"
		href={localize('/')}
		aria-label={spoken(m.goHome)}
		aria-current={home ? 'page' : undefined}
	>
		<Mark />
		{#if !vertical}<span class="name">{m.siteName()}</span>{/if}
	</a>
	<div class="field">
		<SearchField {q} autofocus={home || (page.route.id === '/search' && q === '')} />
	</div>
	<div class={['side', vertical && !user && 'offers']}>
		{#if user}
			{#if user.ready}<Shortcuts {waiting} />{/if}
			<AccountMenu {user} />
		{:else if vertical}
			<LanguageOffer />
		{/if}
		<LanguageMenu />
	</div>
</header>

<style>
	.head {
		position: relative;
		z-index: 20;
		display: flex;
		align-items: center;
		gap: 2.5rem;
		height: var(--head);
		padding-inline: max(var(--gutter), env(safe-area-inset-left, 0px))
			max(var(--gutter), env(safe-area-inset-right, 0px));
	}

	.home {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		gap: 0.75rem;
		color: var(--color-ink);
		text-decoration: none;
	}

	/* As tall and as wide as a thumb, however small the mark. */
	.home::after {
		position: absolute;
		inset: -0.625rem;
		content: '';
	}

	.home:hover {
		color: var(--color-acc);
	}

	.name {
		font-size: 1.1875rem;
		font-weight: 650;
		letter-spacing: -0.01em;
	}

	.field {
		flex: 1;
		min-width: 0;
	}

	.field :global(.search) {
		max-width: 47.5rem;
	}

	.side {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: flex-end;
		gap: 1rem;
	}

	/* The offer has its room before it comes, so that nothing moves for it. */
	.offers {
		min-width: 15.25rem;
	}

	@media (width < 48rem) {
		.head {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-rows: 1fr 3.5rem;
			align-items: center;
			gap: 0 1rem;
		}

		.home {
			justify-self: start;
		}

		/* The mark alone says it, where someone's own marks need the room. */
		.known .name {
			display: none;
		}

		.known .side {
			gap: 0.375rem;
			min-width: 0;
		}

		.field {
			grid-column: 1 / -1;
			grid-row: 2;
			align-self: start;
		}
	}
</style>
