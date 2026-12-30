// The form of a meaning as the browser holds it and as a post carries it, shared by the page (for
// what changes, as it is typed) and the server (which reads the post). Every field is always
// posted, under a name that says which sense and phrase it is of: what a form does not show, it
// cannot lose.

import { judgeSenses, TAGS, type Phrase, type Sense } from '../definitions.ts';
import type { ErrorKey } from './errors.ts';
import { oneLine } from './form.ts';

export interface PhraseForm {
	text: string;
	meaning: string;
	/** One to a line. */
	examples: string;
}

export interface SenseForm {
	text: string;
	tags: string[];
	/** One to a line. */
	examples: string;
	phrases: PhraseForm[];
}

export const emptyPhrase = (): PhraseForm => ({ text: '', meaning: '', examples: '' });
export const emptySense = (): SenseForm => ({ text: '', tags: [], examples: '', phrases: [] });

export const senseForms = (senses: readonly Sense[]): SenseForm[] =>
	senses.map(({ text, tags = [], examples = [], phrases = [] }) => ({
		text,
		tags: [...tags],
		examples: examples.join('\n'),
		phrases: phrases.map((phrase) => ({
			text: phrase.text,
			meaning: phrase.meaning ?? '',
			examples: (phrase.examples ?? []).join('\n')
		}))
	}));

/** The kinds to choose from in a sense, its own first: they are posted in this order. */
export const kindsFor = (sense: Pick<SenseForm, 'tags'>): string[] => [
	...new Set([...sense.tags, ...TAGS])
];

/** What is typed in the field of this name. */
export function valueIn(senses: readonly SenseForm[], field: string): string {
	const [, s, p, ofPhrase, ofSense] = FIELD.exec(field) ?? [];
	const sense = senses.find((_, i) => i === Number(s));
	if (!sense) return '';
	if (p === undefined) {
		return ofSense === 'tag' ? sense.tags.join() : sense[ofSense as 'text' | 'examples'];
	}
	return sense.phrases.find((_, i) => i === Number(p))?.[ofPhrase as keyof PhraseForm] ?? '';
}

type Part = 'text' | 'tag' | 'examples' | 'meaning';

/** The name a field posts under, by the place of its sense and of its phrase. */
export const fieldOf = (part: Part, sense: number, phrase?: number) =>
	`s${sense}-${phrase === undefined ? '' : `p${phrase}-`}${part}`;

const FIELD = /^s(\d{1,3})-(?:p(\d{1,3})-(text|meaning|examples)|(text|tag|examples))$/;

const inOrder = <T>(rows: ReadonlyMap<number, T>): T[] =>
	[...rows].sort(([a], [b]) => a - b).map(([, row]) => row);

export function readSenses(post: FormData): SenseForm[] {
	const senses = new Map<number, { sense: SenseForm; phrases: Map<number, PhraseForm> }>();
	for (const [name, value] of post) {
		const [, s, p, ofPhrase, ofSense] = FIELD.exec(name) ?? [];
		if (s === undefined || typeof value !== 'string') continue;
		const at = senses.get(Number(s)) ?? {
			sense: emptySense(),
			phrases: new Map<number, PhraseForm>()
		};
		senses.set(Number(s), at);
		if (p !== undefined) {
			const phrase = at.phrases.get(Number(p)) ?? emptyPhrase();
			at.phrases.set(Number(p), phrase);
			phrase[ofPhrase as keyof PhraseForm] = value.replaceAll('\r\n', '\n');
		} else if (ofSense === 'tag') at.sense.tags.push(value);
		else at.sense[ofSense as 'text' | 'examples'] = value.replaceAll('\r\n', '\n');
	}
	return inOrder(senses).map(({ sense, phrases }) => ({ ...sense, phrases: inOrder(phrases) }));
}

/** Typed or pasted text as a definition keeps it: on one line, without what does not show. */
const clean = (text: string) => oneLine(text.replace(/\p{Cf}|(?!\s)\p{Cc}/gu, '')).normalize('NFC');
const listed = (text: string) =>
	text
		.split(/[\n\u2028\u2029]/u)
		.map(clean)
		.filter((line) => line !== '');

const phraseFrom = (form: PhraseForm): Phrase => {
	const [meaning, examples] = [clean(form.meaning), listed(form.examples)];
	return {
		text: clean(form.text),
		...(meaning !== '' && { meaning }),
		...(examples.length > 0 && { examples })
	};
};

const senseFrom = (form: SenseForm): Sense => {
	const examples = listed(form.examples);
	const phrases = form.phrases.filter((phrase) => !isBlank(phrase)).map(phraseFrom);
	return {
		text: clean(form.text),
		...(form.tags.length > 0 && { tags: [...form.tags] }),
		...(examples.length > 0 && { examples }),
		...(phrases.length > 0 && { phrases })
	};
};

/** Whether nothing at all is written in it. */
const isBlank = (form: PhraseForm | SenseForm): boolean =>
	Object.values(form).every((field: string | string[] | PhraseForm[]) =>
		typeof field === 'string'
			? clean(field) === ''
			: field.every((one) => typeof one !== 'string' && isBlank(one))
	);

