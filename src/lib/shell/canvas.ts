/**
 * Columns of Mongolian script advance left to right, so a page of the bichig
 * site is a canvas that scrolls sideways. This maps the input a visitor
 * already uses to scroll a page (the wheel, the arrow and page keys, Space)
 * onto that sideways scroll, with a short glide. Touch and trackpads that
 * already scroll sideways are left to the browser.
 */

export interface CanvasOptions {
	/** How far along the canvas is, from 0 to 1, on every move. */
	onProgress?: (progress: number) => void;
}

export type CanvasHandle = (() => void) & {
	/** Glides to a scroll position; every programmatic jump goes through here. */
	goTo: (left: number) => void;
};

const ignoresKeys = (event: KeyboardEvent) => {
	if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return true;
	const el = event.target;
	if (!(el instanceof Element)) return false;
	if (
		el.closest(
			'input, textarea, select, dialog, [popover], [contenteditable]:not([contenteditable="false"])'
		)
	)
		return true;
	// Space activates buttons and follows links; leave it to them.
	return event.key === ' ' && !!el.closest('button, a, summary, [role="button"]');
};

export function kineticScroll(canvas: HTMLElement, options: CanvasOptions = {}): CanvasHandle {
	const LERP = 0.14;
	const reduce = matchMedia('(prefers-reduced-motion: reduce)');
	const max = () => canvas.scrollWidth - canvas.clientWidth;
	// A window too short for the page scrolls down as well (the shell's CSS
	// decides that); then the wheel goes down first, and sideways at the end.
	const scrollsDown = () =>
		getComputedStyle(canvas).overflowY !== 'hidden' &&
		canvas.scrollHeight > canvas.clientHeight + 1;
	const canGoDown = (by: number) =>
		scrollsDown() &&
		(by > 0
			? canvas.scrollTop < canvas.scrollHeight - canvas.clientHeight - 1
			: canvas.scrollTop > 0);

	const canScrollDown = (box: HTMLElement, by: number) =>
		box.scrollHeight > box.clientHeight + 1 &&
		(by > 0 ? box.scrollTop < box.scrollHeight - box.clientHeight - 1 : box.scrollTop > 0);

	let target = canvas.scrollLeft;
	let frame: number | undefined;

	const progress = () => {
		const end = max();
		options.onProgress?.(end > 0 ? Math.min(1, canvas.scrollLeft / end) : 0);
	};

	const tick = () => {
		const from = canvas.scrollLeft;
		canvas.scrollLeft = from + (target - from) * LERP;
		const now = canvas.scrollLeft;
		// `max()` can overshoot the real end by a few pixels: stop once the
		// canvas arrives, or once it can move no further.
		if (Math.abs(target - now) > 0.5 && Math.abs(now - from) >= 0.5) {
			frame = requestAnimationFrame(tick);
		} else {
			frame = undefined;
			canvas.scrollLeft = target;
			target = canvas.scrollLeft;
		}
	};

	const goTo = (left: number) => {
		target = Math.max(0, Math.min(left, max()));
		// Reduced motion drops the glide but keeps the mapping: without it a
		// wheel notch would do nothing on a page whose document cannot scroll.
		if (reduce.matches) canvas.scrollTo({ left: target, behavior: 'auto' });
		else frame ??= requestAnimationFrame(tick);
	};

	const pixels = (event: WheelEvent) =>
		event.deltaMode === 1
			? event.deltaY * 16
			: event.deltaMode === 2
				? event.deltaY * canvas.clientWidth
				: event.deltaY;

	// Attached whatever the pointer: gating it on `pointer: fine` broke
	// touchscreen laptops, and touch never fires `wheel` anyway.
	const onWheel = (event: WheelEvent) => {
		// Ctrl+wheel is pinch-zoom; a canvas that fits has nothing to scroll.
		if (event.ctrlKey || max() <= 0 || canGoDown(event.deltaY)) return;
		// Something that scrolls by itself: a dialog, a text field, a menu, a list of suggestions.
		if (
			event.target instanceof Element &&
			event.target.closest('dialog, textarea, [popover], [role="listbox"]')
		)
			return;
		// A part of the page that lies flat and scrolls down in its own box
		// (`data-scrolls`), while it still can.
		const box =
			event.target instanceof Element ? event.target.closest<HTMLElement>('[data-scrolls]') : null;
		if (box && canScrollDown(box, event.deltaY)) return;
		// Trackpad swipes and Shift+wheel already scroll sideways.
		if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
			if (frame !== undefined) cancelAnimationFrame(frame);
			frame = undefined;
			return;
		}
		event.preventDefault();
		goTo(target + pixels(event));
	};

	// After scrolling by touch, trackpad or script, start the next glide from
	// where the canvas is.
	const onScroll = () => {
		if (frame === undefined) target = canvas.scrollLeft;
		progress();
	};

	const onKey = (event: KeyboardEvent) => {
		if (ignoresKeys(event) || max() <= 0) return;
		// Where the page also scrolls down, the keys that mean "down" keep that.
		if (scrollsDown() && !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
		const step = canvas.clientWidth * 0.8;
		const back = event.key === ' ' && event.shiftKey;
		let next: number;
		if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.key) || (event.key === ' ' && !back))
			next = target + step;
		else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key) || back) next = target - step;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = max();
		else return;
		event.preventDefault();
		goTo(next);
	};

	canvas.addEventListener('wheel', onWheel, { passive: false });
	canvas.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('keydown', onKey);
	progress();

	const stop = () => {
		canvas.removeEventListener('wheel', onWheel);
		canvas.removeEventListener('scroll', onScroll);
		window.removeEventListener('keydown', onKey);
		if (frame !== undefined) cancelAnimationFrame(frame);
	};
	return Object.assign(stop, { goTo });
}
