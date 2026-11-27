import type { ScriptInputLabels } from './labels';

const SELECTOR: Record<string, string> = { '1': 'FVS1', '2': 'FVS2', '3': 'FVS3', '4': 'FVS4' };

/**
 * ScriptInput's words in Cyrillic Mongolian, for the Cyrillic site and for the bichig site,
 * where the field lies across, as fields for typing do, and is read in Cyrillic.
 */
export const MN_LABELS: ScriptInputLabels = {
	label: 'Монгол бичгээр',
	modeGroup: 'Юугаар бичих',
	modeRoman: 'Галиг',
	modeKeyboard: 'Монгол бичгийн гар',
	romanInput: 'Галиг',
	romanHint:
		'Үгээ сонгодог галигаар бичнэ, жишээ нь aγula. Зураас нөхцөл залгана (MVS). Үсгийн араас бичсэн 1–4 тоо хувилбар хэлбэрийг сонгоно (FVS1–4).',
	romanNone: 'Энэ бичлэг галиггүй байна. Доорх шалгалтын заасныг засах эсвэл дахин бичнэ үү.',
	romanError: (char, position) => `${char} (${position}-р тэмдэгт) галигт байхгүй.`,
	helperGroup: 'Латин гарт байхгүй үсэг, тэмдэг',
	helperKey: (key) =>
		key === '-'
			? 'Зураас оруулах: нөхцөл залгагч (MVS)'
			: SELECTOR[key]
				? `${key} оруулах: хувилбар сонгогч ${SELECTOR[key]}`
				: `${key} оруулах`,
	keyboardInput: 'Монгол бичиг',
	keyboardHint: 'Товч гар дээрх байрлалаараа бичнэ. Зураасын товч нөхцөл залгагч (MVS) бичнэ.',
	layout: 'Гарын байрлал',
	layoutSystem: 'Өөрийн гар',
	layoutName: (_id, name) => name,
	preview: 'Бичигдэх нь',
	previewAlt: (roman) => `Монгол бичиг: ${roman}`,
	previewEmpty: 'Одоогоор юу ч бичээгүй.',
	romanization: 'Галиг',
	codePoints: 'Тэмдэгтүүд',
	checks: 'Шалгалт',
	clean: 'Алдаа олдсонгүй.',
	severity: { error: 'Алдаа', warning: 'Анхааруулга', info: 'Зөвлөмж' },
	outsideScript: (cp) => `${cp} монгол бичгийн тэмдэгт биш тул бичлэгт орохгүй.`,
	noRomanization: (cp) => `${cp} галиггүй тул бичлэгт орохгүй.`,
	fix: 'Засах',
	fixAll: 'Бүгдийг засах',
	fixChange: (from, to) => `${from} → ${to}`,
	fixRemove: (from) => `${from}-г хасах`,
	draft: 'Кириллээс ноорог гаргах',
	draftInput: 'Кирилл үг',
	draftButton: 'Ноорог гаргах',
	drafting: 'Гаргаж байна…',
	draftNone: 'Энэ үгэнд ноорог гарсангүй.',
	draftFailed: 'Ноорог гаргаж чадсангүй. Дахин оролдоно уу.',
	draftNotice:
		'Энэ бол машины ноорог, ихэнхдээ алдаатай. Шалгаж, шаардлагатай бол засаад баталгаажуулна уу.',
	draftConfirm: 'Энэ бичлэгийг баталгаажуулах',
	draftOthers: 'Өөр хувилбар',
	draftUse: (roman) => `${roman}-г сонгох`,
	provenance: {
		lexicon: 'хянасан үгсийн жагсаалтаас',
		harvested: 'хянаагүй үгсийн жагсаалтаас',
		toli: 'хянаагүй толийн жагсаалтаас',
		guess: 'таамаг, ихэнхдээ буруу'
	},
	verbForm: 'үйл үгийн хэлбэр тул сайн шалгаарай'
};
