import { lint, localize, type Locale, type Severity } from '@gege-mn/gege-linter';
import { romanizable, romanize } from './roman';

export type FindingRule = 'outside-script' | 'no-romanization';

export type Finding = {
	/** `lint` findings carry the linter's message; `script` ones are worded by the caller. */
	source: 'lint' | 'script';
	/** The linter's rule name, or a FindingRule. */
	rule: string;
	code?: string;
	severity: Severity;
	message: string;
	/** Code-point offsets into the script. */
	start: number;
	end: number;
	/** The replacement for [start, end) when the fix is mechanical; '' removes. */
	fix?: string;
	/** For a script finding: the code point it is about. */
	cp?: number;
};

const SCRIPT_BLOCK = (cp: number) => cp >= 0x1800 && cp <= 0x18af;
// Removing these from a spelling never changes a letter.
const REMOVABLE = /[\p{Z}\p{Cf}\t\n\r]/u;
/** A plain space keeps the words of a phrase apart: the first of any between two of them. */
const partsWords = (chars: readonly string[], i: number) =>
	chars[i] === ' ' && i > 0 && chars[i - 1] !== ' ' && chars.slice(i).some((ch) => ch !== ' ');

/**
 * What stands between `script` and a dictionary spelling: the linter's
 * findings, and every code point the word list cannot hold (outside
 * U+1800–18AF, but for the space between two words, or without a
 * romanization). A lint finding over such a code point is raised to an error,
 * since the value cannot be stored until it is fixed.
 */
export function findings(script: string, locale: Locale = 'en'): Finding[] {
	const chars = [...script];
	const blocked = new Map<number, FindingRule>();
	chars.forEach((ch, i) => {
		const cp = ch.codePointAt(0) ?? 0;
		if (partsWords(chars, i)) return;
		if (!SCRIPT_BLOCK(cp)) blocked.set(i, 'outside-script');
		else if (!romanizable(ch)) blocked.set(i, 'no-romanization');
	});

	const out: Finding[] = lint(script).map((d) => {
		let severity = d.severity;
		for (let i = d.start; i < d.end; i++) {
			if (blocked.delete(i)) severity = 'error';
		}
		return {
			source: 'lint',
			rule: d.rule,
			code: d.code,
			severity,
			message: localize(d, locale),
			start: d.start,
			end: d.end,
			fix: d.fix
		};
	});

	for (const [i, rule] of blocked) {
		const ch = chars[i] ?? '';
		out.push({
			source: 'script',
			rule,
			severity: 'error',
			message: '',
			start: i,
			end: i + 1,
			fix: rule === 'outside-script' && REMOVABLE.test(ch) ? '' : undefined,
			cp: ch.codePointAt(0)
		});
	}

	if (script !== '' && !out.some((f) => f.severity === 'error') && romanize(script) === null) {
		out.push({
			source: 'script',
			rule: 'no-romanization',
			severity: 'error',
			message: '',
			start: 0,
			end: chars.length
		});
	}
	return out.sort((a, b) => a.start - b.start || a.end - b.end);
}

export const hasError = (list: readonly Finding[]) => list.some((f) => f.severity === 'error');

/** `script` with each fix applied, back to front; a fix overlapping one already applied is skipped. */
export function applyFixes(script: string, list: readonly Finding[]): string {
	const chars = [...script];
	let limit = Infinity;
	const fixable = list
		.filter((f) => f.fix !== undefined)
		.sort((a, b) => b.start - a.start || b.end - a.end);
	for (const f of fixable) {
		if (f.end > limit || f.start < 0 || f.end > chars.length) continue;
		chars.splice(f.start, f.end - f.start, ...(f.fix ?? ''));
		limit = f.start;
	}
	return chars.join('');
}

/** The code points a fix takes out and puts in. */
export function fixChange(script: string, f: Finding) {
	return { from: [...script].slice(f.start, f.end).join(''), to: f.fix ?? '' };
}
