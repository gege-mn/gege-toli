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

	// An entry: /w/[id]
	word_romanization: 'γaliγ', // Галиг
	word_spellings: 'khirill bičilge', // Кирилл бичлэг
	word_actions: 'üiledül', // Үйлдэл (read out)
	word_suggest: 'ǰasaburi sanal bolγaqu', // Засвар санал болгох
	word_history: 'teüke', // Түүх
	word_copyBichig: 'bičig-i qaγulqu', // Бичгийг хуулах
	word_copyRoman: 'γaliγ-i qaγulqu', // Галигийг хуулах
	word_copied: 'qaγulul-a', // Хууллаа
	word_misspellings: 'eyin endegürejü bičikü ni elbeg', // Ингэж андуурч бичих нь элбэг
	word_review: 'qinalta', // Хяналт
	word_reviewedBy: 'qinaγsan', // Хянасан
	word_reviewedOn: 'ongnaγ-a', // Огноо
	word_basis: 'ündüsülel', // Үндэслэл
	word_homographs: 'adali bičilge-tei öger-e üge', // Ижил бичлэгтэй өөр үг
	word_splitTitle: 'qedün üge bayiǰu maγad', // Хэд хэдэн үг байж магадгүй
	word_splitText: 'ende nige-eče olan khirill üge bui. tusγai salγaqu kereg-tei bayiǰu maγad.', // Энд нэгээс олон кирилл үг бий. Тусад нь салгах хэрэгтэй байж магадгүй.
	word_rejectedTitle: 'ene bičilge küčün ügei boluγsan', // Энэ бичлэг хүчингүй болсон
	word_replacedBy: 'orun-a ni oruγsan üge', // Оронд нь орсон үг
	word_onward: 'tere ni basa solibai', // Тэр нь бас солигдсон
	word_unstableTitle: 'toγtaburi ügei n', // Тогтворгүй н
	word_unstableText: 'üge-yin ečüs-ün n ǰarim nökür-ün emün-e l γarun-a.', // Үгийн эцсийн н зарим нөхцөлийн өмнө л гарна.
	word_cite: 'isi tataqu', // Иш татах
	word_citeAuthors: 'gege toli-yin orulčaγčid', // Гэгэ толийн оролцогчид
	word_citeHint: 'ene qayiγ keziy-e-čü ögerečilegdekü ügei.', // Энэ хаяг хэзээ ч өөрчлөгдөхгүй.
	word_codePoints: 'temdeg-ün khod1', // Тэмдэгтийн код
	word_codePointsHint: 'ene bičilge yamar temdeg-üd-eče bürildügsen ni.', // Энэ бичлэг ямар тэмдэгтүүдээс бүрдсэн нь.
	word_updated: 'següle-dü ögerečilegsen', // Сүүлд өөрчилсөн

	// The history of an entry: /w/[id]/history
	history_title: 'ögerečilelte-yin teüke', // Өөрчлөлтийн түүх
	history_lead: 'ene üge-yin bükü ögerečilelte, sin-e-eče ni.', // Энэ үгийн бүх өөрчлөлт, шинээс нь.
	history_back: 'üge-dü bučaqu', // Үг рүү буцах
	history_reason: 'siltaγan', // Шалтгаан
	history_suggestion: 'sanal', // Санал
	history_added: 'nemegsen', // Нэмсэн
	history_removed: 'qasuγsan', // Хассан
	history_none: 'baiqu ügei', // Байхгүй
	history_yes: 'tiimü', // Тийм
	history_splitInto: 'sin-e üge', // Шинэ үг
	history_splitFrom: 'salγaγsan üge', // Салгасан үг
	history_event: 'üile yabudal', // Үйл явдал
	history_hash: 'qesi', // Хэш
	history_prevHash: 'emüneki qesi', // Өмнөх хэш
	history_fieldBichig: 'mongγul bičig', // Монгол бичиг
	history_fieldRoman: 'γaliγ', // Галиг
	history_fieldLang: 'kele', // Хэл
	history_fieldCyrillic: 'khirill', // Кирилл
	history_fieldKind: 'törül', // Төрөл
	history_fieldPos: 'üges-ün aimaγ', // Үгсийн аймаг
	history_fieldStatus: 'tölüb', // Төлөв
	history_fieldMisspellings: 'buruγu bičilge', // Буруу бичлэг
	history_fieldUnstableN: 'toγtaburi ügei n', // Тогтворгүй н
	history_fieldReview: 'qinalta', // Хяналт
	history_fieldReplacedBy: 'orun-a ni', // Оронд нь

	// Recent changes: /changes
	changes_title: 'següle-yin ögerečilelte', // Сүүлийн өөрчлөлт
	changes_lead: 'toli-yin següle-yin ögerečilelte, sin-e-eče ni.', // Толийн сүүлийн өөрчлөлт, шинээс нь.
	changes_filter: 'qaraγulqu', // Харуулах (read out)
	changes_all: 'bügüde', // Бүгд
	changes_entries: 'üge', // Үг
	changes_suggestions: 'sanal', // Санал
	changes_roles: 'erke', // Эрх
	changes_emptyTitle: 'edüge-ber ögerečilelte ügei', // Одоохондоо өөрчлөлт алга
	changes_emptyText: 'ken nige toli-yi ögerečilekü-dür ende γarun-a.', // Хэн нэгэн толийг өөрчлөхөд энд гарна.
	changes_older: 'emüneki ögerečilelte', // Өмнөх өөрчлөлт
	changes_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	changes_feed: 'medege', // Мэдээ
	changes_log: 'qesi-yin γinǰi-yi üǰekü', // Хэшийн гинжийг үзэх
	changes_changed: 'ögerečilegsen', // Өөрчилсөн

	// The event log: /log, /log/[n]
	log_typeImport: 'gege toli-dur oruγuluγsan', // Гэгэ толинд оруулсан
	log_typeCreate: 'sin-e üge nemegsen', // Шинэ үг нэмсэн
	log_typeEdit: 'ǰasaγsan', // Зассан
	log_typeSplit: 'salγaγsan', // Салгасан
	log_typeOpen: 'sanal iregsen', // Санал ирсэн
	log_typePropose: 'rēdakhtur-tu degesilegülügsen', // Редакторт дэвшүүлсэн
	log_typeAccept: 'sanal-i küliyejü abuγsan', // Саналыг хүлээж авсан
	log_typeReject: 'sanal-ača tataγalǰaγsan', // Саналаас татгалзсан
	log_typeWithdraw: 'sanal-iyan bučaγaγsan', // Саналаа буцаасан
	log_typeRole: 'erke ögerečilegsen', // Эрх өөрчилсөн
	log_typeRollback: 'ögerečilelte-yi bučaγaγsan', // Өөрчлөлтийг буцаасан
	log_title: 'üile yabudal-un büridkel', // Үйл явдлын бүртгэл
	log_lead:
		'toli-yin ögerečilelte büri nige üile yabudal. üile yabudal büri emüneki-yin qesi-yi aγulun-a. nige-yi ni ögerečilebel tegün-eče qoyisiki bükü qesi taγaraqu-ban bolin-a.', // Толийн өөрчлөлт бүр нэг үйл явдал. Үйл явдал бүр өмнөхийнхөө хэшийг агуулна. Нэгийг нь өөрчилбөл түүнээс хойшхи бүх хэш таарахаа болино.
	log_number: 'd1uγar', // Дугаар
	log_time: 'čaγ', // Цаг
	log_type: 'törül', // Төрөл
	log_actor: 'ken', // Хэн
	log_head: 'següle-yin üile yabudal', // Сүүлийн үйл явдал
	log_jump: 'üile yabudal-dur očiqu', // Үйл явдал руу очих
	log_go: 'očiqu', // Очих
	log_older: 'emüneki üile yabudal', // Өмнөх үйл явдлууд
	log_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	log_verifyTitle: 'γinǰi-yi öber-iyen silγaqu', // Гинжийг өөрөө шалгах
	log_verifyFiles:
		'bükü üile yabudal sara sara-bar, següle-yin qesi ni tusγai faiyil-du qadaγalaγdana.', // Бүх үйл явдал сар сараар, сүүлийн хэш нь тусдаа файлд хадгалагдана.
	log_verifyHow:
		'üile yabudal büri-yin talbur-ud-i sin-e mör-iyer ǰalγaǰu SHA 256 toγačan-a. γaruγsan qesi ni tere üile yabudal-un qesi, daraγaki-yin emüneki qesi.', // Үйл явдал бүрийн талбаруудыг шинэ мөрөөр залгаад SHA-256 тооцно. Гарсан хэш нь тэр үйл явдлын хэш, дараагийнхын өмнөх хэш.
	log_example: 'ǰiši-e khod1', // Жишээ код
	log_line: 'faiyil-du bičigdegsen-iyer-iyen', // Файлд бичигдсэнээрээ
	log_hashed: 'qesilegsen bičig', // Хэшлэсэн текст
	log_hashedHint: 'ülü üǰegdekü temdeg-i khod1-iyar ni qaraγulba.', // Үл үзэгдэх тэмдэгтийг кодоор нь харуулав.
	log_matches: 'qesi taγaraǰu bain-a', // Хэш таарч байна
	log_mismatch: 'qesi taγaraqu ügei bain-a', // Хэш таарахгүй байна
	log_linked: 'emüneki üile yabudal-tai-ban qolbuγ-a-tai', // Өмнөх үйл явдалтайгаа холбоотой
	log_unlinked: 'emüneki üile yabudal-tai-ban qolbuγdaqu ügei bain-a', // Өмнөх үйл явдалтайгаа холбогдохгүй байна
	log_first: 'ekin-ü üile yabudal', // Эхний үйл явдал
	log_download: 'yaγ ene bičig-i tataqu', // Яг энэ текстийг татах
	log_subject: 'ken-ü tuqai', // Хэний тухай
	log_entry: 'üge', // Үг
	log_date: '{year} on-u {month} sar-a-yin {day}' // 2026 оны 11 сарын 27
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
