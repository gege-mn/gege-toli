<script lang="ts">
	// Every page of the site, in both modes: the head, the page itself, which scrolls down, and the
	// foot. Nothing scrolls sideways but the shelf of words.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import { spoken } from '#lib/ui/words.ts';
	import Foot from './Foot.svelte';
	import Head from './Head.svelte';

	type Props = {
		user: SessionUser | null;
		/** How many suggestions wait for them; none for who decides nothing. */
		waiting?: number | null;
		children: Snippet;
	};

	let { user, waiting = null, children }: Props = $props();
</script>

<a class="skip" href="#main">{spoken(m.skipToContent)}</a>
<Head {user} {waiting} />
<main id="main" tabindex="-1">{@render children()}</main>
<Foot {user} />

<style>
	/* The first stop of the keyboard on every page, seen only while focused. */
	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		padding: 0.625rem 1rem;
		border-radius: 0.5rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
		text-decoration: none;
		translate: 0 -200%;
	}

	.skip:focus-visible {
		translate: 0;
	}

	/* A short page still fills the window, so its foot begins under it. */
	main {
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - var(--head));
		outline: none;
	}
</style>
