// The faces the site can set bichig in, and the reader's own choice among them. The browser keeps
// the choice in a cookie; the server only reads it, to put the face on <html> (`data-face`) for
// layout.css to go by, so that the first paint is already in it.

export const FACES = [
	{ id: 'bulga', name: 'Bulga', family: 'Bulga', file: 'bulga-variable-1.000.woff2' },
	{
		id: 'urga',
		name: 'CMs Urga',
		family: 'Gege CMs Urga Revived',
		file: 'gege-cms-urga-revived-1.0.2.woff2'
	},
	{
		id: 'ulaanbaatar',
		name: 'CMs Ulaanbaatar',
		family: 'Gege CMs Ulaanbaatar Revived',
		file: 'gege-cms-ulaanbaatar-revived-1.0.2.woff2'
	},
	{ id: 'zuram', name: 'Zuram', family: 'Zuram', file: 'zuram-1.000.woff2' }
] as const;

export type Face = (typeof FACES)[number];
export type FaceId = Face['id'];

export const DEFAULT_FACE: FaceId = 'bulga';

export const FACE_COOKIE = 'toli-face';
const YEAR = 60 * 60 * 24 * 365;

/** The face of that name, or the site's own when there is none. */
export const faceOf = (id: string | undefined): Face => FACES.find((f) => f.id === id) ?? FACES[0];

/** The cookie that remembers a face; the site's own needs none. */
export const faceCookie = (id: FaceId, secure: boolean): string =>
	`${FACE_COOKIE}=${id === DEFAULT_FACE ? '' : id}; path=/; max-age=${id === DEFAULT_FACE ? 0 : YEAR}; samesite=lax${secure ? '; secure' : ''}`;

/** The face the page is set in (browser only). */
export const faceInUse = (): Face => faceOf(document.documentElement.dataset.face);

/** Letters of other languages than Mongolian, which only Zuram draws. */
const RARE = /[\u1843-\u18AA]/;
/** The k and ž of loanwords, which CMs lacks. */
const LOAN = /[\u183A\u183F\u1841]/;

/**
 * The class of a text with a letter that some face lacks. Where the page's face is one of those,
 * layout.css sets the text in Zuram whole: letters of two faces do not join well.
 */
export const lacking = (text: string): 'rare' | 'loan' | undefined =>
	RARE.test(text) ? 'rare' : LOAN.test(text) ? 'loan' : undefined;
