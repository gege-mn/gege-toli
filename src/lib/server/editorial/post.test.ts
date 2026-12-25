import { describe, expect, it } from 'vitest';
import { postedPoses, readWordPost } from './post.ts';

function posted(fields: readonly (readonly [string, string])[]) {
	const data = new FormData();
	for (const [name, value] of fields) data.append(name, value);
	return data;
}

const WORD = [
	['roman', 'emün-e'],
	['cyrillic', 'өмнө'],
	['kind', 'word'],
	['evidence', 'Ном']
] as const;

describe('the parts of speech as posted', () => {
	it('are read in their order, each once, an empty field left out', () => {
		const data = posted([...WORD, ['pos', 'noun'], ['pos2', ''], ['pos3', 'postposition']]);
		expect(readWordPost(data)).toMatchObject({
			form: { kind: 'word', pos: ['noun', 'postposition'] },
			errors: {}
		});
		expect(
			postedPoses(
				posted([
					['pos', 'verb'],
					['pos2', 'verb'],
					['pos3', 'noun']
				])
			)
		).toEqual(['verb', 'noun']);
	});

	it('are refused at their field when one is none', () => {
		const data = posted([...WORD, ['pos', 'noun'], ['pos2', 'swamp']]);
		expect(readWordPost(data)).toMatchObject({
			form: { pos: ['noun'] },
			errors: { pos: 'choose' }
		});
	});
});

describe('the kind as posted', () => {
	it('of a name needs what it names', () => {
		const name = posted(WORD);
		name.set('kind', 'name');
		expect(readWordPost(name).errors).toEqual({ names: 'choose' });
		name.append('names', 'river');
		expect(readWordPost(name)).toMatchObject({ form: { names: 'river' }, errors: {} });
	});
});
