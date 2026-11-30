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
		active: -1,
		count: 3,
		...over
	});
	const after = (s: ListState, ...keys: string[]) =>
		keys.reduce((cur, key) => {
			const r = onKey(cur, key);
			return 'state' in r ? r.state : cur;
		}, s);

	it('open the list with ↓ on the first option and with ↑ on the last', () => {
		expect(onKey(state({ open: false }), 'ArrowDown')).toEqual({
			do: 'move',
			state: state({ active: 0 })
		});
		expect(onKey(state({ open: false }), 'ArrowUp')).toEqual({
			do: 'move',
			state: state({ active: 2 })
		});
		// Alt+↓ opens it without choosing, Alt+↑ closes it.
		expect(onKey(state({ open: false }), 'ArrowDown', true)).toMatchObject({
			state: { open: true, active: -1 }
		});
		expect(onKey(state({ active: 1 }), 'ArrowUp', true)).toMatchObject({
			do: 'close',
			state: { open: false, active: -1 }
		});
	});

	it('walk the options round, through the field', () => {
		expect(after(state(), 'ArrowDown').active).toBe(0);
		expect(after(state(), 'ArrowDown', 'ArrowDown', 'ArrowDown').active).toBe(2);
		expect(after(state(), 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown').active).toBe(-1);
		expect(after(state(), 'ArrowUp').active).toBe(2);
		expect(after(state({ active: 0 }), 'ArrowUp').active).toBe(-1);
	});

	it('in a column, → and ← walk the options beside it, and ↓ ↑ stay in what is typed', () => {
		const press = (s: ListState, key: string, atEnd = true) => onKey(s, key, false, { atEnd });
		expect(press(state(), 'ArrowRight')).toMatchObject({ state: { active: 0 } });
		expect(press(state({ active: 0 }), 'ArrowRight')).toMatchObject({ state: { active: 1 } });
		expect(press(state({ active: 2 }), 'ArrowRight')).toMatchObject({ state: { active: -1 } });
		expect(press(state({ active: 0 }), 'ArrowLeft')).toMatchObject({ state: { active: -1 } });
		expect(press(state({ active: 1 }), 'ArrowDown')).toMatchObject({ state: { active: 2 } });
		expect(press(state({ active: 1 }), 'ArrowUp')).toMatchObject({ state: { active: 0 } });
		expect(press(state(), 'ArrowLeft')).toEqual({ do: 'none' });
		expect(press(state(), 'ArrowUp')).toEqual({ do: 'none' });
		expect(press(state(), 'ArrowDown', false)).toEqual({ do: 'none' });
		expect(press(state(), 'ArrowDown')).toMatchObject({ state: { active: 0 } });
		expect(press(state({ open: false }), 'ArrowRight')).toEqual({ do: 'none' });
		expect(press(state({ open: false }), 'ArrowDown')).toMatchObject({ state: { active: 0 } });
	});

	it('do nothing with no options', () => {
		for (const key of ['ArrowDown', 'ArrowUp', 'Enter']) {
			expect(onKey(state({ count: 0, open: false }), key)).toEqual({ do: 'none' });
		}
	});

	it('choose the option under the keyboard with Enter, or else let the form submit', () => {
		expect(onKey(state({ active: 1 }), 'Enter')).toEqual({
			do: 'choose',
			index: 1,
			state: state({ open: false, active: -1 })
		});
		expect(onKey(state({ active: -1 }), 'Enter')).toEqual({ do: 'none' });
		expect(onKey(state({ open: false, active: 1 }), 'Enter')).toEqual({ do: 'none' });
	});

	it('close the list with Escape, and empty the field with a second', () => {
		const once = onKey(state({ active: 2 }), 'Escape');
		expect(once).toEqual({ do: 'close', state: state({ open: false, active: -1 }) });
		expect(onKey(state({ open: false }), 'Escape')).toMatchObject({ do: 'clear' });
	});

	it('leave every other key to the field', () => {
		for (const key of ['a', 'Home', 'End', 'ArrowLeft', 'Tab', ' ']) {
			expect(onKey(state({ active: 1 }), key)).toEqual({ do: 'none' });
		}
	});

	it('open on new options only while the field has focus, with none chosen', () => {
		expect(withOptions(4, true)).toEqual({ open: true, active: -1, count: 4 });
		expect(withOptions(4, false)).toEqual({ open: false, active: -1, count: 4 });
		expect(withOptions(0, true)).toEqual({ open: false, active: -1, count: 0 });
	});
});
