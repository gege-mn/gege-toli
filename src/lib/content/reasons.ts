import type { TextLocale } from './types.ts';

export const REASON_CODES = [
	'incorrect',
	'no-evidence',
	'contradicts-confirmed',
	'duplicate',
	'not-a-word',
	'out-of-scope',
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
			'mn-MN': 'Санал болгосон бичлэг буруу.',
			en: 'The suggested spelling is not right.'
		}
	},
	{
		code: 'no-evidence',
		reviewer: false,
		label: { 'mn-MN': 'Нотолгоогүй', en: 'No evidence' },
		roman: 'notalaγ-a üγei',
		meaning: {
			'mn-MN': 'Хаана бичсэнийг дурдаагүй, эсвэл дурдсан эхийг шалгах арга алга.',
			en: 'It does not say where the spelling is written, or that place cannot be checked.'
		}
	},
	{
		code: 'contradicts-confirmed',
		reviewer: false,
		label: { 'mn-MN': 'Баталсан үгтэй зөрчилдсөн', en: 'Against a confirmed entry' },
		roman: 'batulaγsan üge-tei ǰöričeldügsen',
		meaning: {
			'mn-MN': 'Редактор баталсан үгтэй зөрчилдөж байгаа ч шинэ нотолгоо алга.',
			en: 'It goes against an entry an editor has confirmed, with no new evidence to reopen it.'
		}
	},
	{
		code: 'duplicate',
		reviewer: true,
		label: { 'mn-MN': 'Давхардсан', en: 'Duplicate' },
		roman: 'dabqardsan',
		meaning: {
			'mn-MN': 'Ийм санал өмнө нь орсон, эсвэл үг аль хэдийн ийм болсон.',
			en: 'The same change is already suggested, or already made.'
		}
	},
	{
		code: 'not-a-word',
		reviewer: false,
		label: { 'mn-MN': 'Үг биш', en: 'Not a word' },
		roman: 'üγe bisi',
		meaning: {
			'mn-MN': 'Үсгийн алдаа, үгийн хэсэг эсвэл зохиомол хэлбэр: хүмүүсийн бичдэг үг биш.',
			en: 'A typo, a fragment or a made-up form, not a word people write.'
		}
	},
	{
		code: 'out-of-scope',
		reviewer: false,
		label: { 'mn-MN': 'Толинд хамаарахгүй', en: 'Out of scope' },
		roman: 'tolin-du qamiyarqu üγei',
		meaning: {
			'mn-MN': 'Хэллэг, өгүүлбэр, өөр хэлний үг толинд орохгүй.',
			en: 'Not something the dictionary keeps: a phrase, a sentence or a word of another language.'
		}
	},
	{
		code: 'machine-generated',
		reviewer: false,
		label: { 'mn-MN': 'Машины бичлэг', en: 'Machine spelling' },
		roman: 'mašin1-u bičilγe',
		meaning: {
			'mn-MN': 'Хөрвүүлэгч, хиймэл оюуны гаргасан бичлэгийг өөрийн дүгнэлт мэт илгээсэн.',
			en: 'A spelling made by a converter or an AI, sent as the contributor’s own judgement.'
		}
	},
	{
		code: 'spam',
		reviewer: true,
		label: { 'mn-MN': 'Спам', en: 'Spam' },
		roman: 'spam',
		meaning: {
			'mn-MN': 'Зар, утгагүй зүйл эсвэл доромжлол: санал биш.',
			en: 'Advertising, nonsense or abuse, not a suggestion.'
		}
	},
	{
		code: 'other',
		reviewer: false,
		label: { 'mn-MN': 'Бусад', en: 'Other' },
		roman: 'busud',
		meaning: {
			'mn-MN': 'Өөр шалтгаан. Шийдсэн хүний тайлбарт бичсэн.',
			en: 'Another reason, given in the decision’s own words.'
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
