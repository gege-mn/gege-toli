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

	// The pages about the site, the downloads and the contributors
	info_aboutTitle: 'gege toli-yin tuqai', // Гэгэ толийн тухай
	info_policyTitle: 'rēdakhci-yin bodulγ-a', // Редакцийн бодлого
	info_termsTitle: 'orulčaqu, asiγlaqu nöküčel', // Оролцох, ашиглах нөхцөл
	info_privacyTitle: 'niγučalal-un bodulγ-a', // Нууцлалын бодлого
	info_updated: 'sinečilegsen {date}', // Шинэчилсэн: {date}
	info_contents: 'γarčiγ', // Гарчиг
	info_inCyrillic: 'ene bičibür-i khirill-iyer bičigsen.', // Энэ бичвэрийг кириллээр бичсэн.
	info_wordsLabel: 'üge', // үг
	info_aboutLinks: 'čaγaši ungsiqu', // Цааш унших
	info_dlTitle: 'tataǰu abqu', // Татаж авах
	info_dlLead:
		'toli-yin bügüde öggügdel-i üne ügei tataǰu, ner-e-yi ni durdaγad čilügetei asiγlaγarai.', // Толийн бүх өгөгдлийг үнэгүй татаж, нэрийг нь дурдаад чөлөөтэй ашиглаарай.
	info_dlWhich: 'ali fayil-i abqu bui?', // Аль файлыг авах вэ?
	info_dlWhichCsv: 'qüsnegt-iyer negegekü bol sar-a büri-yin CSV.', // Хүснэгтээр нээх бол сар бүрийн CSV.
	info_dlWhichSqlite: 'SQL kele-ber qaiqu bol sar-a büri-yin SQL sang.', // SQL-ээр хайх бол сар бүрийн SQLite.
	info_dlWhichJsonl:
		'bügüde talbur-tai ni, edür büri sinečilen abqu bol önüdür-ün JSONL esebel gitqab.', // Бүх талбартай нь, өдөр бүр шинэчилж авах бол өнөөдрийн JSONL эсвэл GitHub.
	info_dlWhichEvents: 'ögerečilelte büri-yi silγaqu bol ögerečilelte-yin büridkel.', // Өөрчлөлт бүрийг шалгах бол өөрчлөлтийн бүртгэл.
	info_dlSnapshots: 'sar-a büri-yin qaγulbur', // Сар бүрийн хуулбар
	info_dlSnapshotsLead: 'sar-a büri-yin nigen-dü toli-yi bütün-iyer ni qaγulǰu abdaγ.', // Сар бүрийн 1-нд толийг бүтнээр нь хуулж, gzip-ээр шахаж хадгалдаг.
	info_dlNoSnapshot: 'qaγulbur qaraqan alaγ-a', // Хуулбар хараахан алга
	info_dlNoSnapshotHint: 'angqan-u qaγulbur {date} γarun-a.', // Анхны хуулбар {date} гарна.
	info_dlTaken: 'abuγsan edür {date}', // Авсан өдөр: {date}
	info_dlFile: 'fayil', // Файл
	info_dlSize: 'kemǰiy-e', // Хэмжээ
	info_dlFormat: 'kelberi', // Хэлбэр
	info_dlSums: 'qinalta-yin neyilebüri', // Хяналтын нийлбэр
	info_dlCheck: 'tataγsan fayil-iyan silγaqu', // Татсан файлаа шалгах
	info_dlCheckLead: 'fayil-iyan SHA256SUMS fayil-tai nigen qabtasu-du kigeged aǰillaγulun-a.', // Файлаа SHA256SUMS файлтай нэг хавтсанд хийгээд ажиллуулна:
	info_dlCheckOk: 'OK γarbal fayil bürin bütün.', // OK гарвал файл бүрэн бүтэн.
	info_dlToday: 'önüdür-ün öggügdel', // Өнөөдрийн өгөгдөл
	info_dlTodayLead: 'söni büri 3 čaγ-tu sin-e-ber γarγadaγ.', // Шөнө бүр 03:00 цагт (UTC) шинээр гаргадаг. Шахаагүй, GitHub дээрх data хавтастай яг ижил файлууд.
	info_dlHead: 'segül-ün ögerečilelte, toγ-a, fayil büri-yin kemǰiy-e', // Сүүлийн өөрчлөлт, тоо, файл бүрийн хэмжээ, SHA-256
	info_dlWords: 'üges', // Үгс
	info_dlEvents: 'ögerečilelte-yin büridkel', // Өөрчлөлтийн бүртгэл
	info_dlExported: 'γarγaγsan {date}', // Гаргасан: {date}
	info_dlNoExport: 'önüdür-ün öggügdel qaraqan γaraγ-a ügei', // Өнөөдрийн өгөгдөл хараахан гараагүй
	info_dlNoExportHint: 'söni-yin 3 čaγ-tu γarun-a. tere kürtel-e gitqab-ača tataγarai.', // Шөнийн 03:00 цагт (UTC) гарна. Тэр хүртэл GitHub-аас татаарай.
	info_dlGithub: 'gitqab deger-e-ki qaγulbur', // GitHub дээрх хуулбар
	info_dlGithubLead:
		'öggügdel-i söni büri gitqab-dur qaγuldaγ. tende-eče tataǰu, ögerečilelte büri-yi ni qaraǰu bolun-a.', // Өгөгдлийг шөнө бүр GitHub руу хуулдаг. Тэндээс татаж, өөрчлөлт бүрийг нь харж болно.
	info_dlZip: 'ZIP fayil tataqu', // ZIP файл татах
	info_dlRepo: 'gitqab deger-e negegekü', // GitHub дээр нээх
	info_dlLicence: 'lisēnz, ner-e durdaqu', // Лиценз, нэр дурдах
	info_dlLicenceLead:
		'ner-e-yi ni durdaγsan l bol qaγulǰu, ögerečilen, arilǰiy-a-yin ǰorilγ-a-bar basa asiγlaǰu bolun-a. eyin durdan-a uu.', // Нэрийг нь дурдсан л бол хуулж, өөрчилж, арилжааны зорилгоор ч ашиглаж болно. Ингэж дурдана уу:
	info_dlFields: 'talbur-un tailburi', // Талбарын тайлбар
	info_dlFieldsLead:
		'üge, orulčaγči, ögerečilelte büri-yin talbur-i README fayil-du tailburilaγsan.', // Үг, оролцогч, өөрчлөлт бүрийн талбарыг README файлд тайлбарласан.
	info_dlReadme: 'README ungsiqu', // README унших
	info_peopleTitle: 'orulčaγčid', // Оролцогчид
	info_peopleLead: 'toli-yi bütügeǰü bui kümüs. kümün büri-yin kigsen aǰil neite-dü ile.', // Толийг бүтээж буй хүмүүс. Хүн бүрийн хийсэн ажил нийтэд ил.
	info_peopleOrder: 'batulaγdaγsan sanal, qinaγsan üge-yin toγ-a-bar ǰiγsaγaγsan.', // Батлагдсан санал, хянасан үгийн тоогоор жагсаасан.
	info_accepted: 'batulaγdaγsan sanal', // Батлагдсан санал
	info_reviews: 'qinaγsan üge', // Хянасан үг
	info_changes: 'ögerečilelte', // Өөрчлөлт
	info_joined: 'büridkegülügsen {date}', // Бүртгүүлсэн: {date}
	info_noPeople: 'orulčaγči qaraqan alaγ-a', // Оролцогч хараахан алга
	info_noPeopleHint: 'üge, ǰasabur sanal bolγaγsan kümün ende γarun-a.', // Үг, засвар санал болгосон хүн энд гарна.
	info_role: 'erke', // Эрх
	info_roleHistory: 'erke-yin teüke', // Эрхийн түүх
	info_changedBy: 'ögerečilegsen', // Өөрчилсөн
	info_numberedNote: 'ner-e-ben bisi, dugar-iyan qaruγulqu-yi songγuγsan.', // Нэрээ биш, дугаараа харуулахыг сонгосон.
	info_scriptCyrillic: 'khirill', // Кирилл
	info_scriptLatin: 'latin', // Латин
	info_noReviews: 'qinaγsan üge alaγ-a', // Хянасан үг алга
	info_noWork: 'ögerečilelte qaraqan alaγ-a', // Өөрчлөлт хараахан алга
	info_suggestion: 'sanal', // Санал
	info_evCreate: 'sin-e üge nemegsen', // Шинэ үг нэмсэн
	info_evEdit: 'üge ǰasaγsan', // Үг зассан
	info_evSplit: 'üge salγaγsan', // Үг салгасан
	info_evOpen: 'sanal γarγaγsan', // Санал гаргасан
	info_evPropose: 'sanal-i debsigülügsen', // Саналыг дэвшүүлсэн
	info_evAccept: 'sanal batulaγsan', // Санал баталсан
	info_evReject: 'sanal-ača tataγalǰaγsan', // Саналаас татгалзсан
	info_evWithdraw: 'sanal-iyan bučaγaγsan', // Саналаа буцаасан
	info_evRole: 'erke ögerečilegsen', // Эрх өөрчилсөн
	info_evRollback: 'ögerečilelte bučaγaγsan' // Өөрчлөлт буцаасан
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
