import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { checkContributors, formatContributor, fullName, type Contributor } from './contributors';

const person: Contributor & { name: NonNullable<Contributor['name']> } = {
	id: 1,
	name: {
		bichig: { given: toScript('bayar'), father: toScript('dorji') },
		cyrillic: { given: 'Баяр', father: 'Дорж' },
		latin: { given: 'Bayar', father: 'Dorj' }
	}
};
const lines = (...people: Contributor[]) => people.map(formatContributor).join('\n') + '\n';

describe('checkContributors', () => {
	it('accepts a name in all three scripts, or in bichig alone', () => {
		expect(checkContributors(lines(person))).toEqual({ problems: [], ids: new Set([1]) });
		const bichigOnly = { id: 1, name: { bichig: person.name.bichig } };
		expect(checkContributors(lines(bichigOnly)).problems).toEqual([]);
		expect(fullName(person.name.cyrillic!)).toBe('Баяр Дорж');
	});

	it('lets someone be shown by number only', () => {
		expect(checkContributors(lines(person, { id: 2 })).problems).toEqual([]);
	});

	it('requires the bichig name', () => {
		const { problems } = checkContributors(
			lines({ id: 1, name: { latin: person.name.latin } } as unknown as Contributor)
		);
		expect(problems).toEqual([
			'contributors.jsonl:1: name is bichig, then optionally cyrillic and latin, in that order'
		]);
	});

	it("needs a father's or family name, in every script alike", () => {
		const bad = structuredClone(person);
		delete bad.name.latin!.father;
		const { problems } = checkContributors(lines(bad));
		expect(problems).toContain(
			"contributors.jsonl:1: latin name needs a father's name or a family name"
		);
		expect(problems).toContain('contributors.jsonl:1: every script must give the same name parts');
	});

	it('numbers contributors from 1, one per line', () => {
		const { problems } = checkContributors(lines({ ...person, id: 2 }));
		expect(problems).toEqual([
			'contributors.jsonl:1: id must be 1: numbers run from 1, one per line'
		]);
	});
});