/** The senses the form makes. What was left wholly empty is none. */
export const sensesFrom = (forms: readonly SenseForm[]): Sense[] =>
	forms.filter((form) => !isBlank(form)).map(senseFrom);

/** The place in the form of the `i`th of the senses it makes. */
export const placeOf = (forms: readonly SenseForm[], i: number): number =>
	forms.flatMap((form, place) => (isBlank(form) ? [] : [place]))[i] ?? 0;

/** What is wrong, by the name of its field; `form`, of all of it. */
export type MeaningErrors = Partial<Record<string, ErrorKey>>;

/** Why the domain would refuse this, by the part of it that is judged alone. */
function wrongIn(sense: Partial<Sense>): ErrorKey | undefined {
	const { over, wrong } = judgeSenses([{ text: 'а', ...sense }]);
	return over.length > 0 ? 'long' : wrong.length > 0 ? 'inCyrillic' : undefined;
}

/**
 * The senses that are only their phrases and were so before: as many as there were, those with the
 * same phrases first.
 */
function stillBare(forms: readonly SenseForm[], before: readonly Sense[]): Set<SenseForm> {
	const had = before.filter(({ text }) => text === '');
	const known = new Set(had.flatMap(({ phrases = [] }) => phrases.map(({ text }) => text)));
	const kept = ({ phrases }: SenseForm) =>
		phrases.filter(({ text }) => known.has(clean(text))).length;
	const bare = forms.filter(
		({ text, phrases }) => clean(text) === '' && phrases.some((phrase) => !isBlank(phrase))
	);
	return new Set(bare.sort((a, b) => kept(b) - kept(a)).slice(0, had.length));
}

/** What is wrong in the form of a definition that said `before`. */
export function errorsIn(
	forms: readonly SenseForm[],
	before: readonly Sense[] = []
): MeaningErrors {
	const errors: MeaningErrors = {};
	const bare = stillBare(forms, before);
	const say = (field: string, key: ErrorKey | undefined) => {
		if (key) errors[field] ??= key;
	};
	forms.forEach((form, s) => {
		if (isBlank(form)) return;
		const { text, tags, examples } = senseFrom(form);
		if (text !== '') say(fieldOf('text', s), wrongIn({ text }));
		else if (!bare.has(form)) say(fieldOf('text', s), 'required');
		const known = tags?.every((tag) => (TAGS as readonly string[]).includes(tag)) ?? true;
		say(fieldOf('tag', s), known ? wrongIn({ tags }) && 'long' : 'choose');
		say(fieldOf('examples', s), wrongIn({ examples }));
		form.phrases.forEach((row, p) => {
			if (isBlank(row)) return;
			const phrase = phraseFrom(row);
			const field = (part: Part) => fieldOf(part, s, p);
			if (phrase.text === '') say(field('text'), 'required');
			else say(field('text'), wrongIn({ phrases: [{ text: phrase.text }] }));
			const with_ = (rest: Omit<Phrase, 'text'>) => wrongIn({ phrases: [{ text: 'а', ...rest }] });
			if (phrase.meaning) say(field('meaning'), with_({ meaning: phrase.meaning }));
			if (phrase.examples) say(field('examples'), with_({ examples: phrase.examples }));
		});
	});
	const senses = sensesFrom(forms);
	if (senses.length === 0) say(fieldOf('text', 0), 'required');
	if (Object.keys(errors).length === 0 && judgeSenses(senses).over.length > 0) errors.form = 'long';
	return errors;
}

/** What a button of the form asks to be done with its rows, as the button posts it. */
export type Order =
	| 'sense-add'
	| `sense-${'up' | 'down' | 'out'}-${number}`
	| `phrase-add-${number}`
	| `phrase-out-${number}-${number}`;

/**
 * Adds a sense or a phrase, moves a sense or takes one out, in place; one sense is always left.
 * Returns the field to go on from.
 */
export function arrange(senses: SenseForm[], order: string): string {
	const [what, how, ...places] = order.split('-');
	const [s = senses.length, p = 0] = places.map(Number);
	const sense = senses.at(s);
	if (order === 'sense-add') senses.push(emptySense());
	else if (!sense) return fieldOf('text', 0);
	else if (what === 'phrase') {
		if (how === 'add') return fieldOf('text', s, sense.phrases.push(emptyPhrase()) - 1);
		sense.phrases.splice(p, 1);
		const left = Math.min(p, sense.phrases.length - 1);
		return left < 0 ? fieldOf('text', s) : fieldOf('text', s, left);
	} else if (how === 'out') {
		if (senses.length > 1) senses.splice(s, 1);
		return fieldOf('text', Math.min(s, senses.length - 1));
	} else {
		const to = how === 'up' ? s - 1 : s + 1;
		if (!senses[to]) return fieldOf('text', s);
		[senses[s], senses[to]] = [senses[to], senses[s]];
		return fieldOf('text', to);
	}
	return fieldOf('text', s);
}

/** The field a button of the form leads to, for a page that is loaded anew by it. */
export const landing = (senses: readonly SenseForm[], order: Order): string =>
	arrange(
		senses.map((sense) => ({ ...sense, phrases: [...sense.phrases] })),
		order
	);
