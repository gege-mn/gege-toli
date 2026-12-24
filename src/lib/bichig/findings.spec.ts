import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { applyFixes, findings, fixChange, hasError } from './findings';

const nom = toScript('nom');
const un = toScript('un');
const brief = (s: string) => findings(s).map((f) => [f.rule, f.severity, f.start, f.end, f.fix]);

describe('findings', () => {
	it('finds nothing in a good word', () => {
		expect(findings(toScript('aγula-yin'))).toEqual([]);
		expect(findings(toScript('qar-a'))).toEqual([]);
		expect(findings('')).toEqual([]);
	});

	it('keeps the linter’s severity, message and fix', () => {
		const [f] = findings(toScript('aa'));
		expect(f).toMatchObject({ source: 'lint', rule: 'doubled-ae', severity: 'warning' });
		expect(f?.message).not.toBe('');
		expect(f?.fix).toBeUndefined();
	});

	it('takes the linter’s errors as errors', () => {
		const list = findings(nom + '\u180E');
		expect(brief(nom + '\u180E')).toEqual([['mvs-context', 'error', 3, 4, undefined]]);
		expect(hasError(list)).toBe(true);
	});

	it('raises a lint warning over a character the word list cannot hold', () => {
		expect(brief(nom + '\u202F' + un)).toEqual([['nnbsp-legacy', 'error', 3, 4, '\u180E']]);
	});

	it('adds what the linter does not see', () => {
		expect(brief(nom + ' ')).toEqual([['outside-script', 'error', 3, 4, '']]);
		expect(brief('ᠠb')).toEqual([['outside-script', 'error', 1, 2, undefined]]);
		expect(brief('ᠠ᠐')).toEqual([['no-romanization', 'error', 1, 2, undefined]]);
		expect(findings(nom + ' ')[0]?.cp).toBe(0x20);
	});

	it('takes one space between two words, and no other', () => {
		expect(findings(`${nom} ${nom}`)).toEqual([]);
		expect(brief(`${nom}  ${nom}`)).toEqual([['outside-script', 'error', 4, 5, '']]);
		expect(brief(` ${nom}`)).toEqual([['outside-script', 'error', 0, 1, '']]);
	});

	it('localizes the linter’s messages', () => {
		const en = findings(toScript('aa'), 'en')[0]?.message;
		const mn = findings(toScript('aa'), 'mn')[0]?.message;
		expect(mn).not.toBe(en);
	});

	it('counts offsets in code points', () => {
		const list = findings('\u{1F600}' + nom + '\u202F' + un);
		expect(list.map((f) => [f.rule, f.start])).toEqual([
			['outside-script', 0],
			['nnbsp-legacy', 4]
		]);
	});
});

describe('applyFixes', () => {
	it('applies one fix', () => {
		const text = nom + '\u202F' + un;
		const [f] = findings(text);
		expect(f && applyFixes(text, [f])).toBe(toScript('nom-un'));
		expect(f && fixChange(text, f)).toEqual({ from: '\u202F', to: '\u180E' });
	});

	it('applies every fix back to front, so offsets hold', () => {
		const text = ' ' + nom + '\u202F' + un + ' ';
		const fixed = applyFixes(text, findings(text));
		expect(fixed).toBe(toScript('nom-un'));
		expect(findings(fixed)).toEqual([]);
	});

	it('skips a fix that overlaps one already applied', () => {
		const text = toScript('abc');
		expect(
			applyFixes(text, [
				{ source: 'script', rule: 'x', severity: 'error', message: '', start: 0, end: 2, fix: 'X' },
				{ source: 'script', rule: 'x', severity: 'error', message: '', start: 1, end: 3, fix: 'Y' }
			])
		).toBe([...text][0] + 'Y');
	});
});
