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
	/** The marked option, or -1 while there is none. */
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
const at = (s: ListState, active: number): KeyResult => ({
	do: 'move',
	state: { ...s, open: true, active: Math.max(0, Math.min(active, s.count - 1)) }
});

/**
 * A key in the field, whose options stand in a row under it, the first one marked when it starts
 * as the query does (ARIA's list autocomplete with automatic selection). ↓ and ↑ walk along them;
 * so do → once the caret is at the end of what is typed, and ← on the way back, but ← on the
 * first moves in the text. Enter takes the marked one, or else submits the form; Escape closes
 * the list, and a second one empties the field.
 */
export function onKey(state: ListState, key: string, { atEnd }: { atEnd: boolean }): KeyResult {
	const { open, active, count } = state;
	switch (key) {
		case 'ArrowRight':
			return open && count > 0 && (atEnd || active > 0) ? at(state, active + 1) : { do: 'none' };
		case 'ArrowLeft':
			return open && active > 0 ? at(state, active - 1) : { do: 'none' };
		case 'ArrowDown':
			if (count === 0) return { do: 'none' };
			return at(state, open ? active + 1 : 0);
		case 'ArrowUp':
			return open && count > 0 ? at(state, active - 1) : { do: 'none' };
		case 'Enter':
			return open && active >= 0 && active < count
				? { do: 'choose', index: active, state: closed(state) }
				: { do: 'none' };
		case 'Escape':
			return { do: open ? 'close' : 'clear', state: closed(state) };
		default:
			return { do: 'none' };
	}
}

/**
 * The state after the list is given new options: open if there are any, the first one marked
 * unless Enter should not take it.
 */
export const withOptions = (count: number, focused: boolean, marked = true): ListState => ({
	open: focused && count > 0,
	active: marked && count > 0 ? 0 : -1,
	count
});
