export const TEXT_LOCALES = ['mn-MN', 'en'] as const;
export type TextLocale = (typeof TEXT_LOCALES)[number];

export interface Page {
	title: string;
	/** One sentence, for the page's meta description. */
	description: string;
	/** When the text last changed in substance, YYYY-MM-DD. */
	updated: string;
	/** Markdown, without the title. Placeholders in braces: `{words}`. */
	body: string;
}
