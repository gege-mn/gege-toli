// The site's icons: outlines on a 24 grid, drawn with a 1.5 stroke in the
// current colour. Add one here and it is an `IconName`.

type Stroke = string | { d: string; dash?: string; fill?: boolean };

const CIRCLE = 'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 0 1 17 0Z';

export const ICONS = {
	search: ['M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0Z', 'm15.5 15.5 5 5'],
	home: ['M3.5 11 12 4l8.5 7', 'M6 9.5v10h12v-10', 'M10 19.5v-5.5h4v5.5'],
	suggest: [
		'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5Z',
		'M12 7.5v5M9.5 10h5'
	],
	changes: ['M3.5 12a8.5 8.5 0 1 0 2.5-6', 'M3.5 4v4h4', 'M12 7.5V12l3 2'],
	download: ['M12 4v11m-5-5 5 5 5-5M5 20h14'],
	about: [CIRCLE, 'M12 11v5.5', 'M12 7.75v.5'],
	info: [CIRCLE, 'M12 11v5.5', 'M12 7.75v.5'],
	user: [
		'M15.5 8a3.5 3.5 0 1 1-7 0a3.5 3.5 0 0 1 7 0Z',
		'M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5'
	],
	people: [
		'M12 8.5a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z',
		'M3 19c.6-3 2.8-4.5 6-4.5s5.4 1.5 6 4.5',
		'M15 5.6a3 3 0 0 1 0 5.8',
		'M17.5 14.8c1.8.6 3 2 3.5 4.2'
	],
	review: [
		'M8.5 4.5H7A1.5 1.5 0 0 0 5.5 6v13A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 17 4.5h-1.5',
		'M9 3.5h6V6H9Z',
		'm9 13 2 2 4-4.5'
	],
	admin: ['M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6Z', 'm9.5 12 2 2 3.5-4'],
	signout: [
		'M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14',
		'M10 12h10m-3.5-3.5L20 12l-3.5 3.5'
	],
	language: [
		CIRCLE,
		'M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5Z'
	],
	'chevron-down': ['m6 9 6 6 6-6'],
	'chevron-up': ['m6 15 6-6 6 6'],
	'chevron-left': ['m15 6-6 6 6 6'],
	'chevron-right': ['m9 6 6 6-6 6'],
	'arrow-left': ['M20 12H4m6-6-6 6 6 6'],
	'arrow-right': ['M4 12h16m-6-6 6 6-6 6'],
	'arrow-down': ['M12 4v16m-6-6 6 6 6-6'],
	close: ['M6 6l12 12M18 6 6 18'],
	done: ['m5 12 4 4L19 6'],
	plus: ['M12 5v14M5 12h14'],
	menu: ['M4 7h16M4 12h16M4 17h16'],
	external: [
		'M14 4h6v6',
		'M20 4l-9 9',
		'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10'
	],
	success: [CIRCLE, 'm8.5 12.5 2.5 2.5 4.5-5'],
	warning: ['M12 4 2.5 20h19L12 4Z', 'M12 10v4.5', 'M12 17v.5'],
	error: [CIRCLE, 'M9 9l6 6M15 9l-6 6'],
	// The review status of an entry: a shape each, not a colour only.
	ruled: [{ d: CIRCLE, fill: true }, { d: 'm8.5 12.5 2.5 2.5 4.5-5' }],
	proposed: [CIRCLE, 'M12 7.5V12l3 2'],
	unreviewed: [{ d: CIRCLE, dash: '2.6 2.4' }],
	rejected: [CIRCLE, 'M6 6l12 12'],
	empty: [
		'M4 13.5 6.5 5h11l2.5 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18Z',
		'M4 13.5h4.5l1 2h5l1-2H20'
	],
	book: [
		'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5Z',
		'M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5Z'
	],
	edit: ['M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4'],
	copy: [
		'M8 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2Z',
		'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2'
	],
	mail: [
		'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
		'm3.5 6.5 8.5 7 8.5-7'
	],
	keyboard: [
		'M3.5 7A1.5 1.5 0 0 1 5 5.5h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17Z',
		'M7 9.5h.01M10.5 9.5h.01M14 9.5h.01M17 9.5h.01M7 12.5h.01M10.5 12.5h.01M14 12.5h.01M17 12.5h.01',
		'M8.5 15.5h7'
	],
	key: [
		'M11.5 15a3.5 3.5 0 1 1-7 0a3.5 3.5 0 0 1 7 0Z',
		'M10.5 12.5 19 4',
		'M16 7l2.5 2.5',
		'M13.5 9.5 15 11'
	]
} satisfies Record<string, readonly Stroke[]>;

export type IconName = keyof typeof ICONS;

export const strokes = (name: IconName) =>
	(ICONS[name] as readonly Stroke[]).map((s) => (typeof s === 'string' ? { d: s } : s));
