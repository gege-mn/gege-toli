import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { formatChange, versionText, type DefinitionVersion } from '../definitions.ts';
import { chain, type Draft } from '../server/export/chain.test-helper';
import { renderEvents } from '../server/export/events';
import { checkChanges } from './changes.ts';
import { checkEventFiles } from './check.ts';

const refs = { contributors: new Set([1, 2]), words: new Set([10, 11]) };
const sha256 = (v: DefinitionVersion) => createHash('sha256').update(versionText(v)).digest('hex');
const version = (over: Partial<DefinitionVersion> = {}): DefinitionVersion => ({
	n: 7,
	version: 2,
	writers: [2],
	words: [10, 11],
	cyrillic: ['уул'],
	senses: [{ text: 'өндөр газар' }],
	...over
});
const event = (type: string, v: DefinitionVersion): Draft => ({
	type,
	word_id: v.words[0],
	data: { n: v.n, version: v.version, sha256: sha256(v) }
});

const EDIT = version();
const ADD = version({ n: 100_001, version: 1, words: [10], cyrillic: ['Уул'], homonym: 2 });
const REMOVE = version({ version: 3, senses: [] });
const BACK = version({ version: 4, writers: [] });
const MADE = [EDIT, ADD, REMOVE, BACK];
const TYPES = ['definition.edit', 'definition.add', 'definition.remove', 'definition.edit'];
const file = (...lines: string[]) => lines.map((line) => line + '\n').join('');
const LINES = MADE.map((v, i) => formatChange(i + 1, v));

const logOf = async (drafts: Draft[]) => checkEventFiles(renderEvents(await chain(drafts)), refs);
const log = await logOf(MADE.map((v, i) => event(TYPES[i], v)));
const check = (text: string | null) => checkChanges(text, { ...refs, events: log.definitions });

describe('checkChanges', () => {
	it('takes a file whose lines are what the events made, and none where there are no events', () => {
		expect(log.problems).toEqual([]);
		expect(check(file(...LINES))).toEqual([]);
		expect(checkChanges(null, { ...refs, events: [] })).toEqual([]);
	});

	it('finds a changed text by the hash in its event', () => {
		const [first, ...rest] = LINES;
		expect(check(file(first.replace('өндөр', 'намхан'), ...rest))).toEqual([
			'changes.jsonl:1: its text is not what event 1 has the hash of'
		]);
		expect(check(file(first.replace('"writers":[2]', '"writers":[1]'), ...rest))).toEqual([
			'changes.jsonl:1: its text is not what event 1 has the hash of'
		]);
	});

	it('finds an event without its line, a missing file, and a line without its event', () => {
		expect(check(file(...LINES.slice(0, 3)))).toEqual([
			'changes.jsonl: has no version 4 of definition 7, which event 4 made'
		]);
		expect(check(null)).toHaveLength(4);
		expect(checkChanges(file(LINES[0]), { ...refs, events: [] })).toEqual([
			'changes.jsonl:1: event 1 is of no definition'
		]);
	});

	it('wants the events in order and each version after the one before it', () => {
		const [edit, add, remove, back] = LINES;
		expect(check(file(add, edit, remove, back))).toEqual([
			'changes.jsonl:2: event 1 does not follow 2'
		]);
		const skipped = version({ version: 3 });
		const alone = { id: 1, type: 'definition.edit', n: 7, version: 3, sha256: sha256(skipped) };
		expect(checkChanges(file(formatChange(1, skipped)), { ...refs, events: [alone] })).toEqual([
			'changes.jsonl:1: version 3 of definition 7 does not follow version 1'
		]);
		expect(check(file(formatChange(1, version({ version: 3 })), add, remove, back))[1]).toBe(
			'changes.jsonl:1: event 1 made version 2 of definition 7, not version 3 of 7'
		);
	});

	it('wants the licence of its number, a number of the set or of one written here, and known people and entries', () => {
		const alone = (v: DefinitionVersion, edit = (line: string) => line) =>
			checkChanges(file(edit(formatChange(1, v))), refs);
		expect(alone(EDIT)).toEqual([]);
		expect(alone(EDIT, (l) => l.replace('CC-BY-NC-SA-3.0', 'CC-BY-4.0'))).toEqual([
			'changes.jsonl:1: is under CC-BY-NC-SA-3.0, not CC-BY-4.0'
		]);
		expect(alone(version({ n: 30_902 }))).toEqual([
			'changes.jsonl:1: 30902 is no number of the set, nor of one written here'
		]);
		expect(alone(version({ writers: [2, 3] }))).toEqual([
			'changes.jsonl:1: writer 3 is not in contributors.jsonl'
		]);
		expect(alone(version({ words: [10, 12] }))).toEqual([
			'changes.jsonl:1: word 12 is not in data/words'
		]);
		expect(alone(version({ words: [11, 10], writers: [2, 2] }))).toEqual([
			'changes.jsonl:1: writers must be each once',
			'changes.jsonl:1: words must be ascending, each once'
		]);
		expect(alone(version({ writers: [], senses: [] }))).toEqual([]);
		for (const senses of [ADD.senses, []])
			expect(alone({ ...ADD, writers: [], senses })).toEqual(['changes.jsonl:1: names no writer']);
		expect(alone({ ...ADD, writers: [], words: [] })).toEqual([
			'changes.jsonl:1: is of no entry',
			'changes.jsonl:1: names no writer'
		]);
	});

	it('wants the canonical form, invisibles escaped', () => {
		const joined = version({ senses: [{ text: 'уул\u200Dнууд' }] });
		const line = formatChange(1, joined);
		expect(line).toContain('уул\\u200Dнууд');
		expect(checkChanges(file(line), refs)).toEqual([]);
		for (const wrong of [
			JSON.stringify(JSON.parse(line)),
			line.replace('"senses":', '"senses": '),
			line.replace(/,"licence":"[^"]*"/, ''),
			line.replace(/}$/, ',"note":"x"}'),
			line.replace(/("event":1),("n":7)/, '$2,$1'),
			line.replace('"text"', '"words"'),
			'x'
		])
			expect(checkChanges(file(wrong), refs), wrong).toHaveLength(1);
		const ends = 'changes.jsonl: must be lines, each ended by one newline';
		expect(checkChanges(line, refs)).toEqual([ends]);
		expect(checkChanges(line + '\n\n', refs)).toEqual([ends, 'changes.jsonl:2: not JSON']);
		expect(checkChanges('', refs)).toEqual([ends, 'changes.jsonl:1: not JSON']);
	});
});

