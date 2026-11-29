// What the editorial domain says of a refusal, in English for logs and tests, as the page says it:
// in its own language, or not at all where the refusal's own message already says it.

import { m } from '#lib/paraglide/messages.js';
import { errorText, problemErrors } from '#lib/editorial/errors.ts';
import type { Message } from '#lib/ui/words.ts';

const PROBLEMS: [RegExp, Message | null][] = [
	// Said beside the field (Confirm).
	[/^reason is required/, null],
	[/^not your own changes/, m.admin_problemOwn],
	[/^not the changes of the owner/, m.admin_problemOwner],
	[/^the window ends before it starts/, m.admin_problemWindow],
	[/: narrow the window$/, m.admin_problemMany],
	[/about this person is (already )?open/, m.admin_problemOpen],
	[/is no longer an editor: cancel the request$/, m.admin_problemAsker],
	[/^not yet eligible/, m.admin_problemEligible],
	[/^at least one Cyrillic spelling/, m.ed_errEmptyPart],
	[/does not spell a word$/, m.ed_errUnreadable],
	[/^bad (kind|pos)$/, m.ed_errChoose]
];

/** The messages for a refusal's problems, each once. */
export function problemTexts(problems: readonly string[]): Message[] {
	const texts = problems.flatMap((problem) => {
		const own = PROBLEMS.find(([re]) => re.test(problem));
		if (own) return own[1] ?? [];
		return Object.entries(problemErrors([problem])).flatMap(([field, key]) =>
			field === 'form' ? [] : (errorText(key) ?? [])
		);
	});
	return [...new Set(texts)];
}
