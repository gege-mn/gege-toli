/**
 * Every string of the bichig interface (`mn-Mong`), in one place.
 *
 * The bichig is written here in the Classical romanization of
 * `@gege-mn/mongol-bichig` and turned into script by `phrase()` below, so this
 * file can be read, reviewed and diffed. `pnpm run messages`
 * (`scripts/bichig-messages.ts`) writes it into `messages/mn-Mong.json`, which
 * the pages read through Paraglide; `messages.test.ts` fails when the two
 * differ. Change a string here, never in the JSON.
 *
 * Each string was drafted from its Cyrillic (the comment beside it) with
 * `pnpm run draft` and waits for the owner's review.
 *
 * Writing a phrase
 * - Words are separated by one space. `-` is the MVS connector, `_` the
 *   nirugu (U+180A), `kh` the letter a Cyrillic к takes; γ/g and q/k are one
 *   letter each in the script.
 * - `,` is U+1802 and `.` is U+1803; `?` stays as it is. Whole
 *   sentences end in `.`, labels and buttons do not.
 * - A word made only of digits becomes Mongolian digits (U+1810–U+1819).
 * - Capitals (`MVS`, `CC`) and placeholders (`{page}`) are kept as written.
 */

import { toScript } from '@gege-mn/mongol-bichig';

const ROMAN = {
	// The site
	siteName: 'gege toli', // Гэгэ толь
	siteDescription: 'mongγul bičig-ün negegelte-tei toli', // Монгол бичгийн нээлттэй толь
	skipToContent: 'aγulγ-a', // Агуулга (the skip link)
	language: 'kele', // Хэл (the language menu, read out)
	languageName: 'mongγul bičig', // Монгол бичиг (how the menu names this language)
	scriptName: 'mongγul bičig', // Монгол бичиг (the script, as a label)

	// Navigation
	navLabel: 'ündüsün cēsē', // Үндсэн цэс (read out)
	navSearch: 'qaiqu', // Хайх
	navSuggestions: 'sanal', // Санал
	navChanges: 'ögerečilelte', // Өөрчлөлт
	navDownload: 'tataqu', // Татах
	navAbout: 'tuqai', // Тухай
	goHome: 'niγur qaγudasu', // Нүүр хуудас

	// The account
	signIn: 'nebterekü', // Нэвтрэх
	account: 'büridkel', // Бүртгэл
	review: 'qinaqu', // Хянах
	admin: 'uduridulγ-a', // Удирдлага
	signOut: 'γarqu', // Гарах

	// The foot of every page
	footerData: 'öggügdel', // Өгөгдөл
	footerCode: 'khod1', // Код
	footerSource: 'eke khod1', // Эх код
	termsTitle: 'nöküčel', // Нөхцөл
	privacyTitle: 'niγučalal', // Нууцлал
	policyTitle: 'qinaqu ǰirum', // Хянах журам

	// Errors
	pageNotFound: 'qaγudasu oldaγsan ügei', // Хуудас олдсонгүй
	notFoundHint: 'qayaγ-iyan silγaγarai.', // Хаягаа шалгаарай.
	pageError: 'qaγudasu-yi negegejü čidaγsan ügei', // Хуудсыг нээж чадсангүй
	errorHint: 'daqin orulduγarai.', // Дахин оролдоорой.

	// The components
	close: 'qaγaqu', // Хаах
	previous: 'emüneki', // Өмнөх
	next: 'daraγaki', // Дараах
	pages: 'qaγudasu', // Хуудас (the pagination, read out)
	pageNumber: 'qaγudasu {page}', // Хуудас {page}
	optional: 'ǰabal bisi', // заавал биш

	// The review status of an entry or a suggestion
	statusRuled: 'batulaγdaγsan', // Батлагдсан
	statusProposed: 'sanal bolγaγsan', // Санал болгосон
	statusUnreviewed: 'qinaγsan ügei', // Хянаагүй
	statusRejected: 'tataγalǰaγsan', // Татгалзсан

	// Search, on the home page and its own
	search_title: 'üge qaiqu', // Үг хайх
	search_label: 'qaiqu üge', // Хайх үг
	search_prompt: 'qaiqu üge-ben bičin-e üü.', // Хайх үгээ бичнэ үү.
	search_scripts: 'khirill, latin, mongγul bičig-iyer qaiǰu bolun-a.', // Кирилл, латин, монгол бичгээр хайж болно.
	search_bichigKeyboard: 'mongγul bičig-iyer bičikü', // Монгол бичгээр бичих
	search_bichigDialog: 'mongγul bičig-iyer qaiqu', // Монгол бичгээр хайх
	search_suggestions: 'sanal bolγaqu üge', // Санал болгох үг
	search_suggestCount: 'sanal bolγaqu üge {count}', // Санал болгох үг: {count}
	search_suggestNone: 'toqiraqu üge alaγ-a', // Тохирох үг алга
	search_examples: 'ǰišiy-e ni', // Жишээ нь
	search_counts: 'toli-du', // Толинд
	search_countTotal: 'neite üge', // Нийт үг
	search_recent: 'segül-ün öγerečilelte', // Сүүлийн өөрчлөлт
	search_recentEmpty: 'odu-bar öγerečilelte alaγ-a.', // Одоогоор өөрчлөлт алга.
	search_recentAll: 'bügüde öγerečilelte', // Бүх өөрчлөлт
	search_changeCreate: 'nemegsen', // Нэмсэн
	search_changeEdit: 'ǰasaγsan', // Зассан
	search_changeSplit: 'salγaγsan', // Салгасан
	search_paths: 'busu', // Бусад
	search_pathSuggestions: 'sin-e üge, ǰasabur sanal bolγaqu', // Шинэ үг, засвар санал болгох
	search_pathDownload: 'toli-yi bütün-iyer ni tataqu', // Толийг бүтнээр нь татах
	search_pathAbout: 'toli-yin tuqai', // Толийн тухай
	search_didYouMean: 'egün-i qaiγsan uu?', // Үүнийг хайсан уу?
	search_misspelling: 'buruγu bičilge', // Буруу бичлэг
	search_groupHeadword: 'toluγai üge', // Толгой үг
	search_groupSpelling: 'öger-e bičilge', // Өөр бичлэг
	search_groupBichig: 'mongγul bičig-iyer', // Монгол бичгээр
	search_groupRoman: 'γalig-iyar', // Галигаар
	search_groupLoose: 'töstei üge', // Төстэй үг
	search_groupSubstring: 'öger-e üge-yin dotur-a', // Өөр үгийн дотор
	search_groupRejected: 'tataγalǰaγsan üge', // Татгалзсан үг
	search_replacedBy: 'orulaqu üge', // Орлох үг
	search_noneTitle: 'oldaγsan ügei', // Олдсонгүй
	search_noneHint: 'öger-e bičig-iyer qaiǰu üǰegerei.', // Өөр бичгээр хайж үзээрэй.
	search_noneNew: 'sin-e üge sanal bolγaqu', // Шинэ үг санал болгох
	spelling_which: 'ali üge we?', // Аль үг вэ?
	spelling_whichHint: 'ene bičilge-tei qedün qedün üge bain-a.', // Энэ бичлэгтэй хэд хэдэн үг байна.
	spelling_noneTitle: 'eimü bičilge-tei üge alaγ-a', // Ийм бичлэгтэй үг алга
	spelling_noneHint: 'qaiγad üǰegerei, esebel sin-e üge sanal bolγaγarai.' // Хайгаад үзээрэй, эсвэл шинэ үг санал болгоорой.
} as const;

