import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { NAMES, onEarth } from './names.ts';
import { FIELDS, KINDS, MOST_POS, ORIGINS, POS, STATUSES } from './words.ts';

interface Field {
	enum?: string[];
	items?: Field;
	maxItems?: number;
	propertyNames?: Field;
}

const { properties: fields } = JSON.parse(readFileSync('schema/word.schema.json', 'utf8')) as {
	properties: Record<string, Field>;
};

it('says in the published schema what the checks here say', () => {
	expect(Object.keys(fields)).toEqual(FIELDS);
	expect(fields.kind.enum).toEqual(KINDS);
	expect(fields.pos).toMatchObject({ maxItems: MOST_POS, items: { enum: POS } });
	expect(fields.names.items?.enum).toEqual(NAMES);
	expect(fields.within.propertyNames?.enum).toEqual(NAMES.filter(onEarth));
	expect(fields.origin.items?.enum).toEqual(ORIGINS);
	expect(new Set(fields.status.enum)).toEqual(new Set(STATUSES));
});
