import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debounce, Latest, onKey, withOptions, type ListState } from './combobox';

describe('debounce', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('calls once typing pauses, with the last call', () => {
		const fn = vi.fn();
		const d = debounce(fn, 150);
		d('г');
		vi.advanceTimersByTime(100);
		d('гэ');
		vi.advanceTimersByTime(100);
		d('гэр');
		expect(fn).not.toHaveBeenCalled();
		vi.advanceTimersByTime(149);
		expect(fn).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(fn).toHaveBeenCalledTimes(1);
		expect(fn).toHaveBeenCalledWith('гэр');
	});

	it('forgets a pending call when cancelled, and runs one at once when flushed', () => {
		const fn = vi.fn();
		const d = debounce(fn, 150);
		d('a');
		d.cancel();
		vi.advanceTimersByTime(500);
		expect(fn).not.toHaveBeenCalled();
		d('b');
		d.flush();
		expect(fn).toHaveBeenCalledWith('b');
		d.flush();
		vi.advanceTimersByTime(500);
		expect(fn).toHaveBeenCalledTimes(1);
	});
});

/** A fetch whose answers the test hands out, in any order. */
function controlled() {
	const pending = new Map<string, { resolve: (v: string[]) => void; signal: AbortSignal }>();
	const fetch = (q: string, signal: AbortSignal) =>
		new Promise<string[]>((resolve) => pending.set(q, { resolve, signal }));
	return { pending, latest: new Latest(fetch) };
}

describe('Latest', () => {
	it('gives the answer to the one query asked', async () => {
		const { pending, latest } = controlled();
		const answer = latest.ask('гэр');
		pending.get('гэр')?.resolve(['гэр']);
		expect(await answer).toEqual(['гэр']);
	});

	it('aborts the query before, and drops its answer if it comes anyway', async () => {
		const { pending, latest } = controlled();
		const first = latest.ask('гэ');
		const second = latest.ask('гэр');
		expect(pending.get('гэ')?.signal.aborted).toBe(true);
		expect(pending.get('гэр')?.signal.aborted).toBe(false);
		// The newer answer first, then the stale one, as a slow network may have it.
		pending.get('гэр')?.resolve(['new']);
		pending.get('гэ')?.resolve(['old']);
		expect(await second).toEqual(['new']);
		expect(await first).toBeNull();
	});

	it('gives nothing for a failed or cancelled ask', async () => {
		const failing = new Latest<string[]>(() => Promise.reject(new Error('offline')));
		expect(await failing.ask('x')).toBeNull();
		const { pending, latest } = controlled();
		const asked = latest.ask('x');
		latest.cancel();
		expect(pending.get('x')?.signal.aborted).toBe(true);
		pending.get('x')?.resolve(['x']);
		expect(await asked).toBeNull();
	});
});

describe('the keys of the combobox', () => {
	const state = (over: Partial<ListState> = {}): ListState => ({
		open: true,
		active: 0,
		count: 3,
		...over
	});
	const press = (s: ListState, key: string, atEnd = true) => onKey(s, key, { atEnd });

	it('walk along the options with ↓ and ↑, no further than their ends', () => {
		expect(press(state(), 'ArrowDown')).toEqual({ do: 'move', state: state({ active: 1 }) });
		expect(press(state({ active: 2 }), 'ArrowDown')).toMatchObject({ state: { active: 2 } });
		expect(press(state({ active: 1 }), 'ArrowUp')).toMatchObject({ state: { active: 0 } });
		expect(press(state(), 'ArrowUp')).toMatchObject({ state: { active: 0 } });
		expect(press(state({ open: false, active: -1 }), 'ArrowDown')).toMatchObject({
			state: { open: true, active: 0 }
		});
	});

	it('walk them with → from the end of what is typed, and ← on the way back', () => {
		expect(press(state(), 'ArrowRight')).toMatchObject({ state: { active: 1 } });
		expect(press(state(), 'ArrowRight', false)).toEqual({ do: 'none' });
		expect(press(state({ active: 1 }), 'ArrowRight', false)).toMatchObject({
			state: { active: 2 }
		});
		expect(press(state({ active: 2 }), 'ArrowLeft')).toMatchObject({ state: { active: 1 } });
		expect(press(state(), 'ArrowLeft')).toEqual({ do: 'none' });
		expect(press(state({ open: false, active: -1 }), 'ArrowRight')).toEqual({ do: 'none' });
	});

	it('do nothing with no options', () => {
		for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'Enter']) {
			expect(press(state({ count: 0, open: false, active: -1 }), key)).toEqual({ do: 'none' });
		}
	});

	it('choose the marked option with Enter, or else let the form submit', () => {
		expect(press(state({ active: 1 }), 'Enter')).toEqual({
			do: 'choose',
			index: 1,
			state: state({ open: false, active: -1 })
		});
		expect(press(state({ active: -1 }), 'Enter')).toEqual({ do: 'none' });
		expect(press(state({ open: false, active: 1 }), 'Enter')).toEqual({ do: 'none' });
	});

	it('close the list with Escape, and empty the field with a second', () => {
		expect(press(state({ active: 2 }), 'Escape')).toEqual({
			do: 'close',
			state: state({ open: false, active: -1 })
		});
		expect(press(state({ open: false }), 'Escape')).toMatchObject({ do: 'clear' });
	});

	it('leave every other key to the field', () => {
		for (const key of ['a', 'Home', 'End', 'Tab', ' ']) {
			expect(press(state({ active: 1 }), key)).toEqual({ do: 'none' });
		}
	});

	it('open on new options only while the field has focus, the first one marked', () => {
		expect(withOptions(4, true)).toEqual({ open: true, active: 0, count: 4 });
		expect(withOptions(4, false)).toEqual({ open: false, active: 0, count: 4 });
		expect(withOptions(0, true)).toEqual({ open: false, active: -1, count: 0 });
		// Words that only come close: Enter searches, and → goes to the first of them.
		const close = withOptions(3, true, false);
		expect(close).toEqual({ open: true, active: -1, count: 3 });
		expect(onKey(close, 'Enter', { atEnd: true })).toEqual({ do: 'none' });
		expect(onKey(close, 'ArrowRight', { atEnd: true })).toMatchObject({ state: { active: 0 } });
	});
});
