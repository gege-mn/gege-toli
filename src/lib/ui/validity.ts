import { tick } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { m } from '#lib/paraglide/messages.js';
import { show } from './submit.ts';
import type { Message } from './words.ts';

type Control = HTMLInputElement | HTMLTextAreaElement;

/** What the browser finds wrong with a control, in the page's words. */
export const validityText = (control: Pick<Control, 'validity' | 'type'>): Message =>
	control.validity.valueMissing
		? m.ed_errRequired
		: control.type === 'email'
			? m.account_errorEmail
			: m.admin_errorInvalid;

/**
 * Says what keeps a form from being sent in the page's language: the browser's
 * own bubble speaks the browser's, and lies across the bichig site. The
 * message goes as soon as the control is changed.
 */
export const ownWords =
	(say: (text: Message | undefined) => void): Attachment<Control> =>
	(control) => {
		const invalid = (event: Event) => {
			event.preventDefault();
			say(validityText(control));
			// With its bubble stopped, the browser moves focus nowhere.
			if (control.form?.querySelector(':invalid:not(fieldset)') === control)
				void tick().then(() => show(control, control.closest('.field, .checkbox') ?? control));
		};
		const changed = () => say(undefined);
		control.addEventListener('invalid', invalid);
		control.addEventListener('input', changed);
		return () => {
			control.removeEventListener('invalid', invalid);
			control.removeEventListener('input', changed);
		};
	};