describe('events of definitions', () => {
	const said = async (draft: Draft) =>
		(await logOf([draft])).problems.map((p) => p.replace(/^\S+ /, ''));
	const data = { n: 7, version: 2, sha256: sha256(EDIT) };

	it('say the number, the version and the hash, and nothing else', async () => {
		const of = (type: string, over: object, word_id: number | null = 10) =>
			said({ type, word_id, data: { ...data, ...over } });
		expect(await of('definition.edit', {})).toEqual([]);
		expect(await of('definition.edit', { senses: [{ text: 'уул' }] })).toEqual([
			'data.senses is not for the log: it may be text'
		]);
		expect(await of('definition.remove', {}, null)).toEqual(['definition.remove without word']);
		expect(await of('definition.edit', { n: 30_902, version: 0, sha256: 'x' })).toEqual([
			'data.sha256 is not 64 hex digits',
			'data.n is not the number of a definition',
			'data.version is not a positive whole number'
		]);
		expect(await of('definition.edit', { version: 1 })).toEqual([
			'definition.edit makes no first version'
		]);
		const first = ['definition.add is not the first version of one written here'];
		expect(await of('definition.add', { version: 1 })).toEqual(first);
		expect(await of('definition.add', { n: 100_001 })).toEqual(first);
		expect(await of('definition.add', { n: 100_001, version: 1 })).toEqual([]);
	});

	it('are suggested without a text either', async () => {
		const of = (over: object) =>
			said({
				type: 'suggestion.open',
				word_id: 10,
				suggestion_id: 1,
				data: { kind: 'definition', sha256: data.sha256, ...over }
			});
		expect(await of({})).toEqual([]);
		expect(await of({ n: 7, version: 1 })).toEqual([]);
		expect(await of({ proposal: { senses: [] } })).toEqual([
			'data.proposal is not for the log: it may be text'
		]);
		expect(await of({ n: 7 })).toEqual(['data.version is not a positive whole number']);
	});
});
