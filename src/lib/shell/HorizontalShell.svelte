<script lang="ts">
	// The site written across: an ordinary page that scrolls down, under the
	// bar at its head, with what closes it at its foot.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import Footer from './Footer.svelte';
	import TopBar from './TopBar.svelte';

	type Props = { user: SessionUser | null; children: Snippet };

	let { user, children }: Props = $props();
</script>

<a class="skip" href="#main">{m.skipToContent()}</a>

<div class="shell">
	<TopBar {user} />
	<main id="main" tabindex="-1">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		padding: 0.625rem 1rem;
		border-radius: var(--radius-md);
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
		font-weight: 500;
		text-decoration: none;
		translate: 0 -300%;
		transition: translate 0.18s;
	}

	.skip:focus-visible {
		translate: 0;
	}

	.shell {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
	}

	main {
		flex: 1;
		width: 100%;
		max-width: var(--page);
		margin: 0 auto;
		padding: clamp(1.5rem, 4vw, 3rem) var(--space) clamp(2.5rem, 6vw, 4.5rem);
		outline: none;
	}
</style>
