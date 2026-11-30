// What the search field's suggestions do, without the DOM: waiting for typing
// to pause, keeping only the answer to the latest query, and the keys.

export interface Debounced<A extends unknown[]> {
	(...args: A): void;
	cancel: () => void;
	/** Runs a pending call now, if there is one. */
	flush: () => void;
}

/** Calls `fn` once calls have stopped for `ms`, with the last call's arguments. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number): Debounced<A> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pending: A | undefined;
	const run = () => {
		timer = undefined;
		const args = pending;
		pending = undefined;
		if (args) fn(...args);
	};
	const debounced = (...args: A) => {
		pending = args;
		if (timer !== undefined) clearTimeout(timer);
		timer = setTimeout(run, ms);
	};
	return Object.assign(debounced, {
		cancel: () => {
			if (timer !== undefined) clearTimeout(timer);
			timer = undefined;
			pending = undefined;
		},
		flush: () => {
			if (timer === undefined) return;
			clearTimeout(timer);
			run();
		}
	});
}

export type Fetcher<T> = (q: string, signal: AbortSignal) => Promise<T>;

/**
 * Asks for one query at a time: a new ask aborts the one before, and an answer
 * that arrives after a newer ask (an abort the server or a cache ignored) is
 * dropped, so the list never shows what was typed before.
 */
export class Latest<T> {
	#seq = 0;
	#controller: AbortController | undefined;
	readonly #fetch: Fetcher<T>;

	constructor(fetch: Fetcher<T>) {
		this.#fetch = fetch;
	}

	/** The answer for `q`, or null when a newer ask (or `cancel`) overtook it or it failed. */
	async ask(q: string): Promise<T | null> {
		this.#controller?.abort();
		const controller = new AbortController();
		this.#controller = controller;
		const seq = ++this.#seq;
		try {
			const answer = await this.#fetch(q, controller.signal);
			return seq === this.#seq && !controller.signal.aborted ? answer : null;
		} catch {
			return null;
		} finally {
			if (this.#controller === controller) this.#controller = undefined;
		}
	}

	/** Forgets any ask in flight. */
	cancel(): void {
		this.#seq++;
		this.#controller?.abort();
		this.#controller = undefined;
	}
}

export interface ListState {
	open: boolean;
	/** The option under the keyboard, or -1 for none (the field itself). */
	active: number;
	count: number;
}

export type KeyResult =
	| { do: 'none' }
	/** The key moved the state; the browser must not act on it. */
	| { do: 'move'; state: ListState }
	/** Enter on an option: go to it. */
	| { do: 'choose'; index: number; state: ListState }
	| { do: 'close'; state: ListState }
	/** Escape with the list already closed: empty the field. */
	| { do: 'clear'; state: ListState };

const closed = (s: ListState): ListState => ({ ...s, open: false, active: -1 });

/**
 * A key in the field, as the ARIA combobox pattern has it: ↓ and ↑ open the list
 * and walk it, round from the last option to the first and through the field;
 * Enter takes the option under the keyboard, or else submits the form; Escape
 * closes the list, and a second Escape empties the field. In a field that stands in
 * a column (`column`), with its options to the right of it, → and ← walk them, and ↓
 * and ↑ move in what is typed, until an option is under the keyboard or the caret is
 * at the end of it, from where ↓ goes on into the list.
 */
export function onKey(
	state: ListState,
	key: string,
	alt = false,
	column?: { atEnd: boolean }
): KeyResult {
	const { open, active, count } = state;
	if (column && !alt) {
		const walking = open && active >= 0;
		if (key === 'ArrowRight') return open ? onKey(state, 'ArrowDown') : { do: 'none' };
		if (key === 'ArrowLeft') return walking ? onKey(state, 'ArrowUp') : { do: 'none' };
		if (key === 'ArrowDown' && !walking && !column.atEnd) return { do: 'none' };
		if (key === 'ArrowUp' && !walking) return { do: 'none' };
	}
	switch (key) {
		case 'ArrowDown': {
			if (count === 0) return { do: 'none' };
			if (!open) return { do: 'move', state: { ...state, open: true, active: alt ? -1 : 0 } };
			return { do: 'move', state: { ...state, active: active + 1 >= count ? -1 : active + 1 } };
		}
		case 'ArrowUp': {
			if (count === 0) return { do: 'none' };
			if (!open) return { do: 'move', state: { ...state, open: true, active: count - 1 } };
			if (alt) return { do: 'close', state: closed(state) };
			return { do: 'move', state: { ...state, active: active <= -1 ? count - 1 : active - 1 } };
		}
		case 'Enter':
			if (open && active >= 0 && active < count) {
				return { do: 'choose', index: active, state: closed(state) };
			}
			return { do: 'none' };
		case 'Escape':
			if (open) return { do: 'close', state: closed(state) };
			return { do: 'clear', state: closed(state) };
		default:
			return { do: 'none' };
	}
}

/** The state after the list is given new options: open if there are any, nothing under the keyboard. */
export const withOptions = (count: number, focused: boolean): ListState => ({
	open: focused && count > 0,
	active: -1,
	count
});
