import type { TextLocale } from './types.ts';

export const REASON_CODES = [
	'incorrect',
	'wrong-meaning',
	'no-evidence',
	'contradicts-confirmed',
	'duplicate',
	'not-a-word',
	'out-of-scope',
	'copied',
	'machine-generated',
	'spam',
	'other'
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export interface Reason {
	code: ReasonCode;
	/** A reviewer may reject with it; every other code needs an editor. */
	reviewer: boolean;
	label: Record<TextLocale, string>;
	/** The label in bichig, as romanization: a draft for the owner to review. */
	roman: string;
	meaning: Record<TextLocale, string>;
}

export const REASONS: readonly Reason[] = [
	{
		code: 'incorrect',
		reviewer: false,
		label: { 'mn-MN': 'Бичлэг буруу', en: 'Wrong spelling' },
		roman: 'bičilγe buruγu',
		meaning: {
			'mn-MN': 'Санал болгосон бичлэг зөв биш.',
			en: 'The suggested spelling is not right.'
		}
	},
	{
		code: 'wrong-meaning',
		reviewer: false,
		label: { 'mn-MN': 'Утга буруу', en: 'Wrong meaning' },
		roman: 'udq-a buruγu',
		meaning: {
			'mn-MN': 'Үг ийм утгагүй, эсвэл юу гэж тайлбарласан нь ойлгомжгүй.',
			en: 'The word does not mean this, or what it says is not clear.'
		}
	},
	{
		code: 'no-evidence',
		reviewer: false,
		label: { 'mn-MN': 'Нотолгоогүй', en: 'No evidence' },
		roman: 'notalaγ-a üγei',
		meaning: {
			'mn-MN': 'Хаанаас олж харснаа дурдаагүй, эсвэл дурдсан баримтыг шалгах боломжгүй.',
			en: 'It does not say where this was seen, or that place cannot be checked.'
		}
	},
	{
		code: 'contradicts-confirmed',
		reviewer: false,
		label: { 'mn-MN': 'Баталсан үгтэй зөрчилдсөн', en: 'Against a confirmed entry' },
		roman: 'batulaγsan üge-tei ǰöričeldügsen',
		meaning: {
			'mn-MN': 'Редакторын баталсан үгтэй зөрчилдсөн боловч дахин хэлэлцэх шинэ нотолгоо байхгүй.',
			en: 'It goes against an entry an editor has confirmed, with no new evidence to reopen it.'
		}
	},
	{
		code: 'duplicate',
		reviewer: true,
		label: { 'mn-MN': 'Давхардсан', en: 'Duplicate' },
		roman: 'dabqardsan',
		meaning: {
			'mn-MN': 'Ижил өөрчлөлтийг өмнө нь санал болгосон, эсвэл аль хэдийн хийсэн.',
			en: 'The same change is already suggested, or already made.'
		}
	},
	{
		code: 'not-a-word',
		reviewer: false,
		label: { 'mn-MN': 'Үг биш', en: 'Not a word' },
		roman: 'üγe bisi',
		meaning: {
			'mn-MN':
				'Хүмүүсийн бичиж хэрэглэдэг үг биш, харин бичих явцад гарсан алдаа, үгийн тасархай, эсвэл зохиомол хэлбэр.',
			en: 'A typo, a fragment or a made-up form, not a word people write.'
		}
	},
	{
		code: 'out-of-scope',
		reviewer: false,
		label: { 'mn-MN': 'Толинд хамаарахгүй', en: 'Out of scope' },
		roman: 'tolin-du qamiyarqu üγei',
		meaning: {
			'mn-MN': 'Зохиомол өгүүлбэр, өөр хэлний үг зэрэг толинд оруулахгүй зүйл.',
			en: 'Not something the dictionary keeps: a made-up sentence or a word of another language.'
		}
	},
	{
		code: 'copied',
		reviewer: false,
		label: { 'mn-MN': 'Хуулсан', en: 'Copied' },
		roman: 'qaγuluγsan',
		meaning: {
			'mn-MN': 'Хуулахыг зөвшөөрдөггүй толь, ном, вэб сайтаас авсан.',
			en: 'Taken from a dictionary, a book or a website that does not allow it.'
		}
	},
	{
		code: 'machine-generated',
		reviewer: false,
		label: { 'mn-MN': 'Машины бичлэг', en: 'Machine spelling' },
		roman: 'mašin1-u bičilγe',
		meaning: {
			'mn-MN':
				'Хөрвүүлэгч, хиймэл оюун ухаанаар үүсгэсэн бичлэгийг оролцогч өөрийн дүгнэлт мэт илгээсэн.',
			en: 'A spelling made by a converter or an AI, sent as the contributor’s own judgement.'
		}
	},
	{
		code: 'spam',
		reviewer: true,
		label: { 'mn-MN': 'Спам', en: 'Spam' },
		roman: 'spam',
		meaning: {
			'mn-MN': 'Санал биш, харин зар сурталчилгаа, утга учиргүй зүйл, эсвэл зүй бус агуулга.',
			en: 'Advertising, nonsense or abuse, not a suggestion.'
		}
	},
	{
		code: 'other',
		reviewer: false,
		label: { 'mn-MN': 'Бусад', en: 'Other' },
		roman: 'busud',
		meaning: {
			'mn-MN': 'Өөр үндэслэлээр татгалзсан бөгөөд үүнийг тайлбарт тодорхой бичнэ.',
			en: 'Another reason, explained in the note.'
		}
	}
];

const BY_CODE = new Map(REASONS.map((r) => [r.code, r]));

export const isReasonCode = (code: unknown): code is ReasonCode =>
	typeof code === 'string' && BY_CODE.has(code as ReasonCode);

export function reason(code: ReasonCode): Reason {
	const found = BY_CODE.get(code);
	if (!found) throw new Error(`unknown reason code ${code}`);
	return found;
}

/** The reasons as a Markdown list, for the editorial policy. */
export const reasonsMarkdown = (locale: TextLocale) =>
	REASONS.map((r) => `- **${r.label[locale]}**: ${r.meaning[locale]}`).join('\n');
