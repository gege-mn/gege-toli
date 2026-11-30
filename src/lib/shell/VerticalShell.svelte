<script lang="ts">
	// The bichig site: the mark and the name in a column down the left edge,
	// where a Mongolian text begins; the bar across the top with the account
	// and the language; every page one canvas that scrolls sideways, the way
	// the script advances, with what closes the page at its far right end; and
	// the places in the tool bar floating at the foot. The document itself
	// never scrolls.
	import { onMount, type Snippet } from 'svelte';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { dayOf } from '#lib/day.ts';
	import type { SessionUser } from '#lib/session.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Mark from '#lib/ui/Mark.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { shown, spoken } from '#lib/ui/words.ts';
	import { kineticScroll, type CanvasHandle } from './canvas.ts';
	import { localize } from './locale.ts';
	import { CODE_LICENCE, DATA_LICENCE, REPOSITORY } from './site.ts';
	import { LEGAL } from './legal.ts';
	import ToolTray from './ToolTray.svelte';
	import TopBar from './TopBar.svelte';

	type Props = { user: SessionUser | null; children: Snippet };

	let { user, children }: Props = $props();

	let canvas = $state<HTMLElement>();
	// Once the page has moved, it slides under the rail, which turns to glass.
	let scrolled = $state(false);
	// The page is wider than the window: until it moves, a cue at its far edge
	// says which way it goes (titem's, at the edge of a name's canvas).
	let wider = $state(false);
	let scroll: CanvasHandle | undefined;
	// Where the cue's wash leaves the page as it is, down its height: at a button or a
	// field, which would look switched off under it; and where that leaves its arrow.
	let cue = $state<HTMLElement>();
	let wash = $state<string>();
	let arrow = $state<number | null>(null);
	const WASHED = 'main :is(a, button, input, textarea, select, summary, label, .bar)';

	const home = $derived(page.route.id === '/');
	const year = dayOf(new Date()).slice(0, 4);

	onMount(() => {
		if (!canvas) return;
		const box = canvas;
		scroll = kineticScroll(box, { onProgress: () => (scrolled = Math.abs(box.scrollLeft) > 2) });
		let frame = 0;
		const measure = () => {
			wider = box.scrollWidth > box.clientWidth + 2;
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(clearCue);
		};
		const sizes = new ResizeObserver(measure);
		for (const part of [box, ...box.children]) sizes.observe(part);
		const changes = new MutationObserver(measure);
		changes.observe(box, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['open', 'hidden', 'class']
		});
		void document.fonts.ready.then(measure);
		const stop = scroll;
		return () => {
			cancelAnimationFrame(frame);
			sizes.disconnect();
			changes.disconnect();
			stop();
		};
	});

	/** Whether it has a face of its own, not a word set in the page. */
	function boxed(control: Element): boolean {
		const style = getComputedStyle(control);
		return (
			control.matches('input, textarea, select') ||
			parseFloat(style.borderTopWidth) > 0 ||
			!/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor)
		);
	}

	function clearCue() {
		if (!canvas || !cue || !wider || scrolled) return;
		const zone = cue.getBoundingClientRect();
		if (zone.width === 0) return;
		const clear = [...canvas.querySelectorAll(WASHED)]
			.filter(boxed)
			.map((control) => ({
				control,
				r: control.getBoundingClientRect()
			}))
			.filter(
				({ control, r }) =>
					r.width > 0 &&
					r.right > zone.left &&
					r.left < zone.right &&
					r.bottom > zone.top &&
					r.top < zone.bottom &&
					// A card that is a link is the page going on.
					(control.matches('button, .button, input, textarea, select') ||
						r.height < zone.height * 0.5)
			)
			.map(({ r }) => [r.top - zone.top - 4, r.bottom - zone.top + 4])
			.sort((a, b) => a[0] - b[0])
			.reduce<number[][]>((bands, band) => {
				const last = bands.at(-1);
				if (last && band[0] <= last[1] + 16) last[1] = Math.max(last[1], band[1]);
				else bands.push(band);
				return bands;
			}, []);
		const stops = clear.map(
			([from, to]) =>
				`#000 ${from - 8}px, transparent ${from}px, transparent ${to}px, #000 ${to + 8}px`
		);
		wash = stops.length ? `linear-gradient(#000 0, ${stops.join(', ')})` : undefined;
		// The arrow stands in the gap nearest the middle that holds it.
		const middle = zone.height / 2;
		let at: number | null = null;
		let from = 0;
		for (const [top, bottom] of [...clear, [zone.height, zone.height]]) {
			if (top - from >= 40) {
				const y = Math.min(Math.max(middle, from + 20), top - 20);
				if (at === null || Math.abs(y - middle) < Math.abs(at - middle)) at = y;
			}
			from = bottom;
		}
		arrow = at;
	}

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
		requestAnimationFrame(clearCue);
		const hash = to?.url.hash;
		if (hash) void document.fonts.ready.then(() => bringIntoView(hash));
	});
</script>

<svelte:window onclickcapture={onclick} />

<a class="skip pill pill-solid" href="#main"><Text of={m.skipToContent} centre /></a>

