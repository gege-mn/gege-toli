import { escapeInvisibles, hasRawInvisible } from './words.ts';

export const SCRIPTS = ['bichig', 'cyrillic', 'latin'] as const;
export const NAME_PARTS = ['given', 'middle', 'father', 'family'] as const;

export type Script = (typeof SCRIPTS)[number];
export type NamePart = (typeof NAME_PARTS)[number];
/** The parts asked for as one signs up; the others are added from the account page. */
export const SETUP_PARTS = ['given', 'father'] as const satisfies readonly NamePart[];
export type Name = { given: string } & Partial<Record<Exclude<NamePart, 'given'>, string>>;

export interface Contributor {
	id: number;
	/** Absent for someone who chose to be shown by their number only. */
	name?: { bichig: Name } & Partial<Record<Exclude<Script, 'bichig'>, Name>>;
}

/** One name part, as it must be written in each script. */
export const NAME_PART: Readonly<Record<Script, RegExp>> = {
	bichig: /^[\u1820-\u18AF][\u1800-\u18AF]*$/u,
	cyrillic: /^[А-ЯЁӨҮ][а-яёөү]*(?:-[А-ЯЁӨҮ][а-яёөү]*)*$/u,
	latin: /^\p{Lu}[\p{Ll}'’]*(?:[- ]\p{Lu}[\p{Ll}'’]*)*$/u
};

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

export const formatContributor = (c: Contributor) => escapeInvisibles(JSON.stringify(c));

/** A name written out in one script: given, middle, father's, family. */
export const fullName = (name: Name) =>
	NAME_PARTS.map((p) => name[p])
		.filter(Boolean)
		.join(' ');

function nameProblems(script: Script, value: unknown): string[] {
	if (typeof value !== 'object' || value === null) return [`${script} name is missing`];
	const name = value as Record<string, unknown>;
	const keys = Object.keys(name);
	const out: string[] = [];
	if (keys.join() !== NAME_PARTS.filter((p) => p in name).join()) {
		out.push(`${script} name parts must be ${NAME_PARTS.join(', ')}, in that order`);
	}
	if (!('given' in name)) out.push(`${script} name has no given name`);
	if (!('father' in name) && !('family' in name)) {
		out.push(`${script} name needs a father's name or a family name`);
	}
	for (const key of keys) {
		const part = name[key];
		if (typeof part !== 'string' || !NAME_PART[script].test(part)) {
			out.push(`${script} ${key} name is not written in ${script}`);
		}
	}
	return out;
}

/** Problems in data/contributors.jsonl, and the contributor numbers it defines. */
export function checkContributors(text: string): { problems: string[]; ids: Set<number> } {
	const problems: string[] = [];
	const ids = new Set<number>();
	const at = (n: number, msg: string) => problems.push(`contributors.jsonl:${n}: ${msg}`);
	if (text.includes('\r')) problems.push('contributors.jsonl: CR line endings');
	if (!text.endsWith('\n') || text.endsWith('\n\n')) {
		problems.push('contributors.jsonl: must end in one newline');
	}
	if (hasRawInvisible(text)) problems.push('contributors.jsonl: raw invisible character');

	text
		.replace(/\n$/, '')
		.split('\n')
		.forEach((line, i) => {
			const n = i + 1;
			let value: unknown;
			try {
				value = JSON.parse(line);
			} catch {
				return at(n, 'not JSON');
			}
			const c = value as Contributor;
			const keys = Object.keys(c ?? {}).join();
			if (keys !== 'id,name' && keys !== 'id') return at(n, 'must be { id, name } or { id }');
			if (c.id !== n) at(n, `id must be ${n}: numbers run from 1, one per line`);
			ids.add(c.id);
			if (c.name === undefined) {
				if (line !== formatContributor(c)) at(n, 'not in canonical form');
				return;
			}
			const scripts = SCRIPTS.filter((s) => s in (c.name ?? {}));
			if (!scripts.includes('bichig') || Object.keys(c.name).join() !== scripts.join()) {
				return at(n, `name is bichig, then optionally cyrillic and latin, in that order`);
			}
			const name = c.name;
			for (const script of scripts) nameProblems(script, name[script]).forEach((p) => at(n, p));
			const parts = scripts.map((s) => Object.keys(name[s] ?? {}).join());
			if (new Set(parts).size > 1) at(n, 'every script must give the same name parts');
			if (line !== formatContributor(c)) at(n, 'not in canonical form');
		});
	return { problems, ids };
}
