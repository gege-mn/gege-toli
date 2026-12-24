/** Where the caret may stand next: never between a letter and the selector after it. */
export function nextStop(text: string, at: number, forward: boolean): number {
	const stops = [0];
	for (const { index, segment } of new Intl.Segmenter('mn', { granularity: 'grapheme' }).segment(
		text
	)) {
		stops.push(index + segment.length);
	}
	return forward
		? (stops.find((stop) => stop > at) ?? text.length)
		: (stops.findLast((stop) => stop < at) ?? 0);
}

/** Moves the caret of a field a letter on or back, as its arrow keys would along a line. */
export function moveCaret(
	input: HTMLInputElement | HTMLTextAreaElement,
	forward: boolean,
	extend: boolean
) {
	const start = input.selectionStart ?? 0;
	const end = input.selectionEnd ?? 0;
	if (!extend && start !== end) {
		const at = forward ? end : start;
		input.setSelectionRange(at, at);
		return;
	}
	const back = input.selectionDirection === 'backward';
	const [anchor, focus] = back ? [end, start] : [start, end];
	const to = nextStop(input.value, focus, forward);
	// The browser's own move, where it reaches into a field, brings the caret into sight too.
	getSelection()?.modify(extend ? 'extend' : 'move', forward ? 'forward' : 'backward', 'character');
	const moved = input.selectionDirection === 'backward' ? input.selectionStart : input.selectionEnd;
	if (moved === to) return;
	if (extend) {
		input.setSelectionRange(
			Math.min(anchor, to),
			Math.max(anchor, to),
			to < anchor ? 'backward' : 'forward'
		);
	} else input.setSelectionRange(to, to);
}
