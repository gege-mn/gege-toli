import {
	NAME_PART,
	NAME_PARTS,
	SCRIPTS,
	checkContributors,
	formatContributor,
	type Contributor,
	type Name,
	type NamePart,
	type Script
} from '../../contributors.ts';

export const NAME_PART_MAX = 40;

export type NameField = `${Script}.${NamePart}`;
export type FullName = NonNullable<Contributor['name']>;

export type NameError =
	| { code: 'missing' | 'script' | 'too-long'; field: NameField }
	| { code: 'father-or-family'; script: Script }
	| { code: 'parts-differ' }
	| { code: 'invalid' };

export type NameValues = Record<NameField, string>;

export type NameResult =
	| { ok: true; name: FullName; values: NameValues }
	| { ok: false; errors: NameError[]; values: NameValues };

export const NAME_FIELDS = SCRIPTS.flatMap((s) => NAME_PARTS.map((p) => `${s}.${p}` as const));

// Zero-width spaces and byte-order marks come along with pasted text.
const STRAY = /[\u200B\uFEFF]/g;
const HYPHENS = /[\u2010\u2011]/g;

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

/** One part as typed, in the form the contributors file keeps it. */
export function normalizePart(script: Script, raw: unknown): string {
	if (typeof raw !== 'string') return '';
	let text = raw.normalize('NFC').replace(STRAY, '').trim().replace(/\s+/g, ' ');
	if (script === 'bichig') return text;
	text = text.replace(HYPHENS, '-').replace(/ ?- ?/g, '-');
	return text
		.split(/([ -])/)
		.map((piece) => (piece === ' ' || piece === '-' ? piece : capitalize(piece)))
		.join('');
}

const read = (input: FormData | Record<string, unknown>, field: NameField): unknown =>
	input instanceof FormData ? input.get(field) : input[field];

/**
 * Reads a name from the setup or account form (fields `bichig.given`,
 * `cyrillic.father` and so on). Bichig is required; Cyrillic and Latin are
 * optional, but each one given has the same parts as the bichig.
 */
export function readName(input: FormData | Record<string, unknown>): NameResult {
	const values = Object.fromEntries(
		NAME_FIELDS.map((f) => [f, normalizePart(f.split('.')[0] as Script, read(input, f))])
	) as NameValues;
	const errors: NameError[] = [];
	const name: Partial<Record<Script, Name>> = {};

	for (const script of SCRIPTS) {
		const parts = NAME_PARTS.filter((p) => values[`${script}.${p}`] !== '');
		if (script !== 'bichig' && parts.length === 0) continue;
		const out: Record<string, string> = {};
		for (const part of parts) {
			const field: NameField = `${script}.${part}`;
			const value = values[field];
			if (value.length > NAME_PART_MAX) errors.push({ code: 'too-long', field });
			else if (!NAME_PART[script].test(value)) errors.push({ code: 'script', field });
			out[part] = value;
		}
		if (!parts.includes('given')) errors.push({ code: 'missing', field: `${script}.given` });
		if (!parts.includes('father') && !parts.includes('family')) {
			errors.push({ code: 'father-or-family', script });
		}
		name[script] = out as Name;
	}

	const shapes = SCRIPTS.filter((s) => name[s]).map((s) => Object.keys(name[s]!).join());
	if (new Set(shapes).size > 1) errors.push({ code: 'parts-differ' });
	if (errors.length > 0) return { ok: false, errors, values };

	const full = name as FullName;
	if (checkContributors(formatContributor({ id: 1, name: full }) + '\n').problems.length > 0) {
		return { ok: false, errors: [{ code: 'invalid' }], values };
	}
	return { ok: true, name: full, values };
}

/** The form's values for a stored name, to fill the account page. */
export function nameValues(name: FullName | null): NameValues {
	return Object.fromEntries(
		NAME_FIELDS.map((f) => {
			const [script, part] = f.split('.') as [Script, NamePart];
			return [f, name?.[script]?.[part] ?? ''];
		})
	) as NameValues;
}
