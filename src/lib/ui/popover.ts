/**
 * Places a popover against the control that opened it: under it across, beside
 * it in the vertical site (columns are read from the left edge), kept inside
 * the window. Call from the popover's `toggle` event.
 */
export function place(event: ToggleEvent, from: HTMLElement | undefined, vertical: boolean): void {
	const menu = event.currentTarget;
	if (event.newState !== 'open' || !from || !(menu instanceof HTMLElement)) return;
	const at = from.getBoundingClientRect();
	const width = menu.offsetWidth;
	const height = menu.offsetHeight;
	const gap = 8;
	let left = vertical ? at.right + gap : at.right - width;
	let top = vertical ? at.bottom - height : at.bottom + gap;
	// Across, a menu hangs from its button's right edge unless that would run
	// off the left; in columns it rises from the button's foot unless it would
	// run off the top.
	if (!vertical && left < gap) left = at.left;
	if (vertical && top < gap) top = at.top;
	menu.style.left = `${Math.max(gap, Math.min(left, innerWidth - width - gap))}px`;
	menu.style.top = `${Math.max(gap, Math.min(top, innerHeight - height - gap))}px`;
}
