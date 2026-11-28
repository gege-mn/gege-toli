/** What the home page offers to search for: a word in each way it can be typed. */
export const EXAMPLES = [
	{ q: 'гэр', script: 'cyrillic' },
	{ q: 'baatar', script: 'latin' },
	// mongγul, in the script.
	{ q: 'ᠮᠣᠩᠭᠤᠯ', script: 'bichig' },
	{ q: 'qaγan', script: 'latin' }
] as const satisfies readonly { q: string; script: 'cyrillic' | 'latin' | 'bichig' }[];

/** The field's hint: the same examples, one of each script. */
export const PLACEHOLDER = [EXAMPLES[0].q, EXAMPLES[1].q, EXAMPLES[2].q].join(' · ');

/** The hint where a field is too narrow for three: the Cyrillic and the script. */
export const SHORT_PLACEHOLDER = [EXAMPLES[0].q, EXAMPLES[2].q].join(' · ');
