import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { checkContributors } from '../../contributors';
import { renderContributors, type UserRow } from './contributors';

const bichig = { given: toScript('bayatur'), father: toScript('dorji') };
const named = JSON.stringify({
	latin: { father: 'Dorj', given: 'Baatar' },
	bichig: { father: bichig.father, given: bichig.given }
});

describe('renderContributors', () => {
	it('shows names only for those shown by name, in canonical form', () => {
		const rows: UserRow[] = [
			{ id: 1, name: named, display: 'named' },
			{ id: 2, name: named, display: 'numbered' },
			{ id: 3, name: null, display: 'named' }
		];
		const text = renderContributors(rows);
		expect(text.split('\n')).toEqual([
			JSON.stringify({ id: 1, name: { bichig, latin: { given: 'Baatar', father: 'Dorj' } } }),
			'{"id":2}',
			'{"id":3}',
			''
		]);
		expect(checkContributors(text).problems).toEqual([]);
	});

	it('never writes anything but the number and the name', () => {
		const row = {
			id: 1,
			name: named,
			display: 'named',
			email: 'someone@example.org',
			role: 'owner',
			blocked_reason: 'x'
		};
		const text = renderContributors([row]);
		expect(text).not.toContain('@');
		expect(text).not.toContain('owner');
		expect(Object.keys(JSON.parse(text) as object)).toEqual(['id', 'name']);
	});

	it('keeps the numbering when a number has no row', () => {
		const text = renderContributors([
			{ id: 3, name: named, display: 'named' },
			{ id: 1, name: null, display: 'named' }
		]);
		expect(text.split('\n').slice(0, 2)).toEqual(['{"id":1}', '{"id":2}']);
		expect(checkContributors(text).problems).toEqual([]);
	});
});