<div class="shell">
	<div class={['rail', scrolled && 'glass']}>
		<a
			class="brand"
			href={localize('/')}
			aria-label={spoken(m.goHome)}
			aria-current={home ? 'page' : undefined}
		>
			<Mark size={28} />
			<span class="mongol" aria-hidden="true">{shown(m.siteName)}</span>
		</a>
	</div>

	<div class="body">
		<TopBar {user} brand={false} />

		<div bind:this={canvas} class="canvas">
			<main id="main" tabindex="-1">
				{@render children()}
			</main>

			<!-- What closes the page, titem's lines as columns: what the site is,
			     what anyone may do with it, the pages about its rules, and whose it
			     is under which licence. Links are never underlined in a column,
			     where a rule would read as a stray stroke. -->
			<footer class="end">
				<p><Text of={m.siteDescription} /></p>
				<p><Text of={m.footerFree} /></p>
				{#each LEGAL as item (item.path)}
					<p><a href={localize(item.path)}><Text of={item.label} /></a></p>
				{/each}
				<p><a href={REPOSITORY}><Text of={m.footerSource} /></a></p>
				<p class="mongol">
					© {year}
					<Text of={m.word_citeAuthors} />
					<a href={DATA_LICENCE.href} rel="license" lang="en">{DATA_LICENCE.name}</a>
					<span aria-hidden="true">·</span>
					<a href={CODE_LICENCE.href}>
						<Text of={m.footerCode} /> <span lang="en">{CODE_LICENCE.name}</span>
					</a>
				</p>
			</footer>
		</div>
		<span
			bind:this={cue}
			class={['cue', wider && !scrolled && 'on']}
			aria-hidden="true"
			style:--wash={wash}
			style:--arrow={arrow === null ? undefined : `${arrow}px`}
		>
			<Icon name="chevron-right" size={16} />
		</span>
	</div>
</div>

<ToolTray />

<style>
	/* The first tab stop on every page; seen only while focused. */
	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		translate: -300% 0;
		transition: translate 0.18s;
	}

	.skip:focus-visible {
		translate: 0;
	}

	.shell {
		position: relative;
		display: flex;
		height: 100dvh;
	}

	/* Over the edge the page begins at, which slides under it. */
	.rail {
		position: absolute;
		inset-block: 0;
		left: 0;
		z-index: 20;
		width: var(--rail);
		padding: max(1.25rem, env(safe-area-inset-top, 0px)) 0 0 env(safe-area-inset-left, 0px);
	}

	/* Frosted glass once the page has moved: a blur that fades toward the
	   page and widens past the column, so there is no edge to draw. CSS has
	   no variable blur, so two masked layers stack, both at the far left and
	   only the light one further in. */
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
		width: calc(100% + 4rem);
		opacity: 1;
	}

	.rail::before {
		background: color-mix(in srgb, var(--color-paper) 15%, transparent);
		-webkit-backdrop-filter: blur(3px) saturate(1.2);
		backdrop-filter: blur(3px) saturate(1.2);
		mask-image: linear-gradient(to right, #000 35%, transparent);
	}

	.rail::after {
		-webkit-backdrop-filter: blur(9px);
		backdrop-filter: blur(9px);
		mask-image: linear-gradient(to right, #000 15%, transparent 60%);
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
		gap: 0.9375rem;
		color: var(--color-ink);
		font-size: 1.125rem;
		text-decoration: none;
		transition: color 0.18s;
	}

	.brand:hover {
		color: var(--color-acc);
	}

	.brand:focus-visible {
		border-radius: 0.75rem;
	}

	.brand .mongol {
		--leading: 1.5;
		white-space: nowrap;
	}

	.body {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.canvas {
		display: flex;
		flex: 1;
		align-items: stretch;
		gap: var(--space);
		min-height: 0;
		padding-block: 0.25rem var(--tray);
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
		min-height: 0;
		outline: none;
	}

	.end {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 1rem;
		padding-inline-start: var(--space);
		border-inline-start: 1px solid var(--color-hairline);
		color: var(--color-dim);
		font-size: 0.875rem;
		white-space: nowrap;
	}

	.end p {
		margin: 0;
	}

	.end :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.end a {
		color: inherit;
		text-decoration: none;
	}

	.end a:hover {
		color: var(--color-ink);
	}

	/* Only on a phone: a wider window shows more of the page than its edge. It
	   takes no touch, so what it fades is still pressed. */
	.cue {
		position: absolute;
		inset-block: var(--bar) var(--tray);
		right: 0;
		z-index: 10;
		display: none;
		width: calc(2rem + env(safe-area-inset-right, 0px));
		color: var(--color-acc);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.2s;
	}

	.cue::before {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to right, transparent, var(--color-paper) 85%);
		mask-image: var(--wash, none);
	}

	.cue :global(svg) {
		position: absolute;
		top: calc(var(--arrow, 50%) - 8px);
		right: calc(0.125rem + env(safe-area-inset-right, 0px));
	}

	.cue.on {
		opacity: 1;
	}

	.cue.on :global(svg) {
		animation: nudge 1.6s var(--ease-reveal) 0.6s 2;
	}

	@keyframes nudge {
		40% {
			translate: 3px 0;
		}
	}

	@media (width < 40rem), (height < 34rem) {
		.cue {
			display: grid;
		}
	}

	/* A window too short to stand a page in: every page fits its height, its
	   columns wrapping earlier, and only what can give up no more height (a
	   phone's keyboard open over a field) lets the canvas scroll down as well.
	   `canvas.ts` reads this, and gives the wheel back while it applies. */
	@media (height < 34rem) {
		.canvas {
			overflow-y: auto;
			touch-action: auto;
		}

		.end {
			white-space: normal;
		}

		.end :global(.mongol) {
			max-height: var(--room);
		}

		/* The tool bar stands in the rail under the mark, in the name's place. */
		.brand .mongol {
			display: none;
		}
	}

	@media (width < 40rem) {
		.rail {
			padding-top: max(1rem, env(safe-area-inset-top, 0px));
		}

		.brand {
			gap: 0.75rem;
			font-size: 1rem;
		}

		.brand :global(svg) {
			width: 1.5rem !important;
			height: 1.5rem !important;
		}
	}
</style>
