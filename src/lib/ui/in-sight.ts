/**
 * For what stays in sight beside a longer column (`position: sticky`): says how tall it is, as
 * `--tall`, for its `top`: `min(1.5rem, calc(100dvh - 1.5rem - var(--tall, 0px)))`. What is taller
 * than the window then goes up until its end is in sight, and stays there.
 */
export function inSight(node: HTMLElement) {
	const size = new ResizeObserver(() => node.style.setProperty('--tall', `${node.offsetHeight}px`));
	size.observe(node);
	return () => size.disconnect();
}
