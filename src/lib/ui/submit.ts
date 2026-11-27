import { tick } from 'svelte';

/**
 * After a form comes back with a problem: move focus to the first field marked
 * invalid, so its error (tied to it by `aria-describedby`) is read out. With
 * none, focus stays where it was, on the button, and an error notice
 * announces itself (`role="alert"`).
 */
export async function focusProblem(form: HTMLFormElement) {
	await tick();
	form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
