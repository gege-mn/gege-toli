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
	info_evRollback: 'ögerečilelte bučaγaγsan', // Өөрчлөлт буцаасан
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
	log_date: '{year} on-u {month} sar-a-yin {day}', // 2026 оны 11 сарын 27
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
	spelling_noneHint: 'qaiγad üǰegerei, esebel sin-e üge sanal bolγaγarai.', // Хайгаад үзээрэй, эсвэл шинэ үг санал болгоорой.
	// Signing in and the account (account_…)
	account_signInLead: 'imeil-iyer qolbuγasu ilegen-e. tegüber nebteren-e, niγuča üge kereg ügei.', // И-мэйлээр холбоос илгээнэ. Түүгээр нэвтэрнэ, нууц үг хэрэггүй.
	account_email: 'imeil qayaγ', // И-мэйл хаяг
	account_emailHint: 'angq-a nebterebel orulčaγči bolun-a. qayaγ-i tan-u ken-dü-čü qaraγulqu ügei.', // Анх нэвтэрвэл оролцогч болно. Хаягийг тань хэнд ч харуулахгүй.
	account_sendLink: 'qolbuγasu ilegekü', // Холбоос илгээх
	account_errorEmail: 'imeil qayaγ buruγu bain-a. silγaγad daqin bičin-e üü.', // И-мэйл хаяг буруу байна. Шалгаад дахин бичнэ үү.
	account_errorLimited: 'kete olan udaγ-a qolbuγasu küsel-e. tür küliyeged daqin oruldun-a uu.', // Хэт олон удаа холбоос хүслээ. Түр хүлээгээд дахин оролдоно уу.
	account_errorTurnstile: 'kümün esekü-yi silγaǰu čidaγsan ügei. daqin oruldun-a uu.', // Хүн эсэхийг шалгаж чадсангүй. Дахин оролдоно уу.
	account_errorUnavailable:
		'imeil ilegeǰü čidaγsan ügei. kedün minut-un daraγ-a daqin oruldun-a uu.', // И-мэйл илгээж чадсангүй. Хэдэн минутын дараа дахин оролдоно уу.
	account_check: 'kümün esekü-yi silγaqu', // Хүн эсэхийг шалгах
	account_needsScript: 'egün-dü kötüči-yin JS kereg-tei. asaγaγad daqin ačiyalan-a uu.', // Үүнд JavaScript хэрэгтэй. Хөтчөөсөө асаагаад хуудсаа дахин ачаална уу.
	account_signedIn:
		'ta nebteregsen bain-a. öger-e qayaγ-iyar nebterebel ene büridkel-eče-ben γarun-a.', // Та нэвтэрсэн байна. Өөр хаягаар нэвтэрвэл энэ бүртгэлээсээ гарна.
	account_deleted:
		'büridkel-i tan-u usadqal-a. oruγuluγsan ǰüil tan-u üldeǰü, d1uγar-iyar tan-u qaraγdan-a.', // Бүртгэлийг тань устгалаа. Оруулсан зүйл тань үлдэж, дугаараар тань харагдана.
	account_sentTitle: 'imeil-iyen silγan-a uu', // И-мэйлээ шалгана уу
	account_sentLead: 'ene qayaγ uruγu nebterekü qolbuγasu ilegel-e.', // Энэ хаяг руу нэвтрэх холбоос илгээлээ.
	account_sentLeadAnon: 'ögügsen qayaγ uruγu tan-u nebterekü qolbuγasu ilegel-e.', // Өгсөн хаяг руу тань нэвтрэх холбоос илгээлээ.
	account_linkOnce: 'qolbuγasu 15 minut-un dotur-a γaγča l udaγ-a aǰillan-a.', // Холбоос 15 минутын дотор ганц л удаа ажиллана.
	account_sentMissing: 'ǰakidal iregsen ügei yu?', // Захидал ирээгүй юу?
	account_sentMissingText:
		'spam qabtasu-ban silγaγad, qayaγ-iyan ǰöb bičigsen esekü-yi qaran-a uu. kedün minut boluγad sin-e qolbuγasu abču bolun-a.', // Спам хавтсаа шалгаад, хаягаа зөв бичсэн эсэхийг харна уу. Хэдэн минут болоод шинэ холбоос авч болно.
	account_newLink: 'sin-e qolbuγasu abqu', // Шинэ холбоос авах
	account_sentDev:
		'kögǰigülülte-yin γorim-du ǰakidal yabuγulqu ügei. qolbuγasu terminal-du γarun-a.', // Хөгжүүлэлтийн горимд захидал явуулахгүй. Холбоос терминалд гарна.
	account_verifyTitle: 'gege toli-du nebterekü', // Гэгэ толинд нэвтрэх
	account_verifyLead: 'tobči-yi daruǰu nebteren-e üü.', // Товчийг дарж нэвтэрнэ үү.
	account_linkBad: 'ene qolbuγasu aǰillaqu ügei bain-a', // Энэ холбоос ажиллахгүй байна
	account_linkBadText:
		'qolbuγasu 15 minut-un dotur-a γaγča l udaγ-a aǰilladaγ. sin-e qolbuγasu abarai.', // Холбоос 15 минутын дотор ганц л удаа ажилладаг. Шинэ холбоос аваарай.
	account_blocked: 'ene büridkel-i qoriγlaγsan tula nebterejü čidaqu ügei.', // Энэ бүртгэлийг хориглосон тул нэвтэрч чадахгүй.
	account_setupTitle: 'gege toli-du tabtai moril', // Гэгэ толинд тавтай морил
	account_setupLead:
		'oruγuluγsan ǰüil büri-dü ner-e tan-u qaraγdan-a. ner-e-ben mongγul bičig-iyer ǰabal bičin-e, khirill, latin-iyar bičikü ni tan-u dur-a.', // Оруулсан зүйл бүрд нэр тань харагдана. Нэрээ монгол бичгээр заавал бичнэ, кирилл, латинаар бичих нь таны дур.
	account_partGiven: 'ner-e', // Нэр
	account_partMiddle: 'dumda ner-e', // Дунд нэр
	account_partFather: 'ečige-yin ner-e', // Эцгийн нэр
	account_partFamily: 'uruγ-un obuγ', // Ургийн овог
	account_fatherOrFamily:
		'ečige-yin ner-e, uruγ-un obuγ-un ali nige-yi esebel qoyaγula-yi ni bičin-e.', // Эцгийн нэр, ургийн овгийн аль нэгийг эсвэл хоёуланг нь бичнэ.
	account_addMiddle: 'dumda ner-e nemekü', // Дунд нэр нэмэх
	account_inBichig: 'mongγul bičig-iyer', // Монгол бичгээр
	account_inCyrillic: 'khirill-iyer', // Кириллээр
	account_inLatin: 'latin-iyar', // Латинаар
	account_errorMissing: 'ner-e-ben bičin-e üü.', // Нэрээ бичнэ үү.
	account_errorBichig: 'mongγul bičig-iyer bičin-e üü.', // Монгол бичгээр бичнэ үү.
	account_errorCyrillic: 'khirill-iyer, tomu üsüg-iyer ekileǰü bičin-e üü.', // Кириллээр, том үсгээр эхэлж бичнэ үү.
	account_errorLatin: 'latin-iyar, tomu üsüg-iyer ekileǰü bičin-e üü.', // Латинаар, том үсгээр эхэлж бичнэ үү.
	account_errorTooLong: 'qamuγ-un yeke-dü-ben 40 temdegte.', // Хамгийн ихдээ 40 тэмдэгт.
	account_errorFatherOrFamily: 'ečige-yin ner-e esebel uruγ-un obuγ-iyan bičin-e üü.', // Эцгийн нэр эсвэл ургийн овгоо бичнэ үү.
	account_errorPartsDiffer:
		'khirill, latin ner-e mongγul bičig-ün ner-e-tei adali kesüg-tei bain-a. ǰisiy-e ni, mongγul bičig-iyer ečige-yin ner-e-ben bičigsen bol khirill-iyer-čü bičin-e.', // Кирилл, латин нэр монгол бичгийн нэртэй ижил хэсэгтэй байна. Жишээ нь, монгол бичгээр эцгийн нэрээ бичсэн бол кириллээр ч бичнэ.
	account_errorInvalid: 'ner-e-yi ingǰü qadaγalaǰu čidaγsan ügei. kesüg büri-yi silγan-a uu.', // Нэрийг ингэж хадгалж чадсангүй. Хэсэг бүрийг шалгана уу.
	account_errorForm: 'temdeglegsen talbur-i ǰasan-a uu.', // Тэмдэглэсэн талбарыг засна уу.
	account_preview: 'ner-e tan-u ingǰü qaraγdan-a', // Нэр тань ингэж харагдана
	account_previewEmpty: 'ner-e-ben bičibel ende qaraγdan-a.', // Нэрээ бичвэл энд харагдана.
	account_termsShort: 'nöküčel, tobčiqan-du-ban', // Нөхцөл, товчхондоо
	account_termsLicence:
		'oruγuluγsan bükü ǰüil-iyen ken bükün-dü CC BY 4.0 licēn1z-iyer olγun-a. egün-i bučaγaǰu abqu arγ-a ügei.', // Оруулсан бүх зүйлээ хэн бүхэнд CC BY 4.0 лицензээр олгоно. Үүнийг буцааж авах аргагүй.
	account_termsHistory:
		'ögerečilelte, sanal, demǰilge, sedkigdel büri neite-dü ile, teüke-dü üleden-e.', // Өөрчлөлт, санал, дэмжлэг, сэтгэгдэл бүр нийтэд ил, түүхэнд үлдэнэ.
	account_termsShown:
		'oruγuluγsan ǰüil büri-dü ner-e tan-u qaraγdan-a. d1uγar-iyar-iyan qaraγdaqu-yi songγuǰu, küsegsen üy-e-dü-ben bučaγaǰu soliǰu bolun-a.', // Оруулсан зүйл бүрд нэр тань харагдана. Дугаараараа харагдахыг сонгож, хүссэн үедээ буцааж сольж болно.
	account_termsRead: 'nöküčel-i bütün-iyer ungsiqu', // Нөхцөлийг бүтнээр унших
	account_termsAccept:
		'oruγuluγsan ǰüil mani CC BY 4.0 licēn1z-tei, bučaγaǰu abqu arγ-a ügei-yi oilaγal-a. ner-e mani, esebel songγubal, d1uγar mani qaraγdan-a.', // Оруулсан зүйл маань CC BY 4.0 лицензтэй, буцааж авах аргагүйг ойлголоо. Нэр маань, эсвэл сонговол дугаар маань харагдана.
	account_termsRequired: 'ürgülǰilegülkü bol egün-i čaγtalan-a uu.', // Үргэлжлүүлэх бол үүнийг чагтална уу.
	account_display: 'yaγakiǰu qaraγdaqu bui?', // Яаж харагдах вэ?
	account_displayNamed: 'ner-e-ber-iyen', // Нэрээрээ
	account_displayNamedHint:
		'oruγuluγsan ǰüil-ün qaǰaγu-dur ner-e tan-u sayit, öggügdel-dü qaraγdan-a.', // Оруулсан зүйлийн хажууд нэр тань сайт, өгөгдөлд харагдана.
	account_displayNumbered: 'd1uγar-iyar-iyan', // Дугаараараа
	account_displayNumberedHint: 'd1uγar tan-u ner-e-yin orun-du qaraγdan-a.', // Дугаар тань нэрийн оронд харагдана.
	account_displaySwitch:
		'küsegsen üy-e-dü-ben soliǰu bolun-a. emün-e tataǰu abuγsan qaγulbur-tu qaγučin-iyar-iyan üleden-e.', // Хүссэн үедээ сольж болно. Өмнө татаж авсан хуулбарт хуучнаараа үлдэнэ.
	account_setupSave: 'qadaγalaγad ürgülǰilegülkü', // Хадгалаад үргэлжлүүлэх
	account_nameTitle: 'ner-e', // Нэр
	account_number: 'd1uγar', // Дугаар
	account_role: 'erke', // Эрх
	account_roleContributor: 'orulčaγči', // Оролцогч
	account_roleReviewer: 'qinaγči', // Хянагч
	account_roleEditor: 'rēdakht1ur', // Редактор
	account_roleOwner: 'eǰemsigči', // Эзэмшигч
	account_save: 'qadaγalaqu', // Хадгалах
	account_saved: 'qadaγalal-a.', // Хадгаллаа.
	account_passkeys: 'nebterekü tülkigür', // Нэвтрэх түлхүүр
	account_passkeysLead:
		'nebterekü tülkigür-i utasu, khompyü1t1ēr esebel niγuča üge-yin meneǰer tan-u qadaγalan-a. rēdakht1ur ǰasaqu-yin emün-e tegüber batulaγaǰiγulun-a.', // Нэвтрэх түлхүүрийг утас, компьютер эсвэл нууц үгийн менежер тань хадгална. Редактор засахын өмнө түүгээр баталгаажуулна.
	account_passkeysNone: 'odu-bar nebterekü tülkigür alaγ-a.', // Одоогоор нэвтрэх түлхүүр алга.
	account_passkeyName: 'tülkigür-ün ner-e', // Түлхүүрийн нэр
	account_passkeyNameHint: 'ilγaǰu tanikü-dü, ǰisiy-e ni 《aǰil-un khompyü1t1ēr》.', // Ялгаж танихад, жишээ нь «Ажлын компьютер».
	account_passkeyAdd: 'tülkigür nemekü', // Түлхүүр нэмэх
	account_passkeyAdded: 'tülkigür nemel-e.', // Түлхүүр нэмлээ.
	account_passkeyUnnamed: 'ner-e ügei tülkigür', // Нэргүй түлхүүр
	account_passkeyCreated: 'nemegsen', // Нэмсэн
	account_passkeyUsed: 'segül-dü asiγlaγsan', // Сүүлд ашигласан
	account_passkeyNeverUsed: 'asiγlaγa ügei', // Ашиглаагүй
	account_passkeyRename: 'ner-e soliqu', // Нэр солих
	account_passkeyRemove: 'qasuqu', // Хасах
	account_passkeyRemoveAsk: 'ene tülkigür-i qasuqu uu?', // Энэ түлхүүрийг хасах уу?
	account_passkeyRemoved: 'tülkigür-i qasul-a.', // Түлхүүрийг хаслаа.
	account_passkeyConfirm: 'tülkigür-iyer batulaγaǰiγulqu', // Түлхүүрээр баталгаажуулах
	account_passkeyConfirmed: 'batulaγaǰiγulul-a. 12 čaγ küčün-tei.', // Баталгаажууллаа. 12 цаг хүчинтэй.
	account_passkeyChangeFirst:
		'tülkigür nemekü, qasuqu-yin emün-e baiγ-a tülkigür-iyer-iyen batulaγaǰiγulun-a uu.', // Түлхүүр нэмэх, хасахын өмнө байгаа түлхүүрээрээ баталгаажуулна уу.
	account_passkeyUnsupported: 'ene kötüči nebterekü tülkigür-i demǰikü ügei.', // Энэ хөтөч нэвтрэх түлхүүр дэмжихгүй.
	account_passkeyCancelled: 'tülkigür-i asiγlaγsan ügei. belen bolqu-bar-iyan daqin oruldun-a uu.', // Түлхүүрийг ашигласангүй. Бэлэн болохоороо дахин оролдоно уу.
	account_passkeyFailed: 'batulaγaǰiγulǰu čidaγsan ügei. daqin oruldun-a uu.', // Баталгаажуулж чадсангүй. Дахин оролдоно уу.
	account_passkeyWaiting: 'tülkigür-i küliyeǰü bain-a', // Түлхүүр хүлээж байна…
	account_editorTitle: 'rēdakht1ur-un üiledel-dü tülkigür-iyer batulaγaǰiγulun-a', // Редакторын үйлдэлд түлхүүрээр баталгаажуулна
	account_editorNone: 'tülkigür nemeged batulaγaǰiγulun-a uu. batulaγaǰiγululta 12 čaγ küčün-tei.', // Түлхүүр нэмээд баталгаажуулна уу. Баталгаажуулалт 12 цаг хүчинтэй.
	account_editorStale:
		'tülkigür-iyer-iyen batulaγaǰiγulun-a uu. batulaγaǰiγululta 12 čaγ küčün-tei.', // Түлхүүрээрээ баталгаажуулна уу. Баталгаажуулалт 12 цаг хүчинтэй.
	account_signOutAll: 'bükü töküγerümǰi-eče γarqu', // Бүх төхөөрөмжөөс гарах
	account_signOutAllHint: 'ene bolun busud bükü töküγerümǰi-eče γarun-a.', // Энэ болон бусад бүх төхөөрөмжөөс гарна.
	account_delete: 'büridkel-iyen usadqaqu', // Бүртгэлээ устгах
	account_deleteGoes: 'imeil qayaγ, nebterelte, tülkigür, nebterekü qolbuγasu tan-u ustan-a.', // И-мэйл хаяг, нэвтрэлт, түлхүүр, нэвтрэх холбоос тань устна.
	account_deleteStays:
		'd1uγar, ner-e, oruγuluγsan bükü ǰüil tan-u CC BY 4.0 licēn1z-tei-ben teüke-dü üleden-e. d1uγar tan-u čaγašida ner-e-yin orun-du qaraγdan-a.', // Дугаар, нэр, оруулсан бүх зүйл тань CC BY 4.0 лицензтэйгээ түүхэнд үлдэнэ. Дугаар тань цаашид нэрийн оронд харагдана.
	account_deleteAgain: 'daraγ-a ni ene qayaγ-iyar nebterebel sin-e orulčaγči bolun-a.', // Дараа нь энэ хаягаар нэвтэрвэл шинэ оролцогч болно.
	account_deleteSure: 'egün-i bučaγaqu arγ-a ügei-yi oilaγal-a.', // Үүнийг буцаах аргагүйг ойлголоо.
	account_deleteSureRequired: 'usadqaqu bol egün-i čaγtalan-a uu.', // Устгах бол үүнийг чагтална уу.
	account_deleteOwner: 'eǰemsigči-yin büridkel-i usadqaqu ügei.', // Эзэмшигчийн бүртгэлийг устгахгүй.
	account_deletePasskeyFirst: 'ekileged tülkigür-iyer batulaγaǰiγulun-a uu.' // Эхлээд түлхүүрээр баталгаажуулна уу.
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
 * capitals), a message's placeholder (`{page}`, `{percent}%`) or a version
 * number (`4.0`, as in CC BY 4.0).
 */
const KEPT = /^(?:[A-Z][A-Z0-9]*|\{\w+\}%?|\d+\.\d+)$/;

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
