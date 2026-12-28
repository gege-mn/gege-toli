import { tick } from 'svelte';
import { applyAction, type SubmitFunction } from '$app/forms';
import { refreshAll } from '$app/navigation';

// What comes of a form, put in front of the person: the first wrong field, or the
// notice of what was done, in the window and focused, and no second sending by a
// second press. In a long form it may be screens away, where nothing but this brings it.

const RESULT = '[data-result]';
const WRONG = '[aria-invalid="true"], [data-wrong]';
// A field that is written in two ways keeps the one not in use off the keyboard's path.
const TYPED = ':is(input[type="text"], textarea, select):not([tabindex="-1"])';
const FOCUSABLE =
	'input:not([type="hidden"]), textarea, select, button, a[href], [tabindex]:not([tabindex="-1"])';

/** Whether all of it is seen, and nothing lies over it. */
function inSight(element: Element): boolean {
	const r = element.getBoundingClientRect();
	if (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) return false;
	const inset = 4;
	const points = [
		[r.left + inset, r.top + inset],
		[r.right - inset, r.top + inset],
		[r.left + inset, r.bottom - inset],
		[r.right - inset, r.bottom - inset],
		[(r.left + r.right) / 2, (r.top + r.bottom) / 2]
	];
	return points.every(([x, y]) => {
		const on = document.elementFromPoint(x, y);
		return on !== null && (element.contains(on) || on.contains(element));
	});
}

/** Brings an element into the window and focuses it. */
export function show(element: HTMLElement, around: Element = element) {
	if (!inSight(around)) {
		const r = around.getBoundingClientRect();
		around.scrollIntoView({
			block: r.height < innerHeight * 0.6 ? 'center' : 'start',
			inline: r.width < innerWidth * 0.6 ? 'center' : 'start',
			behavior: 'instant'
		});
	}
	// What is read and not used wears no ring.
	if (!element.matches(FOCUSABLE)) {
		element.tabIndex = -1;
		element.style.outline = 'none';
	}
	element.focus({ preventScroll: true });
}

function showWrong(within: Element): boolean {
	const wrong = within.querySelector<HTMLElement>(WRONG);
	if (!wrong) return false;
	for (let d = wrong.closest('details'); d; d = d.parentElement!.closest('details')) d.open = true;
	const control = wrong.matches(FOCUSABLE)
		? wrong
		: (wrong.querySelector<HTMLElement>(TYPED) ??
			wrong.querySelector<HTMLElement>(FOCUSABLE) ??
			wrong);
	show(control, control.closest('.field, .checkbox') ?? control);
	return true;
}

function showResult(within: Element, which = RESULT): boolean {
	const result = within.querySelector<HTMLElement>(which);
	if (result) show(result);
	return result !== null;
}

const page = () => document.getElementById('main')!;

/**
 * Shows what came of `form`: the first wrong field unless it is `done`, else the notice
 * of it, in the form, its part of the page or anywhere on the page; else its heading.
 */
export async function land(form?: HTMLFormElement, done = false) {
	await tick();
	const parts = [form, form?.closest('section, article'), page()].filter(
		(part) => !!part?.isConnected
	) as Element[];
	for (const part of parts) if ((!done && showWrong(part)) || showResult(part)) return;
	const heading = page().querySelector<HTMLElement>('h1');
	if (heading) show(heading);
}

/** Shows what a page loaded whole came with: its action's answer, or the notice of what was done. */
export async function landOnArrival(answer: 'failed' | 'done' | null) {
	await document.fonts.ready;
	if (answer) await land(undefined, answer === 'done');
	else showResult(page(), '[data-result="success"]');
}

const sending = new WeakSet<HTMLFormElement>();

/**
 * Lets no form be sent again while it is being sent, whether the page sends it
 * (`sent` below) or the browser does. Returns what stops it.
 */
export function guardSubmits(): () => void {
	const again = (event: SubmitEvent) => {
		if (!sending.has(event.target as HTMLFormElement)) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	const native = (event: SubmitEvent) => {
		const form = event.target as HTMLFormElement;
		if (event.defaultPrevented || form.method !== 'post') return;
		sending.add(form);
		// A page the browser keeps (Back, or a load that was stopped) can send again.
		setTimeout(() => sending.delete(form), 10_000);
	};
	document.addEventListener('submit', again, { capture: true });
	window.addEventListener('submit', native);
	return () => {
		document.removeEventListener('submit', again, { capture: true });
		window.removeEventListener('submit', native);
	};
}

type Input = Parameters<SubmitFunction>[0];
type Ending = Parameters<Exclude<Awaited<ReturnType<SubmitFunction>>, void>>[0];

type Options = {
	/** Before it is sent; `false` keeps it from being sent. */
	before?: (input: Input) => boolean | void;
	/** Once its answer is in the page, before it is shown. */
	after?: (ending: Ending) => unknown;
	/** What shows that it was done, where no notice says so: the comment just posted. */
	to?: (ending: Ending & { submitter: HTMLElement | null }) => HTMLElement | null | undefined;
	/** What was typed stays in the fields after it is done (a setting). */
	keep?: boolean;
};

/**
 * For `use:enhance`: sends a form in place. Refused, it keeps what was typed and shows
 * the first wrong field; done, it clears the form and shows what was done. An answer
 * that is the page itself again leaves the page where it stands.
 */
export const sent =
	({ before, after, to, keep = false }: Options = {}): SubmitFunction =>
	(input) => {
		const { formElement: form, submitter } = input;
		if (before?.(input) === false) {
			input.cancel();
			void land(form);
			return;
		}
		sending.add(form);
		submitter?.setAttribute('aria-busy', 'true');
		return async (ending) => {
			const { result, update } = ending;
			const next = result.type === 'redirect' ? new URL(result.location, location.href) : null;
			try {
				if (next?.pathname === location.pathname && ['', location.search].includes(next.search)) {
					await refreshAll();
					await applyAction({ type: 'success', status: 200, location: location.href });
				} else await update({ reset: false });
			} finally {
				sending.delete(form);
				submitter?.removeAttribute('aria-busy');
			}
			await after?.(ending);
			if (result.type === 'error') return;
			const done = result.type !== 'failure';
			if (done && !keep && form.isConnected) HTMLFormElement.prototype.reset.call(form);
			await tick();
			const target = done ? to?.({ ...ending, submitter }) : null;
			if (target) show(target);
			else await land(form, done);
		};
	};
