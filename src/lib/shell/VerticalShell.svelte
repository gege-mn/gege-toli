<script lang="ts">
	// The bichig site: the rail down the left edge, and every page one canvas
	// that scrolls sideways, the way the script advances, with what closes the
	// page at its far right end. The document itself never scrolls.
	import { onMount, type Snippet } from 'svelte';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { SessionUser } from '#lib/session.ts';
	import Text from '#lib/ui/Text.svelte';
	import { kineticScroll, type CanvasHandle } from './canvas.ts';
	import Footer from './Footer.svelte';
	import LanguageOffer from './LanguageOffer.svelte';
	import Rail from './Rail.svelte';

	type Props = { user: SessionUser | null; children: Snippet };

	let { user, children }: Props = $props();

	let canvas = $state<HTMLElement>();
	let bar = $state<HTMLElement>();
	// Once the page has moved, it slides under the rail, which turns to glass.
	let moved = $state(false);
	let scroll: CanvasHandle | undefined;

	onMount(() => {
		if (!canvas) return;
		const box = canvas;
		scroll = kineticScroll(box, {
			// Read by CSS alone, so written straight to the element, not to state.
			onProgress: (progress) => {
				bar?.style.setProperty('scale', `${progress} 1`);
				moved = box.scrollLeft > 2;
			}
		});
		return scroll;
	});

	// A link to a part of the page (`#today`) brings it to the start of the
	// window, clear of the rail, through the canvas's own glide. Left to the
	// browser, it would be scrolled to the nearest edge, past the rail.
	function bringIntoView(hash: string): boolean {
		const target =
			hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
		if (!canvas || !scroll || !target || !canvas.contains(target)) return false;
		const pad = parseFloat(getComputedStyle(canvas).scrollPaddingInlineStart) || 0;
		const at = target.getBoundingClientRect().left - canvas.getBoundingClientRect().left;
		scroll.goTo(canvas.scrollLeft + at - pad);
		if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1;
		target.focus({ preventScroll: true });
		return true;
	}

	// Capture, so this runs before the router's own handler, which then sees
	// the click as taken.
	function onclick(event: MouseEvent) {
		if (event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
		if (!(link instanceof HTMLAnchorElement) || !link.hash) return;
		if (link.origin !== location.origin || link.pathname !== location.pathname) return;
		if (link.search !== location.search || !bringIntoView(link.hash)) return;
		event.preventDefault();
		// The same page with only its hash changed, which resolve() has no route for.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void replaceState(link.hash, page.state);
	}

	// The canvas outlives a page: a new page starts at its beginning, as a new
	// document would. The browser restores only the window's own scroll. A page
	// opened at one of its parts goes there once the face has set its columns.
	afterNavigate(({ from, to }) => {
		if (from && to && from.url.pathname !== to.url.pathname) canvas?.scrollTo({ left: 0, top: 0 });
		const hash = to?.url.hash;
		if (hash) void document.fonts.ready.then(() => bringIntoView(hash));
	});
</script>

<svelte:window onclickcapture={onclick} />

<a class="skip" href="#main"><Text of={m.skipToContent} centre /></a>
<!-- Right after the skip link, so it is reached in the order it is seen: at
     the top right, over the page, before what it covers. -->
<LanguageOffer />

<div class="shell">
	<Rail {user} glass={moved} />

	<div bind:this={canvas} class="canvas">
		<main id="main" tabindex="-1">
			{@render children()}
		</main>
		<Footer />
	</div>

	<div class="progress" aria-hidden="true"><span bind:this={bar}></span></div>
</div>

<style>
	/* The first tab stop on every page; seen only while focused. */
	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		display: inline-flex;
		padding: 1rem 0.625rem;
		border-radius: var(--radius-md);
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
		font-size: 1.0625rem;
		text-decoration: none;
		translate: -300% 0;
		transition: translate 0.18s;
	}

	.skip:focus-visible {
		translate: 0;
	}

	.shell {
		position: relative;
		height: 100dvh;
	}

	.canvas {
		display: flex;
		align-items: stretch;
		gap: var(--space);
		height: 100%;
		padding-block: max(1.25rem, env(safe-area-inset-top, 0px))
			max(1.25rem, env(safe-area-inset-bottom, 0px));
		padding-inline: calc(var(--rail) + var(--space))
			max(var(--space), env(safe-area-inset-right, 0px));
		overflow: auto hidden;
		overscroll-behavior-x: contain;
		touch-action: pan-x;
		/* What is brought into view stops clear of the rail. */
		scroll-padding-inline-start: calc(var(--rail) + var(--space));
		scrollbar-width: none;
	}

	.canvas::-webkit-scrollbar {
		display: none;
	}

	/* As wide as what it holds, and at least as the window leaves it, so what
	   closes the page stands at the far right end. */
	main {
		display: flex;
		flex: 1 0 auto;
		gap: var(--space);
		min-height: 0;
		outline: none;
	}

	/* The scrollbar is hidden, so this is where the page is. */
	.progress {
		position: absolute;
		right: 0;
		bottom: 0;
		left: var(--rail);
		height: 2px;
		pointer-events: none;
	}

	.progress span {
		display: block;
		height: 100%;
		background: var(--color-acc);
		transform-origin: left;
		scale: 0 1;
		opacity: 0.7;
	}

	/* A window too short to stand a page in: let it scroll down as well.
	   `canvas.ts` reads this, and gives the wheel back while it applies. */
	@media (height < 30rem) {
		.canvas {
			overflow-y: auto;
			touch-action: auto;
		}

		main {
			min-height: 26rem;
		}
	}
</style>