export type TextKey = keyof typeof ROMAN;

const DIGIT_ZERO = 0x1810;

const MARKS: Record<string, string> = {
	',': '\u1802',
	'.': '\u1803',
	'?': '?',
	'《': '《',
	'》': '》'
};

/**
 * Kept as written: a Latin abbreviation (`MVS`, `CC`: romanization has no
 * capitals) or a message's placeholder (`{page}`, `{percent}%`).
 */
const KEPT = /^(?:[A-Z][A-Z0-9]*|\{\w+\}%?)$/;

function word(token: string): string {
	if (/^\d+$/.test(token)) {
		return [...token].map((d) => String.fromCodePoint(DIGIT_ZERO + Number(d))).join('');
	}
	if (KEPT.test(token)) return token;
	return token
		.split(/([.,?《》])/)
		.map((part) => MARKS[part] ?? (KEPT.test(part) ? part : part && toScript(part)))
		.join('');
}

/** Romanized phrase → Mongolian script. The only place the conversion happens. */
export function phrase(roman: string): string {
	return roman.split(' ').map(word).join(' ');
}

/** The romanization, for review and the tests. */
export const roman: Readonly<Record<TextKey, string>> = ROMAN;

/** The interface text, in Mongolian script: what `messages/mn-Mong.json` holds of it. */
export const bichigMessages = Object.fromEntries(
	Object.entries(ROMAN).map(([key, value]) => [key, phrase(value)])
) as Readonly<Record<TextKey, string>>;
