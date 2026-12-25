// The kinds of proper name, by what they name, and the groups the site shows them in. Every kind
// is in one group; what an entry's group is follows from its kinds, so the data does not say it.

export const NAME_GROUPS = {
	people: ['person', 'clan', 'figure'],
	countries: ['country', 'realm'],
	places: [
		'continent',
		'region',
		'capital',
		'city',
		'province',
		'aimag',
		'district',
		'soum',
		'banner',
		'village',
		'place'
	],
	waters: ['ocean', 'sea', 'lake', 'river', 'spring', 'water'],
	lands: ['mountain', 'range', 'pass', 'valley', 'plain', 'desert', 'island', 'cave'],
	sites: ['temple', 'monument', 'park', 'street'],
	bodies: ['body', 'company', 'party', 'school', 'organization'],
	nations: ['nation', 'language'],
	culture: ['holiday', 'event', 'book', 'press', 'work', 'award'],
	sky: ['planet', 'star', 'constellation'],
	myths: ['deity', 'legend']
} as const satisfies Record<string, readonly string[]>;

export type NameGroup = keyof typeof NAME_GROUPS;
export type Names = (typeof NAME_GROUPS)[NameGroup][number];

export const GROUPS = Object.keys(NAME_GROUPS) as NameGroup[];
/** Every kind of name, in the order an entry lists its own. */
export const NAMES = GROUPS.flatMap((group): readonly Names[] => NAME_GROUPS[group]);

const GROUP = new Map(
	GROUPS.flatMap((group) => NAME_GROUPS[group].map((name): [Names, NameGroup] => [name, group]))
);
export const groupOf = (name: Names): NameGroup => GROUP.get(name) as NameGroup;

/** The groups of what lies somewhere on the earth. */
const ON_EARTH: readonly NameGroup[] = ['countries', 'places', 'waters', 'lands', 'sites'];
export const onEarth = (name: Names) => ON_EARTH.includes(groupOf(name));

/** Peoples and languages are words as any other: Mongolian writes them in lower case. */
export const isWordly = (name: Names) => groupOf(name) === 'nations';
