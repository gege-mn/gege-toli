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
 * - `,` is U+1802 and `.` is U+1803; `?` is the fullwidth U+FF1F, the only
 *   one Zuram has, and the only one that stands upright. Whole sentences end in
 *   `.`, labels and buttons do not.
 * - Numbers stay in Latin digits (`12`, `1000`), as every number on the site
 *   is: in a column they lie on their side with the words.
 * - Latin names are kept as written: those that start with a capital
 *   (`GitHub`, `SQLite`, `JSONL`, `MVS`, `CC`) and the few in `LATIN`
 *   (`gzip`). They take no suffix: write `GitHub deger-e`, not `GitHub-dur`.
 *   Placeholders (`{page}`) are kept too.
 */

import { toScript } from '@gege-mn/mongol-bichig';

const ROMAN = {
	// The site
	siteName: 'gege toli', // Гэгэ толь
	siteDescription: 'mongγul bičig-ün neγeγelte-tei toli', // Монгол бичгийн нээлттэй толь
	skipToContent: 'aγulγ-a', // Агуулга (the skip link)
	language: 'kele', // Хэл (the language menu, read out)
	languageName: 'mongγul bičig', // Монгол бичиг (how the menu names this language)
	scriptName: 'mongγul bičig', // Монгол бичиг (the script, as a label)

	// Navigation
	navLabel: 'ündüsün cēsē', // Үндсэн цэс (read out)
	navSearch: 'qaiqu', // Хайх
	navSuggestions: 'sanal', // Санал
	navChanges: 'ögerečilelte', // Өөрчлөлт
	navPeople: 'orulčaγčid', // Оролцогчид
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
	policyTitle: 'rēdakhci-yin bodulγ-a', // Редакцийн бодлого

	// The shelf, the search, the foot of the page
	shelf_label: 'qaǰaγu-yin üges', // Хажуугийн үгс
	search_placeholder: 'üge qaiqu', // Үг хайх
	search_all: 'büqü ilereče', // Бүх илэрц
	foot_parts: 'toli-yin keseg-üd', // Толийн хэсгүүд
	foot_site: 'saitu-yin qaγudasu-nuγud', // Сайтын хуудсууд
	foot_words: 'üge-yin sang', // Үгийн сан
	foot_meanings: 'udq-a, tailburi', // Утга, тайлбар
	foot_counts: 'ner-e-yin toγ-a', // Нэрийн тоо
	part_all: 'toli-yin keseg-üd', // Толийн хэсгүүд
	part_names: 'onuγaγsan ner-e', // Оноосон нэр
	part_abbreviations: 'tobčilal', // Товчлол
	home_today: 'önüdür-ün üge', // Өнөөдрийн үг
	entry_details: 'delgerenggüi', // Дэлгэрэнгүй
	entry_morePhrases: 'öger-e {count} kelelge', // Өөр {count} хэллэг
	entry_moreMeanings: 'öger-e {count} udq-a', // Өөр {count} утга
	entry_bearers: '{count} kümün', // {count} хүн
	entry_variants: 'basa inggiǰü bičideg', // Бас ингэж бичдэг
	entry_sameCountry: 'ene ulus-un öger-e ner-e', // Энэ улсын өөр нэр
	entry_about: 'üge-yin tuqai', // Үгийн тухай
	entry_meaning: 'udq-a', // Утга
	entry_phrases: 'kelelge', // Хэллэг
	entry_spelling: 'bičilge', // Бичлэг
	entry_phraseCount: '{count} kelelge', // {count} хэллэг
	entry_phraseOne: '{count} kelelge', // {count} хэллэг
	entry_findPhrase: 'kelelge qaiqu', // Хэллэг хайх
	entry_byMeaning: 'ali udq-a-bar', // Аль утгаар
	entry_otherPhrases: 'busud', // Бусад
	entry_inBichig: 'mongγul bičig-tei', // Монгол бичигтэй
	entry_noPhrase: 'eimü kelelge alaγ-a', // Ийм хэллэг алга
	entry_saidBy: '《{word}》 üge-yin kelelge-eče', // «{word}» үгийн хэллэгээс
	entry_parts: 'doturaqi üge', // Доторх үг
	entry_alike: 'adali bičilge-tei', // Ижил бичлэгтэй
	set_all: 'bügüde', // Бүгд
	set_words: 'üge', // Үг
	set_places: 'γaǰar-un ner-e', // Газрын нэр
	names_letters: 'ekin-ü üsüg-iyer', // Эхний үсгээр
	places_soums: '{count} sumu', // {count} сум
	places_districts: '{count} degürge', // {count} дүүрэг
	account_firstTerms: 'angq-a nebterekü-dü-ben nöküčel-i ǰöbsiyeren-e.', // Анх нэвтрэхдээ нөхцөлийг зөвшөөрнө.
	ed_fieldShort: 'tobčilal', // Товчлол
	ed_fieldEn: 'angγli ner-e', // Англи нэр
	ed_fieldNames: 'yaγun-u ner-e', // Юуны нэр
	ed_fieldCode: 'ulus-un khod1', // Улсын код
	ed_fieldWithin: 'qamiγ-a baidaγ', // Хаана байдаг
	ed_fieldOrigin: 'γarul', // Гарал
	ed_fieldBearers: 'ene ner-e-tei kümün', // Энэ нэртэй хүн
	ed_fieldVariantOf: 'ündüsün bičilge', // Үндсэн бичлэг
	ed_changesNothing: 'yaγu-ču öγerečilekü ügei', // Юу ч өөрчлөхгүй
	ed_restores: 'küčün ügei boluγsan üge-yi sergügen-e', // Хүчингүй болсон үгийг сэргээнэ
	ed_wordsAdd: 'tailburi bičikü', // Тайлбар бичих
	account_sessions: 'nebterelte', // Нэвтрэлт
	log_checkHint: 'kötüči tani {size} fail tataγad qesi büri-yi daqin bodun-a.', // Хөтөч тань {size} файл татаад хэш бүрийг дахин бодно.
	log_checkNone: 'silγaqu fail qaraqan alaγ-a.', // Шалгах файл хараахан алга.
	log_checking: 'silγaǰu bain-a', // Шалгаж байна
	log_stop: 'ǰoγsuγaqu', // Зогсоох
	log_checkOk: '{count} ögerečilelte bügüde taγaraǰu bain-a.', // {count} өөрчлөлт бүгд таарч байна.
	log_checkBroken: '{n} ögerečilelte taγaraqu ügei bain-a.', // {n} өөрчлөлт таарахгүй байна.
	log_checkFailed: 'fail-i tataǰu čidaγsan ügei. daqin oruldun-a uu.', // Файлыг татаж чадсангүй. Дахин оролдоно уу.
	history_state: 'tere üy-e-yin baidal', // Тэр үеийн байдал
	info_dlCounts: 'iǰil ner-e-tei kümün-ü toγ-a-yi asiγlabal eke surbulǰi-yi ni basa duraduγarai.', // Ижил нэртэй хүний тоог ашиглавал эх сурвалжийг нь бас дурдаарай:
	info_dlMeanings:
		'üge-yin udq-a edeger fail-du oruγ-a ügei. {site} saitu-yin-qi ni tus-tu-ban fail-tai, licēn1z ni-ču öger-e. ner-e-yi ni duradču, aralǰiyan-ača öger-e ǰorilγ-a-bar, iǰil licēn1z-tei-ber l asiγlan-a.', // Үгийн утга эдгээр файлд ороогүй. {site} сайтынх нь тусдаа файлтай, лиценз нь ч өөр: нэрийг нь дурдаж, арилжаанаас өөр зорилгоор, ижил лицензтэйгээр л ашиглана.
	info_dlOlder: 'emüneki sar-a-nuγud', // Өмнөх сарууд
	info_dlFields: 'talabur-ud', // Талбарууд
	info_dlId: 'd1uγar', // Дугаар
	ed_wordOrName: 'üge üü, ner-e üü?', // Үг үү, нэр үү?
	ed_partSpelling: 'bičilγe', // Бичлэг
	ed_partAbout: 'üγe-yin tuqai', // Үгийн тухай
	ed_aWord: 'üge', // Үг
	ed_aName: 'onuγaγsan ner-e', // Оноосон нэр
	ed_namesNone: 'ner-e bisi', // Нэр биш
	ed_errProper: 'ner-e büri-yi khirill-iyer, tomu üsüg-iyer ekileǰü, nigen l udaγ-a bičin-e üü.', // Нэр бүрийг кириллээр, том үсгээр эхэлж, нэг л удаа бичнэ үү.
	ed_errVariant:
		'tolin-du ene üge-yin öger-e bičilge bui. qoyaγulan-du ni baiγ-a khirill bičilge-yi qeb-iyer üledegen-e üü.', // Толинд энэ үгийн өөр бичлэг бий. Хоёуланд нь байгаа кирилл бичлэгийг хэвээр үлдээнэ үү.
	ed_errShort: 'tobčilal büri-yi khirill üsüg-iyer, nigen l udaγ-a bičin-e üü.', // Товчлол бүрийг кирилл үсгээр, нэг л удаа бичнэ үү.
	ed_errEnglish: 'latin üsüg-iyer bičin-e üü, ǰišiy-e ni Ulaanbaatar.', // Латин үсгээр бичнэ үү, жишээ нь Ulaanbaatar.
	ed_errHeld:
		'toli-yin öger-e üge egün-tei qolbuγatai bain-a. ekileged tere üge-yi ögerečilen-e üü.', // Толийн өөр үг үүнтэй холбоотой байна. Эхлээд тэр үгийг өөрчилнө үү.
	ed_addShort: 'tobčilal nemekü', // Товчлол нэмэх
	ed_shortHint: 'talabur büri-dü nigen tobčilal, ǰišiy-e ni {example}.', // Талбар бүрт нэг товчлол, жишээ нь {example}.
	ed_enHint: 'ǰöbqen γaǰar, baiγululγ-a, ner-e tomiyan-du bičin-e.', // Зөвхөн газар, байгууллага, нэр томьёонд бичнэ.
	ed_fewHave: 'tobčilal, angγli ner-e, buruγu bičilge', // Товчлол, англи нэр, буруу бичлэг
	ed_moveHint: 'songγuγ-a ügei ni ene ügen-dü üleden-e.', // Сонгоогүй нь энэ үгэнд үлдэнэ.
	ed_splitKind: 'sin-e üge-yin törül', // Шинэ үгийн төрөл
	ed_splitConfirm: 'qoyar üge-yi silγaγsan', // Хоёр үгийг шалгасан
	info_roleTools: 'erqe, qoriγ', // Эрх, хориг
	foot_face: 'üsüg-ün keb', // Үсгийн хэв
	word_saidVerified: 'γurban-ača doγuγsi ügei rēdakht1or silγaǰu batulaγsan.', // Гурваас доошгүй редактор шалгаж баталсан.
	word_saidChecked: 'rēdakht1or silγaǰu batulaγsan.', // Редактор шалгаж баталсан.
	word_saidCheckedByRule: 'rēdakht1or neitelig dürim-iyer batulaγsan.', // Редактор нийтлэг дүрмээр баталсан.
	word_saidUnchecked: 'qaraqan ken-čü silγaγ-a ügei. yekengki-dü-ben ǰöb-čü batulaγ-a ügei.', // Хараахан хэн ч шалгаагүй. Ихэнхдээ зөв ч баталгаагүй.
	ed_confirmedNote:
		'ene üge-yi rēdakht1or batulaγsan. qoyar rēdakht1or ǰöbsiyerebel l ögerečilegden-e.', // Энэ үгийг редактор баталсан. Хоёр редактор зөвшөөрвөл л өөрчлөгдөнө.
	ed_splitSecondNote:
		'ene üge-yi öger-e rēdakht1or batulaγsan tula salγalta qoyar-daqi rēdakht1or-i küliyen-e.', // Энэ үгийг өөр редактор баталсан тул салгалт хоёр дахь редакторыг хүлээнэ.
	admin_rollbackWhyConfirmed:
		'öger-e rēdakht1or batulaγsan tula ögerečilekü-dü qoyar-daqi rēdakht1or kereγtei.', // Өөр редактор баталсан тул өөрчлөхөд хоёр дахь редактор хэрэгтэй.
	admin_confirmedBy: 'batulaγsan', // Баталсан:
	admin_rejectedBy: 'küčün ügei bolγaγsan', // Хүчингүй болгосон:
	admin_confirmText: 'bičilge ni ǰöb bol batulaγarai. γurban rēdakht1or batulabal batulaγaǰin-a.', // Бичлэг нь зөв бол батлаарай. Гурван редактор баталбал баталгаажна.
	admin_confirm: 'batulaqu', // Батлах
	admin_fieldConfirm: 'silγaγsan, bičilge ni ǰöb', // Шалгасан, бичлэг нь зөв
	admin_fieldConfirmHint:
		'bičilge-yi ni ögerečilebel busud rēdakht1or-un batulaγsan ni küčün ügei bolun-a.', // Бичлэгийг нь өөрчилбөл бусад редакторын баталсан нь хүчингүй болно.
	log_typeConfirm: 'batulaγsan', // Баталсан
	ed_errSeveral: 'eimü törül qoyar-ača doγuγsi ügei üge-tei bain-a', // Ийм төрөл хоёроос доошгүй үгтэй байна
	ed_fieldPosAlso: 'öger-e üges-ün aimaγ', // Өөр үгсийн аймаг
	ed_fieldWordly: 'ündüsüten, kelen-ü ner-e', // Үндэстэн, хэлний нэр
	set_people: 'kümün-ü ner-e', // Хүний нэр
	set_bodies: 'baiγululγ-a', // Байгууллага
	set_others: 'busud ner-e', // Бусад нэр
	part_pairs: 'qorsiy-a üge', // Хоршоо үг
	part_idioms: 'keleče üge', // Хэлц үг
	part_proverbs: 'ǰüir sečen üge', // Зүйр цэцэн үг

	// Errors
	pageNotFound: 'qaγudasu oldaγsan ügei', // Хуудас олдсонгүй
	notFoundHint: 'qayiγ-iyan silγaγarai.', // Хаягаа шалгаарай.
	pageError: 'qaγudasu-yi negegejü čidaγsan ügei', // Хуудсыг нээж чадсангүй
	errorHint: 'daqin orulduγarai.', // Дахин оролдоорой.
	errorReload: 'daqin ačiyalaqu', // Дахин ачаалах
	pageForbidden: 'ene qaγudasun-du erke tani kürkü ügei', // Энэ хуудсанд эрх тань хүрэхгүй
	forbiddenHint:
		'öger-e büridkel-tei bol tegüber-iyen nebteregerei. erke yaγakiǰu abqu-yi rēdakhci-yin bodulγ-a-ača ungsiγarai.', // Өөр бүртгэлтэй бол түүгээрээ нэвтрээрэй. Эрх яаж авахыг редакцийн бодлогоос уншаарай.

	// The components
	close: 'qaγaqu', // Хаах
	done: 'boluγsan', // Болсон
	change: 'ǰasaqu', // Засах
	shortcuts: 'türgen qolbuγasu', // Түргэн холбоос
	previous: 'emüneki', // Өмнөх
	next: 'daraγaki', // Дараах
	pages: 'qaγudasu', // Хуудас (the pagination, read out)
	pageNumber: 'qaγudasu {page}', // Хуудас {page}
	optional: 'ǰabal bisi', // заавал биш

	// The review status of an entry or a suggestion

	// The admin pages
	admin_navLabel: 'uduridulγ-a-yin cēsē', // Удирдлагын цэс
	admin_navOverview: 'toimu', // Тойм
	admin_navPeople: 'qümüs', // Хүмүүс
	admin_navRollback: 'bučaγaqu', // Буцаах
	admin_setupTitle: 'eqileγed büridqel-iyen γüičeγen-e üü', // Эхлээд бүртгэлээ гүйцээнэ үү
	admin_setupText:
		'ende-eče yaγu-ču öγerečilekü-yin emün-e ner-e-ben oruγulǰu, nöqüčel-i ǰöbsiyeren-e üü.', // Эндээс юу ч өөрчлөхийн өмнө нэрээ оруулж, нөхцөлийг зөвшөөрнө үү.
	admin_setupAction: 'büridqel γüičeγeqü', // Бүртгэл гүйцээх
	admin_passkeyTitle: 'tülqiγür-iyer batulaγaǰiγulun-a uu', // Түлхүүрээр баталгаажуулна уу
	admin_passkeyText:
		'ende öγerečilelte büri-dü seγül-ün 12 čaγ-tu batulaγaǰiγuluγsan tülqiγür qereγtei. tegün ügei-ber ǰöbqen qaraǰu bolun-a.', // Энд өөрчлөлт бүрт сүүлийн 12 цагт баталгаажуулсан түлхүүр хэрэгтэй. Түүнгүйгээр зөвхөн харж болно.
	admin_passkeyAction: 'tülqiγür-iyer batulaγaǰiγulqu', // Түлхүүрээр баталгаажуулах
	admin_peopleTitle: 'qümüs', // Хүмүүс
	admin_statBlocked: 'qoriγlaγsan', // Хориглосон
	admin_awaitingTitle: 'tan-i qüliyeǰü bain-a', // Таныг хүлээж байна
	admin_awaitingHint:
		'öγer-e rēdakht1or qüseγsen. qoyar-daqi rēdakht1or ǰöbsiyereqü qürtel-e yaγu-ču öγerečileγdeqü üγei.', // Өөр редактор хүссэн. Хоёр дахь редактор зөвшөөрөх хүртэл юу ч өөрчлөгдөхгүй.
	admin_awaitingEmpty: 'tan-i qüliyeǰü bui ǰüil alaγ-a', // Таныг хүлээж буй зүйл алга
	admin_mineTitle: 'tan-u qüselte', // Таны хүсэлт
	admin_mineHint: 'öγer-e rēdakht1or ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Өөр редактор зөвшөөрөхийг хүлээж байна.
	admin_open: 'neγeγeqü', // Нээх
	admin_candidatesTitle: 'erqe aqiγulǰu bolqu qümüs', // Эрх ахиулж болох хүмүүс
	admin_candidatesHint:
		'olan sanal-i ni küliyen abuγsan orulčaγči, büqü qinaγči. yaγu dutaγu-yi ni qaǰaγuda ni bičil-e.', // Олон саналыг нь хүлээн авсан оролцогч, бүх хянагч. Юу дутууг нь хажууд нь бичлээ.
	admin_candidatesEmpty: 'daraγ-a-yin erqe-dü oiraduγsan qümün alaγ-a', // Дараагийн эрхэд ойртсон хүн алга
	admin_eligible: 'erqe aqiγulǰu bolun-a', // Эрх ахиулж болно
	admin_notYet: 'dutaγu', // Дутуу:
	admin_recentTitle: 'seγül-ün erqe-yin öγerečilelte', // Сүүлийн эрхийн өөрчлөлт
	admin_recentEmpty: 'erqe ögerečilegdege ügei bain-a', // Эрх өөрчлөгдөөгүй байна
	admin_askedBy: 'qüseγsen', // хүссэн:
	admin_by: 'qiγsen', // хийсэн:
	admin_requestMakeEditor: 'rēdakht1or bolγaqu', // Редактор болгох
	admin_requestDemote: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_requestBlock: 'qoriγlaqu', // Хориглох
	admin_requestUnblock: 'qoriγ čučalaqu', // Хориг цуцлах
	admin_thresholdAccepted: 'küliyen abuγsan sanal', // Хүлээн авсан санал
	admin_thresholdShare: 'küliyen abuγsan qubi', // Хүлээн авсан хувь
	admin_thresholdDays: 'angqan-u sanal-ača qoisi edür', // Анхны саналаас хойш өдөр
	admin_thresholdDaysAsReviewer: 'qinaγči boluγsan-ača qoisi edür', // Хянагч болсноос хойш өдөр
	admin_thresholdVerified: 'qauli yosun-u ner-e-yi silγaγsan', // Хууль ёсны нэрийг шалгасан
	admin_met: 'qangγaγsan', // хангасан
	admin_unmet: 'qangγaγ-a üγei', // хангаагүй
	admin_errorForbidden: 'eγün-i ta qiǰü bolqu üγei.', // Үүнийг та хийж болохгүй.
	admin_errorNotFound: 'oldaγsan üγei.', // Олдсонгүй.
	admin_errorInvalid: 'may1iγtu-du aldaγ-a bain-a.', // Маягтад алдаа байна.
	admin_errorState: 'odu eγün-i qiǰü bolqu üγei.', // Одоо үүнийг хийж болохгүй.
	admin_errorStale: 'tan-i qaraǰu baiqu-du öγerečileγdeγsen. daqin qaraγad siidün-e üü.', // Таныг харж байхад өөрчлөгдсөн. Дахин хараад шийднэ үү.
	admin_errorUnchanged: 'yaγu-ču öγerečileγdeqü üγei.', // Юу ч өөрчлөгдөхгүй.
	admin_errorDuplicate: 'eimü qüselte ali kedüin neγeγelte-tei bain-a.', // Ийм хүсэлт аль хэдийн нээлттэй байна.
	admin_errorSameEditor: 'qoyar-daqi rēdakht1or öγer-e qümün bain-a.', // Хоёр дахь редактор өөр хүн байна.
	admin_errorTooLarge: 'qetü yeqe bain-a.', // Хэт их байна.
	admin_errorLimited: 'qetü olan udaγ-a ilegel-e. tür qüliyeged daqin oruldun-a uu.', // Хэт олон удаа илгээлээ. Түр хүлээгээд дахин оролдоно уу.
	admin_errorTampered:
		'may1iγtu ende qaraγuluγsan tölübleγe-tei taγaraqu ügei bain-a. yaγu bolqu-yi daqin qaran-a uu.', // Маягт энд харуулсан төлөвлөгөөтэй таарахгүй байна. Юу болохыг дахин харна уу.
	admin_errorExpired: 'tölübleγe qaγučiraγsan. sinečilegsen-i ungsiγad aǰillaγulun-a uu.', // Төлөвлөгөө хуучирсан. Шинэчилснийг уншаад ажиллуулна уу.
	admin_errorOutdated:
		'qaraγsan-ača tan-u qoisi öγerečilelte γaruγsan. sin-e tölübleγe-yi daqin ungsin-a uu.', // Харснаас тань хойш өөрчлөлт гарсан. Шинэ төлөвлөгөөг дахин уншина уу.
	admin_problemOwn: 'öber-ün-iyen öγerečilelte-yi bučaγaǰu bolqu üγei.', // Өөрийнхөө өөрчлөлтийг буцааж болохгүй.
	admin_problemOwner: 'erqileγči-yin öγerečilelte-yi bučaγaǰu bolqu üγei.', // Эрхлэгчийн өөрчлөлтийг буцааж болохгүй.
	admin_problemWindow: 'daγusqu čaγ-i eqileqü čaγ-ača qoisi songγun-a uu.', // Дуусах цагийг эхлэх цагаас хойш сонгоно уу.
	admin_problemMany: 'qetü olan öγerečilelte bain-a. quγučaγ-a-yi boγunisqan-a uu.', // Хэт олон өөрчлөлт байна. Хугацааг богиносгоно уу.
	admin_problemOpen:
		'ene qümün-ü tuqai qüselte neγeγelte-tei bain-a. eqileγed teγün-i siidün-e üü.', // Энэ хүний тухай хүсэлт нээлттэй байна. Эхлээд түүнийг шийднэ үү.
	admin_problemAsker: 'qüselte γarγaγsan qümün odu rēdakht1or bisi. qüselte-eče tataγalǰan-a uu.', // Хүсэлт гаргасан хүн одоо редактор биш. Хүсэлтээс татгалзана уу.
	admin_problemEligible: 'šaγardalγ-a-yi ni qangγaγ-a üγei bain-a.', // Шаардлагыг нь хангаагүй байна.
	admin_reason: 'siltaγan', // Шалтгаан
	admin_reasonHint: 'öγerečilelte-tei qamtu qadaγalan-a. 1000 temdegtü qürtel-e.', // Өөрчлөлттэй хамт хадгална. 1000 тэмдэгт хүртэл.
	admin_cancel: 'boliqu', // Болих
	admin_searchLabel: 'd1uγar esebel ner-e', // Дугаар эсвэл нэр
	admin_searchHint: 'd1uγar, esebel ner-e-yin qeseγ. ali-ču bičiγ-iyer bolun-a.', // Дугаар, эсвэл нэрийн хэсэг. Аль ч бичгээр болно.
	admin_filterRole: 'erqe', // Эрх
	admin_filterBlock: 'qoriγ', // Хориг
	admin_filterAll: 'büγüde', // Бүгд
	admin_filterBlocked: 'qoriγlaγsan', // Хориглосон
	admin_filterNotBlocked: 'qoriγlaγ-a ügei', // Хориглоогүй
	admin_search: 'qaiqu', // Хайх
	admin_peopleEmpty: 'büridqeγülüγsen qümün alaγ-a', // Бүртгүүлсэн хүн алга
	admin_peopleNone: 'toqiraqu qümün alaγ-a', // Тохирох хүн алга
	admin_peopleNoneHint: 'd1uγar-iyar, esebel ner-e-yin čöγeγen üsüγ-iyer qaiγad üǰegerei.', // Дугаараар, эсвэл нэрийн цөөн үсгээр хайгаад үзээрэй.
	admin_blocked: 'qoriγlaγsan', // Хориглосон
	admin_unblocked: 'qoriγ čučalaγsan', // Хориг цуцалсан
	admin_deleted: 'büridqel usadqaγsan', // Бүртгэл устгасан
	admin_shownByNumber: 'd1uγar-iyar qaraγdan-a', // Дугаараар харагдана
	admin_joined: 'büridqeγülüγsen', // Бүртгүүлсэн
	admin_newest: 'sin-e uruγu', // Шинэ рүү
	admin_older: 'qaγučin uruγu', // Хуучин руу
	admin_nameChecked: 'ner-e-yi silγaγsan', // Нэрийг шалгасан
	admin_publicProfile: 'neite-yin qaγudasu', // Нийтийн хуудас
	admin_rollbackThem: 'öγerečilelte-yi ni bučaγaqu', // Өөрчлөлтийг нь буцаах
	admin_donePromoted: 'erqe-yi aqiγulul-a.', // Эрхийг ахиуллаа.
	admin_doneRequested: 'qüselte ileγel-e. qoyar-daqi rēdakht1or ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Хүсэлт илгээлээ. Хоёр дахь редактор зөвшөөрөхийг хүлээж байна.
	admin_doneDemoted: 'erqe-yi baγuraγulul-a.', // Эрхийг бууруллаа.
	admin_doneBlocked: 'qoriγlaǰu, büqü töqüγeremǰi-eče γarγal-a.', // Хориглож, бүх төхөөрөмжөөс гаргалаа.
	admin_doneUnblocked: 'qoriγ-i čučalal-a.', // Хоригийг цуцаллаа.
	admin_doneRoleSet: 'erqe-yi toγtaγal-a.', // Эрхийг тогтоолоо.
	admin_doneAgreed: 'ǰöbsiyereǰü, qüselte-yi beyeleγülül-e.', // Зөвшөөрч, хүсэлтийг биелүүллээ.
	admin_doneCancelled: 'qüselte-yi qaγal-a.', // Хүсэлтийг хаалаа.
	admin_donePasskeysCleared: 'tülqiγür-i ni usadqaǰu, büqü töqüγeremǰi-eče γarγal-a.', // Түлхүүрийг нь устгаж, бүх төхөөрөмжөөс гаргалаа.
	admin_doneVerified: 'ner-e-yi silγaγsan γeǰü temdeglel-e.', // Нэрийг шалгасан гэж тэмдэглэлээ.
	admin_doneUnverified: 'ner-e silγaγsan temdeγ-i čučalal-a.', // Нэр шалгасан тэмдгийг цуцаллаа.
	admin_doneNameChanged: 'ner-e-yi solil-a.', // Нэрийг солилоо.
	admin_promoteReviewerTitle: 'qinaγči bolγaqu', // Хянагч болгох
	admin_promoteEditorTitle: 'rēdakht1or bolγaqu', // Редактор болгох
	admin_pointReviewer:
		'qinaγči sanal-i debsiγülǰü, spam, dabqurdaγsan sanal-ača tataγalǰaǰu, sedqiγdel niγun-a.', // Хянагч саналыг дэвшүүлж, спам, давхардсан саналаас татгалзаж, сэтгэгдэл нууна.
	admin_pointEditor:
		'rēdakht1or sanal siidčü, üge-yi ǰasaǰu, batulaǰu, küčün ügei bolγaǰu, qümüs-ün erqe-yi uduridun-a.', // Редактор санал шийдэж, үгийг засаж, баталж, хүчингүй болгож, хүмүүсийн эрхийг удирдана.
	admin_pointRequest: 'qoyar-daqi rēdakht1or ǰöbsiyerebel l öγerečileγden-e.', // Хоёр дахь редактор зөвшөөрвөл л өөрчлөгдөнө.
	admin_pointPublic:
		'erqe-yin öγerečilelte neite-dü qaraγdan-a. siltaγan-tai tani qamtu büridqel-dü orun-a.', // Эрхийн өөрчлөлт нийтэд харагдана. Шалтгаантай тань хамт бүртгэлд орно.
	admin_pointNotEligible:
		'šaγardalγ-a-yi bürin qangγaγ-a üγei tula erqe-yi ni aqiγulǰu bolqu üγei.', // Шаардлагыг бүрэн хангаагүй тул эрхийг нь ахиулж болохгүй.
	admin_promote: 'erqe aqiγulqu', // Эрх ахиулах
	admin_askSecond: 'qoyar-daqi rēdakht1or-ača qüseqü', // Хоёр дахь редактороос хүсэх
	admin_pointDemote: 'erqe-ber-iyen qideγ baiγsan ǰüil-iyen siγud qiǰü čidaqu üγei bolun-a.', // Эрхээрээ хийдэг байсан зүйлээ шууд хийж чадахгүй болно.
	admin_demoteTo: 'sin-e erqe', // Шинэ эрх
	admin_demote: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_pointBlock: 'saitu-du yaγu-ču qiǰü čidaqu üγei, büqü töqüγeremǰi-eče γarun-a.', // Сайтад юу ч хийж чадахгүй, бүх төхөөрөмжөөс гарна.
	admin_pointPrivate:
		'ene neite-dü qaraγdaqu üγei, büridqel-dü oruqu üγei. siltaγan-i ni ǰöbqen rēdakht1or-ud qaran-a.', // Энэ нийтэд харагдахгүй, бүртгэлд орохгүй. Шалтгааныг нь зөвхөн редакторууд харна.
	admin_blockReasonHint: 'niγuča. ǰöbken rēdakht1or-ud qaran-a. 1000 temdegtü qürtel-e.', // Нууц: зөвхөн редакторууд харна. 1000 тэмдэгт хүртэл.
	admin_block: 'qoriγlaqu', // Хориглох
	admin_pointUnblock: 'daqin nebtereǰü, orulčaǰu bolun-a.', // Дахин нэвтэрч, оролцож болно.
	admin_unblock: 'qoriγ čučalaqu', // Хориг цуцлах
	admin_pointSetRole: 'ǰöbqen erqileγči-yin erqe šaγardalγ-a, qoyar-daqi rēdakht1or qereγ üγei.', // Зөвхөн эрхлэгчийн эрх: шаардлага, хоёр дахь редактор хэрэггүй.
	admin_setRoleTo: 'erqe', // Эрх
	admin_setRole: 'erqe toγtaγaqu', // Эрх тогтоох
	admin_agreeTitle: 'qoyar-daqi rēdakht1or-iyar ǰöbsiyereqü', // Хоёр дахь редактороор зөвшөөрөх
	admin_pointAgree: 'qüseγsen siltaγan-tai ni siγud beyelen-e.', // Хүссэн шалтгаантай нь шууд биелнэ.
	admin_agree: 'ǰöbsiyereqü', // Зөвшөөрөх
	admin_withdrawTitle: 'qüselte-ben bučaγaǰu abqu', // Хүсэлтээ буцааж авах
	admin_declineTitle: 'qüselte-eče tataγalǰaqu', // Хүсэлтээс татгалзах
	admin_pointCancel: 'teden-dü yaγu-ču öγerečileγdeqü üγei. daqin qüseǰü bolun-a.', // Тэдэнд юу ч өөрчлөгдөхгүй. Дахин хүсэж болно.
	admin_withdraw: 'bučaγaǰu abqu', // Буцааж авах
	admin_decline: 'tataγalǰaqu', // Татгалзах
	admin_clearTitle: 'tülqiγür-i ni usadqaqu', // Түлхүүрийг нь устгах
	admin_pointClear: 'büqü tülqiγür-i ni usadqaǰu, büqü töqüγeremǰi-eče γarγan-a.', // Бүх түлхүүрийг нь устгаж, бүх төхөөрөмжөөс гаргана.
	admin_pointClearAfter: 'čaqim siudan-iyar daqin nebtereǰü, sin-e tülqiγür nemen-e.', // Цахим шуудангаар дахин нэвтэрч, шинэ түлхүүр нэмнэ.
	admin_pointClearWho:
		'qüselte-yi yaγ tere qümün γarγaγsan γedeγ-tü iteγel-tei bol l usadqan-a uu. čaqim siudan-i ni ungsidaγ qen-čü daraγ-a ni sin-e tülqiγür nemeǰü čidan-a.', // Хүсэлтийг яг тэр хүн гаргасан гэдэгт итгэлтэй бол л устгана уу. Цахим шууданг нь уншдаг хэн ч дараа нь шинэ түлхүүр нэмж чадна.
	admin_clearReasonHint: 'yaγaqiǰu qüseγsen, tere qümün mön γedeγ-i yaγaqiǰu medeγsen. niγuča.', // Яаж хүссэн, тэр хүн мөн гэдгийг яаж мэдсэн. Нууц.
	admin_clear: 'tülqiγür usadqaqu', // Түлхүүр устгах
	admin_verifyTitle: 'qauli yosun-u ner-e-yi silγaγsan γeǰü temdeγleqü', // Хууль ёсны нэрийг шалгасан гэж тэмдэглэх
	admin_pointVerify: 'ner-e-yi ni alban bičiγ-tei tulγaǰu silγaγsan.', // Нэрийг нь албан бичигтэй тулгаж шалгасан.
	admin_pointVerifyWhy: 'rēdakht1or bolqu-du eγün-i šaγardadaγ.', // Редактор болоход үүнийг шаарддаг.
	admin_pointVerifyEditor: 'egün-eče qoisi ner-e-ben alban bičig ügei soliǰu čidaqu ügei.', // Үүнээс хойш нэрээ албан бичиггүй сольж чадахгүй.
	admin_verify: 'ner-e silγaγsan γeǰü temdeγleqü', // Нэр шалгасан гэж тэмдэглэх
	admin_unverifyTitle: 'ner-e silγaγsan temdeγ-i čučalaqu', // Нэр шалгасан тэмдгийг цуцлах
	admin_pointUnverify: 'ner-e-yi daqin silγaǰu temdeγleqü qürtel-e rēdakht1or bolǰu čidaqu üγei.', // Нэрийг дахин шалгаж тэмдэглэх хүртэл редактор болж чадахгүй.
	admin_pointUnverifyEditor:
		'rēdakht1or keb-iyer üledeǰü, daqin silγaqu kürtel-e ner-e-ben alban bičig ügei soliǰu čidan-a.', // Редактор хэвээр үлдэж, дахин шалгах хүртэл нэрээ албан бичиггүй сольж чадна.
	admin_unverify: 'temdeγ-i čučalaqu', // Тэмдгийг цуцлах
	admin_requestName: 'ner-e soliqu', // Нэр солих
	admin_proofOpen: 'alban bičig-i negegekü', // Албан бичгийг нээх
	admin_proofPasskey: 'alban bičig-i qaraqu bol tülkigür-iyer batulaγaǰiγulun-a uu.', // Албан бичгийг харах бол түлхүүрээр баталгаажуулна уу.
	admin_pointNameCompare: 'sin-e ner-e alban bičig-tei yaγ taγaraǰu baiγ-a-yi silγaγarai.', // Шинэ нэр албан бичигтэй яг таарч байгааг шалгаарай.
	admin_pointNameAccept: 'ner-e ni siγud soliγdaǰu, fail-i usadqan-a.', // Нэр нь шууд солигдож, файлыг устгана.
	admin_pointNameDecline: 'ner-e ni keb-iyer üledeǰü, fail-i usadqan-a. daqin ilegeǰü bolun-a.', // Нэр нь хэвээр үлдэж, файлыг устгана. Дахин илгээж болно.
	admin_declineNameHint: 'ilegegsen kümün ni ungsin-a. 1000 temdegtü kürtel-e.', // Илгээсэн хүн нь уншина. 1000 тэмдэгт хүртэл.
	admin_actionsTitle: 'qiǰü bolqu ǰüil', // Хийж болох зүйл
	admin_noActions: 'ende öγerečileqü ǰüil alaγ-a', // Энд өөрчлөх зүйл алга
	admin_noActionsSelf: 'ene bol ta. öber-ün-iyen erqe-yi ögerečileǰü bolqu üγei.', // Энэ бол та. Өөрийнхөө эрхийг өөрчилж болохгүй.
	admin_noActionsOwner: 'erqileγči-yin erqe-yi qen-čü ögerečileǰü bolqu üγei.', // Эрхлэгчийн эрхийг хэн ч өөрчилж болохгүй.
	admin_blockedTitle: 'qoriγlaγsan', // Хориглосон
	admin_reasonPrivate: 'siltaγan-i ǰöbqen rēdakht1or-ud qaran-a.', // Шалтгааныг зөвхөн редакторууд харна.
	admin_towardReviewer: 'qinaγči bolqu-du', // Хянагч болоход
	admin_towardEditor: 'rēdakht1or bolqu-du', // Редактор болоход
	admin_statsTitle: 'qiγsen aǰil', // Хийсэн ажил
	admin_statSuggested: 'sanal', // Санал
	admin_statAccepted: 'küliyen abuγsan', // Хүлээн авсан
	admin_statRejected: 'tataγalǰaγsan', // Татгалзсан
	admin_statWithdrawn: 'bučaγaǰu abuγsan', // Буцааж авсан
	admin_statOpen: 'siidüge ügei', // Шийдээгүй
	admin_statDecisions: 'siidbüri', // Шийдвэр
	admin_statVotes: 'demǰigsen, eserγüčeγsen', // Дэмжсэн, эсэргүүцсэн
	admin_statComments: 'sedqiγdel', // Сэтгэгдэл
	admin_statPasskeys: 'tülqiγür', // Түлхүүр
	admin_roleHistory: 'erqe-yin teüqe', // Эрхийн түүх
	admin_roleHistoryEmpty: 'erqe ni öγerečileγdeǰü baiγ-a üγei', // Эрх нь өөрчлөгдөж байгаагүй
	admin_privateHistory: 'qoriγ, tülqiγür-ün öγerečilelte', // Хориг, түлхүүрийн өөрчлөлт
	admin_privateHistoryHint: 'neite-dü qaraγdaqu üγei. ǰöbqen rēdakht1or-ud qaran-a.', // Нийтэд харагдахгүй. Зөвхөн редакторууд харна.
	admin_passkeysCleared: 'tülqiγür usadqaγsan', // Түлхүүр устгасан
	admin_rollbackTitle: 'öγerečilelte bučaγaqu', // Өөрчлөлт буцаах
	admin_rollbackLead:
		'niγen qümün-ü todurqai quγučaγan-du qiγsen öγerečilelte-yi bučaγan-a. eqileγed yaγ yaγu bolqu-yi qaraγad daraγ-a ni aǰillaγulun-a.', // Нэг хүний тодорхой хугацаанд хийсэн өөрчлөлтийг буцаана. Эхлээд яг юу болохыг хараад дараа нь ажиллуулна.
	admin_rollbackWho: 'orulčaγči-yin d1uγar', // Оролцогчийн дугаар
	admin_rollbackWhoHint: 'öγerečilelte-yi ni bučaγaqu qümün-ü d1uγar.', // Өөрчлөлтийг нь буцаах хүний дугаар.
	admin_rollbackWhoInvalid: 'orulčaγči-yin d1uγar bičin-e üü.', // Оролцогчийн дугаар бичнэ үү.
	admin_rollbackFrom: 'eqileqü', // Эхлэх
	admin_rollbackTo: 'daγusqu', // Дуусах
	admin_rollbackTimeHint: 'ulaγanbaγatur-un čaγ-iyar. eqileqü čaγ orun-a, daγusqu čaγ oruqu üγei.', // Улаанбаатарын цагаар. Эхлэх цаг орно, дуусах цаг орохгүй.
	admin_rollbackTimeInvalid: 'ongnaγ-a, čaγ bičin-e üü.', // Огноо, цаг бичнэ үү.
	admin_rollbackDry: 'yaγu bolqu-yi qaraqu', // Юу болохыг харах
	admin_rollbackLocked:
		'yaγu bolqu-yi qaraqu-du seγül-ün 12 čaγ-tu batulaγaǰiγuluγsan tülqiγür qereγtei.', // Юу болохыг харахад сүүлийн 12 цагт баталгаажуулсан түлхүүр хэрэгтэй.
	admin_rollbackPlanTitle: 'yaγu bolqu', // Юу болох
	admin_rollbackRestore: 'serγüγen-e', // Сэргээнэ
	admin_rollbackRestoreHint:
		'üγe büri teden-ü angq-a öγerečileqü-eče emüneqi baidal-du-ban orun-a. öbersed-ün ni nemeγsen üγe-yi küčün ügei bolγan-a.', // Үг бүр тэдний анх өөрчлөхөөс өмнөх байдалдаа орно. Өөрсдийн нь нэмсэн үгийг хүчингүй болгоно.
	admin_rollbackNoRestore: 'öγerečileγdeqü üγe alaγ-a', // Өөрчлөгдөх үг алга
	admin_rollbackCreated: 'öber-iyen nemeγsen tula küčün ügei bolun-a', // Өөрөө нэмсэн тул хүчингүй болно
	admin_rollbackUndoes: 'bučaγan-a', // Буцаана
	admin_rollbackSkipped: 'alγasan-a', // Алгасна
	admin_rollbackSkippedHint: 'qeb-iyer üleden-e. šaγardalγ-a-tai bol γar-iyar ǰasan-a uu.', // Хэвээр үлдэнэ. Шаардлагатай бол гараар засна уу.
	admin_rollbackWhyLater:
		'teden-eče qoisi öγer-e qümün öγerečilegsen, esebel quγučaγan-u daraγ-a öbersed-iyen öγerečilegsen.', // Тэднээс хойш өөр хүн өөрчилсөн, эсвэл хугацааны дараа өөрсдөө өөрчилсөн.
	admin_rollbackLeaves: 'üledeγeqü', // Үлдээх
	admin_rollbackLater: 'daraγ-a-yin öγerečilelte', // Дараагийн өөрчлөлт
	admin_rollbackUnchanged: 'ali kedüin qaγučin-iyar-iyan', // Аль хэдийн хуучнаараа
	admin_rollbackUnchangedHint:
		'öγerečilelte-nüγüd ni bey-e bey-e-ben arilγaγsan tula bičiqü ǰüil alaγ-a.', // Өөрчлөлтүүд нь бие биенээ арилгасан тул бичих зүйл алга.
	admin_rollbackSuggestions: 'tataγalǰaqu sanal', // Татгалзах санал
	admin_rollbackSuggestionsHint:
		'teden-ü ene quγučaγan-du neγeγeγsen, siidüge ügei sanal, basa teden-ü ǰöbsiyereγsen-čü qoyar-daqi rēdakht1or-i qüliyeǰü bui sanal.', // Тэдний энэ хугацаанд нээсэн, шийдээгүй санал, бас тэдний зөвшөөрсөн ч хоёр дахь редакторыг хүлээж буй санал.
	admin_rollbackComments: 'niγuqu sedqiγdel', // Нуух сэтгэгдэл
	admin_rollbackCommentsHint:
		'teden-ü ene quγučaγan-du bičigsen sedqiγdel. daraγ-a ni daqin qaraγulǰu bolun-a.', // Тэдний энэ хугацаанд бичсэн сэтгэгдэл. Дараа нь дахин харуулж болно.
	admin_rollbackRequests: 'čučalaqu qüselte', // Цуцлах хүсэлт
	admin_rollbackRequestsHint:
		'teden-ü ene quγučaγan-du γarγaγsan, qoyar-daqi rēdakht1or-i qüliyeǰü bui qüselte.', // Тэдний энэ хугацаанд гаргасан, хоёр дахь редакторыг хүлээж буй хүсэлт.
	admin_rollbackCommentsHidden: 'niγuγsan sedqiγdel', // Нуусан сэтгэгдэл
	admin_rollbackRequestsCancelled: 'čučalaγsan qüselte', // Цуцалсан хүсэлт
	admin_rollbackNothing: 'bučaγaqu ǰüil alaγ-a', // Буцаах зүйл алга
	admin_rollbackRunTitle: 'bučaγalta-yi aǰillaγulqu', // Буцаалтыг ажиллуулах
	admin_rollbackPointExact:
		'deger-e qaraγuluγsan-i bügüde-yi ni niγen udaγ-a kin-e. tegün-eče qoisi öγerečilelte γaruγsan bol ǰoγsuγad sin-e tölübleγe-yi qaraγulun-a.', // Дээр харуулсныг бүгдийг нь нэг удаа хийнэ. Түүнээс хойш өөрчлөлт гарсан бол зогсоод шинэ төлөвлөгөөг харуулна.
	admin_rollbackPointKept: 'yaγu-ču usadqu üγei. bučaγaγsan öγerečilelte büri teüken-dü üleden-e.', // Юу ч устахгүй. Буцаасан өөрчлөлт бүр түүхэнд үлдэнэ.
	admin_rollbackPointReason: 'bučaγalta-yin bičiqü öγerečilelte büri-dü siltaγan qamtu orun-a.', // Буцаалтын бичих өөрчлөлт бүрт шалтгаан хамт орно.
	admin_rollbackCode: 'sanal-ača tataγalǰaqu siltaγan', // Саналаас татгалзах шалтгаан
	admin_rollbackRun: 'bučaγaqu', // Буцаах
	admin_rollbackDone: 'öγerečilelte-nüγüd-i bučaγal-a.', // Өөрчлөлтүүдийг буцаалаа.
	admin_rollbackEvent: 'büridqel-dü qaraqu', // Бүртгэлд харах
	admin_rollbackEntriesChanged: 'öγerečilegsen üγe', // Өөрчилсөн үг
	admin_rollbackSuggestionsRejected: 'tataγalǰaγsan sanal', // Татгалзсан санал
	admin_rollbackEventsUndone: 'bučaγaγsan öγerečilelte', // Буцаасан өөрчлөлт
	admin_rollbackEventsSkipped: 'üledeγeγsen öγerečilelte', // Үлдээсэн өөрчлөлт
	admin_rollbackAnother: 'öγer-e bučaγalta', // Өөр буцаалт
	admin_version: 'qubilburi', // Хувилбар
	admin_replacedBy: 'orun-du ni oruγsan üge', // Оронд нь орсон үг:
	admin_entryPublic: 'üγe-yin qaγudasu', // Үгийн хуудас
	admin_entryHistory: 'teüqe', // Түүх
	admin_entryApplied: 'qadaγalal-a.', // Хадгаллаа.
	admin_entryPending: 'ileγel-e. qoyar-daqi rēdakht1or ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Илгээлээ. Хоёр дахь редактор зөвшөөрөхийг хүлээж байна.
	admin_entryOpenSuggestion: 'sanal-i neγeγeqü', // Саналыг нээх
	admin_secondTitle: 'ene üge-yi öger-e rēdakht1or batulaγsan', // Энэ үгийг өөр редактор баталсан
	admin_secondText:
		'öγerečilelte tani siγud oruqu üγei. tan-u küliyen abuγsan sanal bolǰu, qoyar-daqi rēdakht1or-i qüliyen-e.', // Өөрчлөлт тань шууд орохгүй. Таны хүлээн авсан санал болж, хоёр дахь редакторыг хүлээнэ.
	admin_secondOwner:
		'ene üge-yi öger-e rēdakht1or batulaγsan. ta erqileγči tula ögerečilelte tani siγud orun-a.', // Энэ үгийг өөр редактор баталсан. Та эрхлэгч тул өөрчлөлт тань шууд орно.
	admin_waitingTitle: 'qoyar-daqi rēdakht1or-i qüliyeǰü bain-a', // Хоёр дахь редакторыг хүлээж байна
	admin_waitingHint: 'öγer-e rēdakht1or sanal-un qaγudasun-du ǰöbsiyereǰü bolun-a.', // Өөр редактор саналын хуудсанд зөвшөөрч болно.
	admin_acceptedBy: 'küliyen abuγsan', // Хүлээн авсан:
	admin_editTitle: 'ǰasaqu', // Засах
	admin_fieldReplacedBy: 'orun-du ni oruγsan üge', // Оронд нь орсон үг
	admin_fieldReplacedByHint:
		'orun-du ni oruγsan üge-yin d1uγar-i bičin-e. baiqu ügei bol qoγusun üledegen-e.', // Оронд нь орсон үгийн дугаарыг бичнэ. Байхгүй бол хоосон үлдээнэ.
	admin_save: 'qadaγalaqu', // Хадгалах
	admin_fileForSecond: 'qoyar-daqi rēdakht1or-tu ileγeqü', // Хоёр дахь редакторт илгээх
	admin_rejectTitle: 'üγe-yi küčün ügei bolγaqu', // Үгийг хүчингүй болгох
	admin_pointReject:
		'küčün ügei üγe tolin-du üledeǰü, orun-du ni oruγsan üγe baibal teγün uruγu ǰiγan-a.', // Хүчингүй үг толинд үлдэж, оронд нь орсон үг байвал түүн рүү заана.
	admin_reject: 'küčün ügei bolγaqu', // Хүчингүй болгох
	admin_split: 'üγe-yi salγaqu', // Үгийг салгах

	// The pages about the site, the downloads and the contributors
	info_aboutTitle: 'gege toli-yin tuqai', // Гэгэ толийн тухай
	info_policyTitle: 'rēdakhci-yin bodulγ-a', // Редакцийн бодлого
	info_termsTitle: 'orulčaqu, asiγlaqu nöküčel', // Оролцох, ашиглах нөхцөл
	info_privacyTitle: 'niγučalal-un bodulγ-a', // Нууцлалын бодлого
	info_updated: 'sinečilegsen {date}', // Шинэчилсэн {date}
	info_contents: 'γarčaγ', // Гарчиг
	info_dlTitle: 'tataǰu abqu', // Татаж авах
	info_dlLead: 'toli-yin büqü üge, ner-e nige fail-du. sar-a büri-yin ekin-dü sinečiledeg.', // Толийн бүх үг, нэр нэг файлд. Сар бүрийн эхэнд шинэчилдэг.
	info_dlBrowse: 'GitHub deger-e üǰekü', // GitHub дээр үзэх
	info_dlFirst: 'ekin-ü fail {date} edür γarun-a. tere kürtel-e GitHub deger-e-eče tataγarai.', // Эхний файл {date} өдөр гарна. Тэр хүртэл GitHub дээрээс татаарай.
	info_dlCsvTitle: 'küsünügtü', // Хүснэгт
	info_dlCsvLine: 'Excel, Google Sheets deger-e negegeǰü, üges-i erimbeleǰü siγün-e.', // Excel, Google Sheets дээр нээж, үгсийг эрэмбэлж шүүнэ.
	info_dlSqliteTitle: 'öggügdel-ün sang', // Өгөгдлийн сан
	info_dlSqliteLine: 'qaiǰu, siγüǰü, toγalaqu-du amar.', // Хайж, шүүж, тоолоход амар.
	info_dlJsonlTitle: 'mör büri nige üge', // Мөр бүр нэг үг
	info_dlJsonlLine: 'proγramm-du ungsiγulqu-du amar.', // Програмд уншуулахад амар.
	info_dlCredit: 'ner-e-yi ni duraduγarai', // Нэрийг нь дурдаарай
	info_dlCreditLead:
		'fail-ud-i qaγulǰu, ögerečileǰü, aralǰiyan-du-ču asiγlaǰu bolun-a. nige l nöküčel-tei, ene mör-i qamtu bičin-e üü.', // Файлуудыг хуулж, өөрчилж, арилжаанд ч ашиглаж болно. Нэг л нөхцөлтэй: энэ мөрийг хамт бичнэ үү.
	info_dlCopyCredit: 'mör-i qaγulqu', // Мөрийг хуулах
	info_dlClone: 'Git asiγlan qaγulqu', // Git ашиглан хуулах
	info_dlCheck: 'tataγsan fail-iyan silγaqu', // Татсан файлаа шалгах
	info_dlCheckLead:
		'fail-iyan SHA256SUMS fail-tai nige qabtasun-du kiged ene tusiyal-i aǰillaγulun-a.', // Файлаа SHA256SUMS файлтай нэг хавтсанд хийгээд энэ тушаалыг ажиллуулна:
	info_dlCheckOk: 'OK γarbal fail bürin bütün.', // OK гарвал файл бүрэн бүтэн.
	info_dlToday: 'edür büri-yin fail', // Өдөр бүрийн файл
	info_dlTodayLead:
		'edür büri ulaγanbaγatur-un čaγ-iyar 11 čaγ-tu sin-e-ber γarγadaγ. siqaγ-a ügei, GitHub deger-e-ki öggügdel-ün qabtasu-tai yaγ adali fail.', // Өдөр бүр Улаанбаатарын цагаар 11:00-д шинээр гаргадаг. Шахаагүй, GitHub дээрх data хавтсан дахь файлтай яг ижил.
	info_dlHead: 'segül-ün ögerečilelte, toγ-a, fail büri-yin kemǰiy-e, SHA 256', // Сүүлийн өөрчлөлт, тоо, файл бүрийн хэмжээ, SHA-256
	info_dlEvents: 'ögerečilelte-yin büridkel', // Өөрчлөлтийн бүртгэл
	info_dlExported: 'γarγaγsan {date}', // Гаргасан: {date}
	info_dlZip: 'ZIP fail tataqu', // ZIP файл татах
	info_dlReadme: 'talabur büri-yin bütün tailburi', // Талбар бүрийн бүтэн тайлбар
	info_peopleTitle: 'orulčaγčid', // Оролцогчид
	info_peopleLead: 'toli-yi bütügeǰü bui kümüs. kümün büri-yin kigsen aǰil neite-dü ile.', // Толийг бүтээж буй хүмүүс. Хүн бүрийн хийсэн ажил нийтэд ил.
	info_accepted: 'küliyen abuγsan sanal', // Хүлээн авсан санал
	info_reviews: 'qinaγsan üge', // Хянасан үг
	info_changes: 'ögerečilelte', // Өөрчлөлт
	info_joined: 'büridkegülügsen {date}', // Бүртгүүлсэн: {date}
	info_noPeople: 'orulčaγči qaraqan alaγ-a', // Оролцогч хараахан алга
	info_noPeopleHint: 'üge, ǰasaburi sanal bolγaγsan kümün ende γarun-a.', // Үг, засвар санал болгосон хүн энд гарна.
	info_roleHistory: 'erke-yin teüke', // Эрхийн түүх
	info_numberedNote: 'ner-e-ben bisi, d1uγar-iyan qaraγulqu-yi songγuγsan.', // Нэрээ биш, дугаараа харуулахыг сонгосон.
	info_noWork: 'ögerečilelte qaraqan alaγ-a', // Өөрчлөлт хараахан алга
	info_work: 'kigsen aǰil', // Хийсэн ажил
	info_reviewedCount: '{count} üge qinaγsan', // {count} үг хянасан
	info_reviewedOne: '{count} üge qinaγsan', // {count} үг хянасан
	info_importedCount: '{count} mör oruγuluγsan', // {count} мөр оруулсан
	info_imported: 'oruγuluγsan üge', // Оруулсан үг
	// An entry: /w/[id]
	word_suggest: 'ǰasaburi sanal bolγaqu', // Засвар санал болгох
	word_check: 'silγaqu', // Шалгах
	word_history: 'teüke', // Түүх
	word_copyBichig: 'bičig-i qaγulqu', // Бичгийг хуулах
	word_copyRoman: 'γaliγ-i qaγulqu', // Галигийг хуулах
	word_copied: 'qaγulul-a', // Хууллаа
	word_misspellings: 'eyin endegürejü bičikü ni elbeg', // Ингэж андуурч бичих нь элбэг
	word_homographs: 'adali bičilge-tei öger-e üge', // Ижил бичлэгтэй өөр үг
	word_unstableText: 'üge-yin ečüs-ün n ǰarim nöküčel-ün emün-e l γarun-a.', // Үгийн эцсийн н зарим нөхцөлийн өмнө л гарна.
	word_cite: 'esi tataqu', // Иш татах
	word_citeAuthors: 'gege toli-yin orulčaγčid', // Гэгэ толийн оролцогчид
	word_copy: 'qaγulqu', // Хуулах
	word_saidRejected: 'buruγu γeǰü qasuγsan bičilge.', // Буруу гэж хассан бичлэг.
	word_rightOne: 'ǰöb ni', // Зөв нь
	word_wrong: 'buruγu', // Буруу
	word_roman: 'γaliγ', // Галиг

	// The history of an entry: /w/[id]/history
	word_goRight: 'ǰöb üge uruγu očiqu', // Зөв үг рүү очих
	word_openSuggestions: 'küliyegdeǰü bui sanal', // Хүлээгдэж буй санал
	history_title: 'ögerečilelte-yin teüke', // Өөрчлөлтийн түүх
	history_lead: 'ene üge-yin bükü ögerečilelte, sin-e-eče ni.', // Энэ үгийн бүх өөрчлөлт, шинээс нь.
	history_back: 'üge uruγu bučaqu', // Үг рүү буцах
	history_reason: 'siltaγan', // Шалтгаан
	history_suggestion: 'sanal', // Санал
	history_added: 'nemegsen', // Нэмсэн
	history_removed: 'qasuγsan', // Хассан
	history_none: 'baiqu ügei', // Байхгүй
	history_splitInto: 'sin-e üge', // Шинэ үг
	history_splitFrom: 'salγaγsan üge', // Салгасан үг
	history_event: 'ögerečilelte', // Өөрчлөлт
	history_hash: 'qesi', // Хэш
	history_bichigChanged: 'bičilge-yi ögerečilegsen', // Бичлэгийг өөрчилсөн
	history_romanChanged: 'latin bičilge-yi ögerečilegsen', // Латин бичлэгийг өөрчилсөн
	history_cyrillicChanged: 'khirill üge-yi ögerečilegsen', // Кирилл үгийг өөрчилсөн
	history_cyrillicAdded: 'khirill üge nemegsen', // Кирилл үг нэмсэн
	history_cyrillicRemoved: 'khirill üge qasuγsan', // Кирилл үг хассан
	history_misspellingsAdded: 'buruγu bičilge nemegsen', // Буруу бичлэг нэмсэн
	history_misspellingsRemoved: 'buruγu bičilge qasuγsan', // Буруу бичлэг хассан
	history_reviewed: 'batulaγsan', // Баталсан
	history_reviewRemoved: 'batulaγsan ni küčün ügei boluγsan', // Баталсан нь хүчингүй болсон
	history_checked: 'batulaγsan', // Баталсан

	// Recent changes: /changes
	changes_title: 'segül-ün ögerečilelte', // Сүүлийн өөрчлөлт
	changes_lead: 'toli-yin segül-ün ögerečilelte, sin-e-eče ni.', // Толийн сүүлийн өөрчлөлт, шинээс нь.
	changes_filter: 'qaraγulqu', // Харуулах (read out)
	changes_all: 'bügüde', // Бүгд
	changes_entries: 'üge', // Үг
	changes_suggestions: 'sanal', // Санал
	changes_roles: 'erke', // Эрх
	changes_emptyTitle: 'ögerečilelte qaraqan alaγ-a', // Өөрчлөлт хараахан алга
	changes_emptyText: 'ken nigen toli-yi ögerečilekü-dü ende γarun-a.', // Хэн нэгэн толийг өөрчлөхөд энд гарна.
	changes_older: 'emüneki ögerečilelte', // Өмнөх өөрчлөлт
	changes_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	changes_feed: 'Atom subaγ-iyar daγaqu', // Atom сувгаар дагах
	changes_log: 'bükü büridkel', // Бүх бүртгэл
	changes_began: 'toli {count} üge-tei ekilegsen', // Толь {count} үгтэй эхэлсэн
	changes_since: 'tegün-eče qoisi kigsen ögerečilelte ende γarun-a.', // Түүнээс хойш хийсэн өөрчлөлт энд гарна.
	changes_reviewsTitle: 'ekilekü-eče emün-e qinaγsan', // Эхлэхээс өмнө хянасан

	// The event log: /log, /log/[n]
	log_typeCreate: 'sin-e üge nemegsen', // Шинэ үг нэмсэн
	log_typeEdit: 'ǰasaγsan', // Зассан
	log_typeSplit: 'salγaγsan', // Салгасан
	log_typeOpen: 'sanal iregsen', // Санал ирсэн
	log_typePropose: 'rēdakht1or-tu debsigülügsen', // Редакторт дэвшүүлсэн
	log_typeAccept: 'sanal-i küliyen abuγsan', // Саналыг хүлээн авсан
	log_typeReject: 'sanal-ača tataγalǰaγsan', // Саналаас татгалзсан
	log_typeWithdraw: 'sanal-iyan bučaγaǰu abuγsan', // Саналаа буцааж авсан
	log_typeRole: 'erke ögerečilegsen', // Эрх өөрчилсөн
	log_typeRollback: 'ögerečilelte-yi bučaγaγsan', // Өөрчлөлтийг буцаасан
	log_title: 'ögerečilelte-yin büridkel', // Өөрчлөлтийн бүртгэл
	log_lead:
		'ögerečilelte büri emüneki-yin-iyen qesi-yi qadaγaladaγ. nige-yi ni qoǰim ǰasabal, qasubal daraγaki ni taγaraqu-ban bolin-a.', // Өөрчлөлт бүр өмнөхийнхөө хэшийг хадгалдаг. Нэгийг нь хожим засвал, хасвал дараагийнх нь таарахаа болино.
	log_number: 'ögerečilelte-yin d1uγar', // Өөрчлөлтийн дугаар
	log_time: 'keǰiy-e', // Хэзээ
	log_actor: 'ken', // Хэн
	log_head: 'segül-ün qesi', // Сүүлийн хэш
	log_go: 'očiqu', // Очих
	log_verifyTitle: 'öber-iyen silγaqu', // Өөрөө шалгах
	log_verifyFiles:
		'nige fail-du 50 mingγan ögerečilelte baγtan-a. fail-un ner-e ni ekin-ü ögerečilelte-yin d1uγar. segül-ün qesi tus-tu-ban fail-du bui.', // Нэг файлд 50 мянган өөрчлөлт багтана. Файлын нэр нь эхний өөрчлөлтийнх нь дугаар. Сүүлийн хэш тусдаа файлд бий.
	log_verifyHow:
		'ögerečilelte büri-yin talabur-ud-i sin-e mör-iyer ǰalγaǰu SHA 256 toγačan-a. γaruγsan qesi ni tere ögerečilelte-yin qesi, daraγaki-yin emüneki qesi.', // Өөрчлөлт бүрийн талбаруудыг шинэ мөрөөр залгаад SHA-256 тооцно. Гарсан хэш нь тэр өөрчлөлтийн хэш, дараагийнхын өмнөх хэш.
	log_example: 'ǰišiy-e khod1', // Жишээ код
	log_line: 'fail-du bičigdegsen-iyer-iyen', // Файлд бичигдсэнээрээ
	log_hashed: 'qesilegsen bičig', // Хэшлэсэн текст
	log_hashedHint: 'ülü üǰegdekü temdegtü-yi khod1-iyar ni qaraγuluγsan.', // Үл үзэгдэх тэмдэгтийг кодоор нь харуулсан.
	log_mismatch: 'qesi taγaraqu ügei bain-a', // Хэш таарахгүй байна
	log_unlinked: 'emüneki ögerečilelte-tei-ben qolbuγdaγ-a ügei', // Өмнөх өөрчлөлттэйгээ холбогдоогүй
	log_first: 'ekin-ü ögerečilelte', // Эхний өөрчлөлт
	log_download: 'yaγ ene bičig-i tataqu', // Яг энэ текстийг татах
	log_subject: 'ken-ü tuqai', // Хэний тухай
	log_entry: 'üge', // Үг
	log_check: 'büridkel-i silγaqu', // Бүртгэлийг шалгах
	log_intact: 'qesi ni büridkel-tei taγaraǰu bain-a', // Хэш нь бүртгэлтэй таарч байна
	log_raw: 'tegükei öggügdel, qesi', // Түүхий өгөгдөл, хэш
	log_imported: 'angq-a oruγuluγsan', // Анх оруулсан
	// Search, on the home page and its own
	search_title: 'üge qaiqu', // Үг хайх
	search_label: 'qaiqu üge', // Хайх үг
	search_clear: 'arilγaqu', // Арилгах
	search_scripts: 'khirill, latin, mongγul bičig-iyer qaiǰu bolun-a.', // Кирилл, латин, монгол бичгээр хайж болно.
	search_bichigKeyboard: 'mongγul bičig-iyer bičikü', // Монгол бичгээр бичих
	search_bichigDialog: 'mongγul bičig-iyer qaiqu', // Монгол бичгээр хайх
	search_suggestions: 'toqiraqu üge', // Тохирох үг
	search_suggestCount: 'toqiraqu üge {count}', // Тохирох үг: {count}
	search_suggestNone: 'toqiraqu üge alaγ-a', // Тохирох үг алга
	search_didYouMean: 'egün-i qaiγsan uu?', // Үүнийг хайсан уу?
	search_groupRejected: 'küčün ügei üge', // Хүчингүй үг
	search_noneHint:
		'bičilge-ben silγaγad daqin qaiγarai. tolin-du baiqu ügei üge bol nemekü-yi sanal bolγaǰu bolun-a.', // Бичлэгээ шалгаад дахин хайгаарай. Толинд байхгүй үг бол нэмэхийг санал болгож болно.
	search_noneNew: 'sin-e üge sanal bolγaqu', // Шинэ үг санал болгох
	search_nearHint: '{q} geǰü ekiledeg üge', // «{q}» гэж эхэлдэг үг
	search_none: '{q} gegsen üge oldaγsan ügei', // «{q}» гэсэн үг олдсонгүй
	search_found: '{count} üge oldal-a', // {count} үг олдлоо
	spelling_whichHint: 'inggiǰü bičideg {count} üge bain-a.', // Ингэж бичдэг {count} үг байна.
	spelling_noneTitle: 'eimü bičilge-tei üge alaγ-a', // Ийм бичлэгтэй үг алга
	spelling_noneHint: 'qaiγad üǰegerei, esebel sin-e üge sanal bolγaγarai.', // Хайгаад үзээрэй, эсвэл шинэ үг санал болгоорой.
	// The bichig field (scriptInput_…): what it shows; what it only says aloud is Cyrillic
	scriptInput_label: 'mongγul bičig-iyer', // Монгол бичгээр
	scriptInput_modeRoman: 'γaliγ-iyar', // Галигаар
	scriptInput_modeKeyboard: 'bičig-ün γar-iyar', // Бичгийн гараар
	scriptInput_romanInput: 'γaliγ', // Галиг
	scriptInput_romanHint: 'songγudaγ γaliγ-iyar bičin-e, ǰišiy-e ni aγula.', // Сонгодог галигаар бичнэ, жишээ нь aγula.
	scriptInput_romanNone:
		'ene bičilge-yi γaliγ-iyar bičiqü arγ-a ügei bain-a. ǰasaqu tobči-yi darun-a uu, esebel daqin bičin-e üü.', // Энэ бичлэгийг галигаар бичих аргагүй байна. Засах товчийг дарна уу, эсвэл дахин бичнэ үү.
	scriptInput_romanError: '{char} γedeg üsüg γaliγ-tu ügei. bairilal ni {position}.', // {char} гэдэг үсэг галигт байхгүй. Байрлал нь {position}.
	scriptInput_keyboardInput: 'mongγul bičig', // Монгол бичиг
	scriptInput_keyboardHint: 'khompyü1t1ēr-un γar-iyar-ču bičiǰü bolun-a, üsüg-ün bairilal ni iǰil.', // Компьютерын гараар ч бичиж болно, үсгийн байрлал нь ижил.
	scriptInput_layout: 'γar-un bairilal', // Гарын байрлал
	scriptInput_layoutStandard: 'st1andart', // Стандарт
	scriptInput_layoutLatin: 'lat1in', // Латин
	scriptInput_layoutMonkhgal: 'möngkegal', // Мөнхгал
	scriptInput_layoutSystem: 'öber-ün γar', // Өөрийн гар
	scriptInput_checks: 'silγalta', // Шалгалт
	scriptInput_clean: 'aldaγ-a oldaγsan ügei.', // Алдаа олдсонгүй.
	scriptInput_problem: 'bičilge-dü aldaγ-a bain-a.', // Бичлэгт алдаа байна.
	scriptInput_fix: 'ǰasaqu', // Засах
	scriptInput_fixAll: 'bügüde-yi ǰasaqu', // Бүгдийг засах
	scriptInput_draft: 'khirill-eče qörbegülkü', // Кириллээс хөрвүүлэх
	scriptInput_draftInput: 'khirill üge', // Кирилл үг
	scriptInput_draftWaiting: 'eqileγed khirill-iyer bičin-e üü.', // Эхлээд кириллээр бичнэ үү.
	scriptInput_drafting: 'qörbegülǰü bain-a', // Хөрвүүлж байна…
	scriptInput_draftNone: 'ene üge-yi qörbegülǰü čidaγsan ügei. γaliγ-iyar bičin-e üü.', // Энэ үгийг хөрвүүлж чадсангүй. Галигаар бичнэ үү.
	scriptInput_draftFailed: 'qörbegülǰü čidaγsan ügei. daqin oruldun-a uu.', // Хөрвүүлж чадсангүй. Дахин оролдоно уу.
	scriptInput_draftNotice:
		'mašin1-iyar qörbegülügsen tula aldaγ-a-tai baiǰu bolun-a. silγaγad, ǰöb bol batulaγaǰiγulun-a uu.', // Машинаар хөрвүүлсэн тул алдаатай байж болно. Шалгаад, зөв бол баталгаажуулна уу.
	scriptInput_draftConfirm: 'ǰöb bain-a', // Зөв байна
	scriptInput_draftOthers: 'öger-e qubilburi', // Өөр хувилбар
	scriptInput_details: 'delgerenggüi', // Дэлгэрэнгүй
	scriptInput_marksHint:
		'ǰiruγasu daγaburi ǰalγan-a. üsüg-ün aru-ača bičigsen nige-eče dörben kürtel-e cifr tere üsüg-ün öger-e kelberi-yi songγun-a.', // Зураас дагаврыг залгана. Үсгийн араас бичсэн 1–4 цифр тэр үсгийн өөр хэлбэрийг сонгоно.

	// Signing in and the account (account_…)
	account_signInLead: 'čaqim siudan-iyar tani nebterekü qolbuγasu ilegen-e. niγuča üge kereg ügei.', // Цахим шуудангаар тань нэвтрэх холбоос илгээнэ. Нууц үг хэрэггүй.
	account_email: 'čaqim siudan-u qayiγ', // Цахим шуудангийн хаяг
	account_emailHint: 'qayiγ-i tani ken-dü-čü qaraγulqu ügei.', // Хаягийг тань хэнд ч харуулахгүй.
	account_sendLink: 'nebterekü qolbuγasu abqu', // Нэвтрэх холбоос авах
	account_errorEmail: 'čaqim siudan-u qayiγ buruγu bain-a. silγaγad daqin bičin-e üü.', // Цахим шуудангийн хаяг буруу байна. Шалгаад дахин бичнэ үү.
	account_errorLimited: 'ketü olan udaγ-a qolbuγasu küsel-e. tür küliyeged daqin oruldun-a uu.', // Хэт олон удаа холбоос хүслээ. Түр хүлээгээд дахин оролдоно уу.
	account_errorTurnstile: 'kümün esekü-yi silγaǰu čidaγsan ügei. daqin oruldun-a uu.', // Хүн эсэхийг шалгаж чадсангүй. Дахин оролдоно уу.
	account_errorUnavailable:
		'čaqim siudan ilegeǰü čidaγsan ügei. kedün minü1t-un daraγ-a daqin oruldun-a uu.', // Цахим шуудан илгээж чадсангүй. Хэдэн минутын дараа дахин оролдоно уу.
	account_check: 'kümün esekü-yi silγaqu', // Хүн эсэхийг шалгах
	turnstile_failed:
		'silγalta ačiyalaγdaγsan ügei. qaγudasu-ban daqin ačiyalan-a uu, esebel utasun-u-ban kötüči-ber neγeγen-e üü.', // Шалгалт ачаалагдсангүй. Хуудсаа дахин ачаална уу, эсвэл утасныхаа хөтчөөр нээнэ үү.
	turnstile_retry: 'daqin orulduqu', // Дахин оролдох
	account_needsScript:
		'egün-dü JavaScript keregtei. kötüči-eče-ben asaγaγad qaγudasu-ban daqin ačiyalan-a uu.', // Үүнд JavaScript хэрэгтэй. Хөтчөөсөө асаагаад хуудсаа дахин ачаална уу.
	account_signedIn:
		'ta nebteregsen bain-a. öger-e qayiγ-iyar nebterebel ene büridkel-eče-ben γarun-a.', // Та нэвтэрсэн байна. Өөр хаягаар нэвтэрвэл энэ бүртгэлээсээ гарна.
	account_deleted: 'büridkel-i tani usadqal-a. oruγuluγsan ǰüil qeb-iyer, d1uγar-iyar qaraγdan-a.', // Бүртгэлийг тань устгалаа. Оруулсан зүйл хэвээр, дугаараар харагдана.
	account_sentTitle: 'čaqim siudan-iyan silγan-a uu', // Цахим шуудангаа шалгана уу
	account_sentLead: 'ene qayiγ uruγu nebterekü qolbuγasu ilegel-e.', // Энэ хаяг руу нэвтрэх холбоос илгээлээ.
	account_sentLeadAnon: 'öggügsen qayiγ uruγu tani nebterekü qolbuγasu ilegel-e.', // Өгсөн хаяг руу тань нэвтрэх холбоос илгээлээ.
	account_linkOnce: 'qolbuγasu 15 minü1t-un dotur-a γaγča l udaγ-a aǰillan-a.', // Холбоос 15 минутын дотор ганц л удаа ажиллана.
	account_sentMissing: 'ǰakidal irege ügei üü?', // Захидал ирээгүй юу?
	account_sentMissingText:
		'spam qabtasu-ban silγaγad, qayiγ-iyan ǰöb bičigsen esekü-yi qaran-a uu. kedün minü1t boluγad sin-e qolbuγasu abču bolun-a.', // Спам хавтсаа шалгаад, хаягаа зөв бичсэн эсэхийг харна уу. Хэдэн минут болоод шинэ холбоос авч болно.
	account_newLink: 'sin-e qolbuγasu abqu', // Шинэ холбоос авах
	account_sentDev:
		'kögǰigülülte-yin γorim-du ǰakidal yabuγulqu ügei. qolbuγasu tērminal-du γarun-a.', // Хөгжүүлэлтийн горимд захидал явуулахгүй. Холбоос терминалд гарна.
	account_verifyTitle: 'gege tolin-du nebterekü', // Гэгэ толинд нэвтрэх
	account_linkBad: 'ene qolbuγasu aǰillaqu ügei bain-a', // Энэ холбоос ажиллахгүй байна
	account_linkBadText:
		'qolbuγasu 15 minü1t-un dotur-a γaγča l udaγ-a aǰilladaγ. sin-e qolbuγasu abuγarai.', // Холбоос 15 минутын дотор ганц л удаа ажилладаг. Шинэ холбоос аваарай.
	account_blocked: 'ene büridkel-i qoriγlaγsan tula nebterejü čidaqu ügei.', // Энэ бүртгэлийг хориглосон тул нэвтэрч чадахгүй.
	account_setupTitle: 'gege tolin-du tabatai morila', // Гэгэ толинд тавтай морил
	account_setupLead: 'oruγuluγsan ǰüil büri-dü ner-e tani qaraγdan-a.', // Оруулсан зүйл бүрд нэр тань харагдана.
	account_partGiven: 'ner-e', // Нэр
	account_partMiddle: 'dumda ner-e', // Дунд нэр
	account_partFather: 'ečige-yin ner-e', // Эцгийн нэр
	account_partFamily: 'uruγ-un obuγ', // Ургийн овог
	account_nameHow: 'khirill-iyer bičigerei, toli mongγul bičig-iyer bičin-e.', // Кириллээр бичээрэй, толь монгол бичгээр бичнэ.
	account_fromToli: 'toli-ača', // Толиос
	account_guess: 'taγamaγ. üsüg büri-yi silγaγarai.', // Таамаг. Үсэг бүрийг шалгаарай.
	account_byHand: 'mongγul bičig-iyer bičikü', // Монгол бичгээр бичих
	account_moreNames: 'uruγ-un obuγ, dumda ner-e', // Ургийн овог, дунд нэр
	account_inBichig: 'mongγul bičig-iyer', // Монгол бичгээр
	account_inCyrillic: 'khirill-iyer', // Кириллээр
	account_inLatin: 'latin-iyar', // Латинаар
	account_errorMissing: 'ner-e-ben bičin-e üü.', // Нэрээ бичнэ үү.
	account_errorMissingFather: 'ečige-yin ner-e-ben bičin-e üü.', // Эцгийн нэрээ бичнэ үү.
	account_errorBichig: 'mongγul bičig-iyer bičin-e üü.', // Монгол бичгээр бичнэ үү.
	account_errorCyrillic: 'khirill-iyer, tomu üsüg-iyer ekileǰü bičin-e üü.', // Кириллээр, том үсгээр эхэлж бичнэ үү.
	account_errorLatin: 'latin-iyar, tomu üsüg-iyer ekileǰü bičin-e üü.', // Латинаар, том үсгээр эхэлж бичнэ үү.
	account_errorTooLong: 'qamuγ-un yeke-dü-ben 40 temdegtü.', // Хамгийн ихдээ 40 тэмдэгт.
	account_errorFatherOrFamily: 'ečige-yin ner-e esebel uruγ-un obuγ-iyan bičin-e üü.', // Эцгийн нэр эсвэл ургийн овгоо бичнэ үү.
	account_errorAlsoHere: 'busud keseg-i ene üsüg-iyer bičigsen tula egün-i basa bičin-e üü.', // Бусад хэсгийг энэ үсгээр бичсэн тул үүнийг бас бичнэ үү.
	account_errorOnlyHere: 'ene keseg-i khirill-iyer basa bičin-e üü, esebel ende-eče qasun-a uu.', // Энэ хэсгийг кириллээр бас бичнэ үү, эсвэл эндээс хасна уу.
	account_errorPartsDiffer:
		'khirill, latin ner-e mongγul bičig-ün ner-e-tei adali keseg-tei bain-a. ǰišiy-e ni, mongγul bičig-iyer ečige-yin ner-e-ben bičigsen bol khirill-iyer-čü bičin-e.', // Кирилл, латин нэр монгол бичгийн нэртэй ижил хэсэгтэй байна. Жишээ нь, монгол бичгээр эцгийн нэрээ бичсэн бол кириллээр ч бичнэ.
	account_errorInvalid: 'ner-e-yi inggiǰü qadaγalaǰu čidaγsan ügei. keseg büri-yi silγan-a uu.', // Нэрийг ингэж хадгалж чадсангүй. Хэсэг бүрийг шалгана уу.
	account_errorForm: 'temdeglegsen talabur-i ǰasan-a uu.', // Тэмдэглэсэн талбарыг засна уу.
	account_termsShort: 'nöküčel-ün tobči', // Нөхцөлийн товч
	account_termsLicence:
		'oruγuluγsan bükü ǰüil-iyen ken bükün-dü CC BY 4.0 licēn1z-iyer olγun-a. {site} saitu-yin udq-a-yin ǰasaburi l {set} licēn1z-tei. ali-yi ni-ču bučaγaǰu abqu arγ-a ügei.', // Оруулсан бүх зүйлээ хэн бүхэнд CC BY 4.0 лицензээр олгоно. {site} сайтын утгын засвар л {set} лицензтэй. Алийг нь ч буцааж авах аргагүй.
	account_termsHistory: 'ögerečilelte, sanal, sedkigdel büri neite-dü ile, teüken-dü üleden-e.', // Өөрчлөлт, санал, сэтгэгдэл бүр нийтэд ил, түүхэнд үлдэнэ.
	account_termsName: 'büridkel-iyen usadqaγsan-ču ner-e-yi tani quγučaγ-a ügei qadaγalan-a.', // Бүртгэлээ устгасан ч нэрийг тань хугацаагүй хадгална.
	account_termsRead: 'nöküčel-i bütün-iyer ungsiqu', // Нөхцөлийг бүтнээр унших
	account_termsAccept:
		'oruγuluγsan ǰüil mani edeger licēn1z-tei, bučaγaǰu abqu arγ-a ügei-yi oilaγal-a. ner-e mani, esebel songγubal, d1uγar mani qaraγdan-a.', // Оруулсан зүйл маань эдгээр лицензтэй, буцааж авах аргагүйг ойлголоо. Нэр маань, эсвэл сонговол дугаар маань харагдана.
	account_termsRequired: 'ürgülǰilegülkü bol egün-i čiγtalan-a uu.', // Үргэлжлүүлэх бол үүнийг чагтална уу.
	account_display: 'yaγakiǰu qaraγdaqu bui?', // Яаж харагдах вэ?
	account_displayNamed: 'ner-e-ber-iyen', // Нэрээрээ
	account_displayNumbered: 'd1uγar-iyar-iyan', // Дугаараараа
	account_displaySwitch:
		'küsegsen üy-e-dü-ben soliǰu bolun-a. emün-e tataǰu abuγsan qaγulburi-du qaγučin-iyar-iyan üleden-e.', // Хүссэн үедээ сольж болно. Өмнө татаж авсан хуулбарт хуучнаараа үлдэнэ.
	account_setupDecline: 'nöküčel-i ǰöbsiyerekü ügei bol büridkel-iyen usadqaǰu bolun-a', // Нөхцөлийг зөвшөөрөхгүй бол бүртгэлээ устгаж болно
	account_setupSave: 'qadaγalaγad ürgülǰilegülkü', // Хадгалаад үргэлжлүүлэх
	account_nameTitle: 'ner-e', // Нэр
	account_nameEdit: 'ner-e ǰasaqu', // Нэр засах
	account_nameLocked:
		'ner-e-yi tani alban bičig-tei tulγaǰu silγaγsan. soliqu bol sin-e ner-e-tei alban bičig-ün-iyen ǰiruγ-i qabsurγaγarai. öger-e rēdakht1or silγaγad solin-a.', // Нэрийг тань албан бичигтэй тулгаж шалгасан. Солих бол шинэ нэртэй албан бичгийнхээ зургийг хавсаргаарай. Өөр редактор шалгаад солино.
	account_proof: 'alban bičig-ün ǰiruγ esebel PDF', // Албан бичгийн зураг эсвэл PDF
	account_proofHint:
		'rēgist1ēr-ün d1uγar-iyan qalqalaǰu bolun-a. ǰöbqen rēdakht1or-ud qaran-a. siidümegče usadqan-a.', // Регистрийн дугаараа халхалж болно. Зөвхөн редакторууд харна. Шийдмэгц устгана.
	account_proofChoose: 'fail songγuqu', // Файл сонгох
	account_errorProof: 'JPEG, PNG, WebP ǰiruγ esebel PDF qabsurγan-a uu.', // JPEG, PNG, WebP зураг эсвэл PDF хавсаргана уу.
	account_errorProofSize: 'qamuγ-un yeke-dü-ben 10 MB.', // Хамгийн ихдээ 10 МБ.
	account_errorSameName: 'odu-yin ner-e-tei tani iǰil bain-a.', // Одоогийн нэртэй тань ижил байна.
	account_nameSend: 'ilegekü', // Илгээх
	account_nameSent: 'ilegel-e.', // Илгээлээ.
	account_nameWaiting: 'sin-e ner-e-yi tani öger-e rēdakht1or silγaqu-yi küliyeǰü bain-a.', // Шинэ нэрийг тань өөр редактор шалгахыг хүлээж байна.
	account_nameDeclined: 'ner-e soliqu küselte-eče tani tataγalǰaγsan.', // Нэр солих хүсэлтээс тань татгалзсан.
	account_nameLapsed: '30 qonuγ-tu ken-čü silγaγ-a ügei tula fail-i usadqaγsan. daqin ilegen-e üü.', // 30 хоногт хэн ч шалгаагүй тул файлыг устгасан. Дахин илгээнэ үү.
	account_save: 'qadaγalaqu', // Хадгалах
	account_saved: 'qadaγalal-a.', // Хадгаллаа.
	account_passkeys: 'nebterekü tülkigür', // Нэвтрэх түлхүүр
	account_passkeysLead:
		'nebterekü tülkigür-i utasu, khompyü1t1ēr esebel niγuča üge-yin meneǰer tani qadaγalan-a. rēdakht1or erke-yin üiledül kikü-yin emün-e tegüber batulaγaǰiγulun-a.', // Нэвтрэх түлхүүрийг утас, компьютер эсвэл нууц үгийн менежер тань хадгална. Редактор эрхийн үйлдэл хийхийн өмнө түүгээр баталгаажуулна.
	account_passkeysNone: 'nebterekü tülkigür qaraqan alaγ-a.', // Нэвтрэх түлхүүр хараахан алга.
	account_passkeyName: 'tülkigür-ün ner-e', // Түлхүүрийн нэр
	account_passkeyNameHint: 'ilγaǰu taniqu-du, ǰišiy-e ni 《aǰil-un khompyü1t1ēr》.', // Ялгаж танихад, жишээ нь «Ажлын компьютер».
	account_passkeyAdd: 'tülkigür nemekü', // Түлхүүр нэмэх
	account_passkeyAdded: 'tülkigür nemel-e.', // Түлхүүр нэмлээ.
	account_passkeyUnnamed: 'ner-e ügei tülkigür', // Нэргүй түлхүүр
	account_passkeyCreated: 'nemegsen', // Нэмсэн
	account_passkeyUsed: 'segül-dü asiγlaγsan', // Сүүлд ашигласан
	account_passkeyNeverUsed: 'asiγlaγ-a ügei', // Ашиглаагүй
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
	account_editorTitle: 'rēdakht1or-un üiledül-dü tülkigür-iyer batulaγaǰiγulun-a', // Редакторын үйлдэлд түлхүүрээр баталгаажуулна
	account_editorNone: 'tülkigür nemeged batulaγaǰiγulun-a uu. batulaγaǰiγululta 12 čaγ küčün-tei.', // Түлхүүр нэмээд баталгаажуулна уу. Баталгаажуулалт 12 цаг хүчинтэй.
	account_editorStale:
		'tülkigür-iyer-iyen batulaγaǰiγulun-a uu. batulaγaǰiγululta 12 čaγ küčün-tei.', // Түлхүүрээрээ баталгаажуулна уу. Баталгаажуулалт 12 цаг хүчинтэй.
	account_signOutAll: 'bükü tökügeremǰi-eče γarqu', // Бүх төхөөрөмжөөс гарах
	account_delete: 'büridkel-iyen usadqaqu', // Бүртгэлээ устгах
	account_deleteGoes:
		'čaqim siudan-u qayiγ, nebterelte, tülkigür, nebterekü qolbuγasu tani usadun-a.', // Цахим шуудангийн хаяг, нэвтрэлт, түлхүүр, нэвтрэх холбоос тань устна.
	account_deleteNameAsked: 'ner-e soliqu küselte, alban bičig tani-ču usadun-a.', // Нэр солих хүсэлт, албан бичиг тань ч устна.
	account_deleteStays:
		'd1uγar, ner-e tani quγučaγ-a ügei qadaγalaγdan-a. oruγuluγsan bükü ǰüil tani licēn1z-tei-ben teüken-dü üleden-e. čaγasida ner-e-yin orun-du d1uγar tani qaraγdan-a.', // Дугаар, нэр тань хугацаагүй хадгалагдана. Оруулсан бүх зүйл тань лицензтэйгээ түүхэнд үлдэнэ. Цаашид нэрийн оронд дугаар тань харагдана.
	account_deleteAgain: 'daraγ-a ni ene qayiγ-iyar nebterebel sin-e orulčaγči bolun-a.', // Дараа нь энэ хаягаар нэвтэрвэл шинэ оролцогч болно.
	account_deleteSure: 'egün-i bučaγaqu arγ-a ügei-yi oilaγal-a.', // Үүнийг буцаах аргагүйг ойлголоо.
	account_deleteSureRequired: 'usadqaqu bol egün-i čiγtalan-a uu.', // Устгах бол үүнийг чагтална уу.
	account_deleteOwner: 'erqileγči-yin büridkel-i usadqaǰu bolqu ügei.', // Эрхлэгчийн бүртгэлийг устгаж болохгүй.
	account_deletePasskeyFirst: 'ekileged tülkigür-iyer batulaγaǰiγulun-a uu.', // Эхлээд түлхүүрээр баталгаажуулна уу.

	// The editorial pages (ed_…)
	ed_fieldBichig: 'mongγul bičiγ', // Монгол бичиг
	ed_fieldRoman: 'γaliγ', // Галиг
	ed_fieldCyrillic: 'khirill bičilγe', // Кирилл бичлэг
	ed_cyrillicHint: 'talabur büri-dü nigen bičilge. ekin-ü-ki ni toluγai üge.', // Талбар бүрт нэг бичлэг. Эхнийх нь толгой үг.
	ed_addCyrillic: 'bičilγe nemeqü', // Бичлэг нэмэх
	ed_remove: 'qasuqu', // Хасах
	ed_moveUp: 'deγeγsi ǰögegeqü', // Дээш зөөх
	ed_moveDown: 'doγuγsi ǰögegeqü', // Доош зөөх
	ed_fieldKind: 'törül', // Төрөл
	ed_fieldPos: 'üges-ün aimaγ', // Үгсийн аймаг
	ed_posNone: 'ǰiγaγ-a ügei', // Заагаагүй
	ed_fieldMisspellings: 'buruγu bičilge', // Буруу бичлэг
	ed_misspellingsHint: 'andaγuraǰu bičideg qelberi. tegüber qaiqu-du ene üγe γarun-a.', // Андуурч бичдэг хэлбэр. Түүгээр хайхад энэ үг гарна.
	ed_addMisspelling: 'buruγu bičilge nemekü', // Буруу бичлэг нэмэх
	ed_fieldUnstableN: 'toγtaburi ügei n', // Тогтворгүй н
	ed_unstableNHint: 'ečüs-ün n ni γarču, gegegdeǰü baidaγ, ǰišiy-e ni usu, usun.', // Эцсийн н нь гарч, гээгдэж байдаг, жишээ нь ус, усан.
	ed_fieldEvidence: 'qamiγ-a bičigsen-i qaraγsan bui?', // Хаана бичсэнийг харсан бэ?
	ed_evidenceHint:
		'nom, sonin, sambar-a, wēb qaγudasu ged ner-e-yi ni bičigerei. on, qayiγ ni baibal büri sain.', // Ном, сонин, самбар, вэб хуудас гээд нэрийг нь бичээрэй. Он, хаяг нь байвал бүр сайн.
	ed_fieldComment: 'tailburi', // Тайлбар
	ed_commentHint: 'qinaγči-du medeqü qereγtei öγer-e ǰüil.', // Хянагчид мэдэх хэрэгтэй өөр зүйл.
	ed_preview: 'tan-u öγerečilelte', // Таны өөрчлөлт
	ed_previewEmpty: 'qaraqan yaγu-ču ögerečilege ügei.', // Хараахан юу ч өөрчлөөгүй.
	ed_send: 'sanal ileγeqü', // Санал илгээх
	ed_backToEntry: 'üγe uruγu bučaqu', // Үг рүү буцах
	ed_before: 'emün-e', // Өмнө
	ed_after: 'daraγ-a', // Дараа
	ed_yes: 'teimü', // Тийм
	ed_no: 'üγei', // Үгүй
	ed_fieldReplacedBy: 'orun-du ni', // Оронд нь
	ed_fieldStatus: 'tölüb', // Төлөв
	ed_suggestTitle: 'ǰasaburi sanal bolγaqu', // Засвар санал болгох
	ed_suggestLead:
		'buruγu ǰüil-i ǰasaγad qamiγ-a bičigsen-i qaraγsan-iyan kelegerei. sanal büri-yi qinaγči, rēdakht1or ungsin-a.', // Буруу зүйлийг засаад хаана бичсэнийг харснаа хэлээрэй. Санал бүрийг хянагч, редактор уншина.
	ed_suggestDescription:
		'mongγul bičig-ün neγeγelte-tei toli gege toli-yin üγen-dü ǰasaburi sanal bolγaqu.', // Монгол бичгийн нээлттэй толь Гэгэ толийн үгэнд засвар санал болгох.
	ed_yourOpen: 'ene üγen-dü tan-u siidügdege ügei sanal bain-a.', // Энэ үгэнд таны шийдэгдээгүй санал байна.
	ed_openIt: 'negegekü', // Нээх
	ed_rejectedNote:
		'ene üγe küčün ügei boluγsan. öγerečilekü ügei ilegebel sergügekü-yi küsegsen gesen üγe.', // Энэ үг хүчингүй болсон. Өөрчлөхгүй илгээвэл сэргээхийг хүссэн гэсэн үг.
	ed_newTitle: 'sin-e üγe sanal bolγaqu', // Шинэ үг санал болгох
	ed_newLead:
		'tolin-du qaraqan baiqu ügei üγe-yi nemen-e. eqileged qaiǰu üǰegerei, öger-e bičilge-ber baiǰu maγad ügei.', // Толинд хараахан байхгүй үгийг нэмнэ. Эхлээд хайж үзээрэй, өөр бичлэгээр байж магадгүй.
	ed_newDescription: 'mongγul bičig-ün neγeγelte-tei toli gege tolin-du sin-e üγe sanal bolγaqu.', // Монгол бичгийн нээлттэй толь Гэгэ толинд шинэ үг санал болгох.
	ed_dupTitle: 'tolin-du ali kedüin bain-a', // Толинд аль хэдийн байна
	ed_dupText: 'tan-u üge eden-ü nigen bol tere ügen-dü ǰasaburi sanal bolγaγarai.', // Таны үг эдний нэг бол тэр үгэнд засвар санал болгоорой.
	ed_dupNone: 'eimü bičiγ, khirill-tei üγe tolin-du alaγ-a.', // Ийм бичиг, кириллтэй үг толинд алга.
	ed_check: 'toli-ača silγaqu', // Толиос шалгах
	ed_listDescription:
		'gege tolin-du sanal bolγaγsan sin-e üγe, ǰasaburi, demǰilγe, sedqiγdel, siidbüri-yin qamtu.', // Гэгэ толинд санал болгосон шинэ үг, засвар: дэмжлэг, сэтгэгдэл, шийдвэрийн хамт.
	ed_listLead:
		'nebteregsen qümün büri üγe, ǰasaburi sanal bolγaǰu bolun-a. qinaγči notalaγ-a-yi silγaǰu, rēdakht1or siidün-e.', // Нэвтэрсэн хүн бүр үг, засвар санал болгож болно. Хянагч нотолгоог шалгаж, редактор шийднэ.
	ed_tabs: 'yamar sanal', // Ямар санал
	ed_stateOpen: 'neγeγelte-tei', // Нээлттэй
	ed_stateProposed: 'debsiγülüγsen', // Дэвшүүлсэн
	ed_stateAccepted: 'küliyen abuγsan', // Хүлээн авсан
	ed_stateRejected: 'tataγalǰaγsan', // Татгалзсан
	ed_stateWithdrawn: 'bučaγaǰu abuγsan', // Буцааж авсан
	ed_tabDecided: 'siidüγsen', // Шийдсэн
	ed_kindNew: 'sin-e üγe', // Шинэ үг
	ed_kindEdit: 'ǰasaburi', // Засвар
	ed_kindSplit: 'salγalta', // Салгалт
	ed_filterClear: 'bügüde-yi qaraγulqu', // Бүгдийг харуулах
	ed_listEmpty: 'ende sanal alaγ-a', // Энд санал алга
	ed_listEmptyHint: 'sin-e üγe, esebel mededeg üγen-dü-ben ǰasaburi sanal bolγaγarai.', // Шинэ үг, эсвэл мэддэг үгэндээ засвар санал болгоорой.
	ed_votesFor: 'demǰiγsen', // Дэмжсэн
	ed_votesAgainst: 'eserγüčeγsen', // Эсэргүүцсэн
	ed_older: 'qaγučin', // Хуучин
	ed_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	ed_oneDescription:
		'gege tolin-du ireγsen sanal, öγerečilelte, notalaγ-a, demǰilγe, sedqiγdel, siidbüri.', // Гэгэ толинд ирсэн санал: өөрчлөлт, нотолгоо, дэмжлэг, сэтгэгдэл, шийдвэр.
	ed_staleTitle: 'sanal bičigsen-eče qoisi öγerečilegdegsen', // Санал бичснээс хойш өөрчлөгдсөн
	ed_staleText: 'siidkü-eče-ben emün-e odu-yin baidal-tai ni daqin qaričaγuluγarai.', // Шийдэхээсээ өмнө одоогийн байдалтай нь дахин харьцуулаарай.
	ed_againstThen: 'tuqai-yin üy-e-yin baidal-tai', // Тухайн үеийн байдалтай
	ed_againstNow: 'odu-yin baidal-tai', // Одоогийн байдалтай
	ed_splitKeep: 'ene üγen-dü üleden-e', // Энэ үгэнд үлдэнэ
	ed_splitInto: 'sin-e üγe bolun-a', // Шинэ үг болно
	ed_evidence: 'notalaγ-a', // Нотолгоо
	ed_noEvidence: 'duraduγ-a ügei', // Дурдаагүй
	ed_author: 'sanal bolγaγsan', // Санал болгосон
	ed_voteFor: 'demǰiqü', // Дэмжих
	ed_voteAgainst: 'eserγüčeqü', // Эсэргүүцэх
	ed_voteTakeBack: 'songγulta-ban boliqu', // Сонголтоо болих
	ed_ownNoVote: 'öber-ün sanal-iyan demǰiqü üγei.', // Өөрийн саналаа дэмжихгүй.
	ed_signInToJoin: 'nebterebel demǰiǰü, sedqiγdel bičiǰü bolun-a.', // Нэвтэрвэл дэмжиж, сэтгэгдэл бичиж болно.
	ed_comments: 'sedqiγdel', // Сэтгэгдэл
	ed_commentAdd: 'sedqiγdel bičiqü', // Сэтгэгдэл бичих
	ed_commentSend: 'ileγeqü', // Илгээх
	ed_hide: 'niγuqu', // Нуух
	ed_show: 'daqin qaraγulqu', // Дахин харуулах
	ed_hidden: 'qinaγči niγuγsan.', // Хянагч нуусан.
	ed_decidedBy: 'siidüγsen', // Шийдсэн
	ed_secondBy: 'ǰöbsiyereγsen', // Зөвшөөрсөн
	ed_acceptedAs: 'üγe-yin tölüb', // Үгийн төлөв
	ed_reason: 'siltaγan', // Шалтгаан
	ed_events: 'büridkel-dü', // Бүртгэлд
	ed_evOpen: 'negegegsen', // Нээсэн
	ed_evWord: 'üγe öγerečileγdeγsen', // Үг өөрчлөгдсөн
	ed_withdraw: 'bučaγaǰu abqu', // Буцааж авах
	ed_withdrawHint: 'bučaγaǰu abuγsan sanal-i daqin negegekü ügei.', // Буцааж авсан саналыг дахин нээхгүй.
	ed_markProposed: 'rēdakht1or-tu debsiγülqü', // Редакторт дэвшүүлэх
	ed_reject: 'tataγalǰaqu', // Татгалзах
	ed_accept: 'küliyen abqu', // Хүлээн авах
	ed_agree: 'qoyar-daqi rēdakht1or-iyar ǰöbsiyerekü', // Хоёр дахь редактороор зөвшөөрөх
	ed_words: 'tailburi', // Тайлбар
	ed_wordsHint: 'sanal bolγaγsan kümün qaran-a. 《busud》 siltaγan-du ǰabal bičin-e.', // Санал болгосон хүн харна. «Бусад» шалтгаанд заавал бичнэ.
	ed_confirm: 'öγerečilelte, notalaγ-a-yi ungsiγsan', // Өөрчлөлт, нотолгоог уншсан
	ed_confirmStale: 'odu-yin baidal-tai qaričaγuluγsan', // Одоогийн байдалтай харьцуулсан
	ed_passkeyNeeded:
		'rēdakht1or-un siidbüri-dü segül-ün 12 čaγ-tu batulaγaǰiγuluγsan nebterekü tülkigür kereγtei.', // Редакторын шийдвэрт сүүлийн 12 цагт баталгаажуулсан нэвтрэх түлхүүр хэрэгтэй.
	ed_passkeyCheck: 'tülkigür-iyer batulaγaǰiγulqu', // Түлхүүрээр баталгаажуулах
	ed_firstEditorNote: 'ta küliyen abuγsan tula qoyar-daqi rēdakht1or öγer-e qümün bain-a.', // Та хүлээн авсан тул хоёр дахь редактор өөр хүн байна.
	ed_doneSent: 'sanal ileγel-e. qinaγči üǰen-e.', // Санал илгээлээ. Хянагч үзнэ.
	ed_doneWithdrawn: 'bučaγaǰu abul-a.', // Буцааж авлаа.
	ed_doneProposed: 'rēdakht1or-tu debsiγülül-e.', // Редакторт дэвшүүллээ.
	ed_doneAccepted: 'küliyen abul-a. ögerečilelte orul-a.', // Хүлээн авлаа. Өөрчлөлт орлоо.
	ed_donePending: 'küliyen abul-a. qoyar-daqi rēdakht1or ǰöbsiyerekü-ber üγe öγerečilegden-e.', // Хүлээн авлаа. Хоёр дахь редактор зөвшөөрөхөөр үг өөрчлөгдөнө.
	ed_doneRejected: 'tataγalǰal-a.', // Татгалзлаа.
	ed_doneSplit: 'salγal-a. sin-e üγe belen.', // Салгалаа. Шинэ үг бэлэн.
	ed_reviewDescription:
		'gege toli-yin qinaqu daraγalal, qinaγči, rēdakht1or-i qüliyeǰü bui sanal, üγe.', // Гэгэ толийн хянах дараалал: хянагч, редакторыг хүлээж буй санал, үг.
	ed_reviewLead:
		'qinaγči, rēdakht1or-i küliyeǰü bui ǰüil. neγeγelte-tei sanal-i eqileged qinaǰu, debsigülügsen-i rēdakht1or siidün-e.', // Хянагч, редакторыг хүлээж буй зүйл. Нээлттэй саналыг эхлээд хянаж, дэвшүүлснийг редактор шийднэ.
	ed_tabSplit: 'kedü qedün üγe baiǰu maγad ügei', // Хэд хэдэн үг байж магадгүй
	ed_splitHint:
		'edeger üγe kedü qedün khirill toluγai üγe-tei. öger-e öger-e üγe bol salγaǰu, niγen üγe bol batulaγarai.', // Эдгээр үг хэд хэдэн кирилл толгой үгтэй. Өөр өөр үг бол салгаж, нэг үг бол батлаарай.
	ed_queueEmpty: 'qüliyeǰü bui ǰüil alaγ-a', // Хүлээж буй зүйл алга
	ed_queueEmptyHint: 'ende baiγsan bükün-i üǰegsen.', // Энд байсан бүхнийг үзсэн.
	ed_today: 'önüdür silγaγsan', // Өнөөдөр шалгасан
	ed_checkWords: 'üge silγaqu', // Үг шалгах
	ed_splitTitle: 'üγe-yi salγaqu', // Үгийг салгах
	ed_splitDescription: 'gege toli-yin kedü qedün üγe-tei bičilge-yi salγaqu.', // Гэгэ толийн хэд хэдэн үгтэй бичлэгийг салгах.
	ed_splitLead:
		'sin-e üγen-dü silǰiqü bičilγe-yi songγun-a. üγe büri-dü yadaǰu niγen khirill toluγai üγe üledeǰü, niγen bičilγe qoyaγulan-du ni oruqu üγei.', // Шинэ үгэнд шилжих бичлэгийг сонгоно. Үг бүрт ядаж нэг кирилл толгой үг үлдэж, нэг бичлэг хоёуланд нь орохгүй.
	ed_moveCyrillic: 'sin-e üγen-dü silǰiqü khirill bičilγe', // Шинэ үгэнд шилжих кирилл бичлэг
	ed_moveMisspellings: 'sin-e üγen-dü silǰiqü buruγu bičilγe', // Шинэ үгэнд шилжих буруу бичлэг
	ed_newEntry: 'sin-e üγe', // Шинэ үг
	ed_thisEntry: 'ene üγe', // Энэ үг
	ed_whyHint: 'öγerečilelte-yin qamtu büridqel-dü üleden-e.', // Өөрчлөлтийн хамт бүртгэлд үлдэнэ.
	ed_splitPreview: 'qoyar üγe-yi qaraqu', // Хоёр үгийг харах
	ed_splitSubmit: 'salγaqu', // Салгах
	ed_splitOne: 'ene üγe γaγča khirill toluγai üγe-tei tula salγaqu ǰüil alaγ-a.', // Энэ үг ганц кирилл толгой үгтэй тул салгах зүйл алга.
	ed_splitNotLive: 'küčün ügei üγe-yi salγaqu üγei.', // Хүчингүй үгийг салгахгүй.
	ed_errRequired: 'eγün-i böγlen-e üü.', // Үүнийг бөглөнө үү.
	ed_errScript: 'üγe-yi mongγul bičiγ-iyer bičin-e üü.', // Үгийг монгол бичгээр бичнэ үү.
	ed_errRoman: 'γaliγ ni ene bičiγ-tei taγaraqu üγei bain-a.', // Галиг нь энэ бичигтэй таарахгүй байна.
	ed_errUnreadable: 'ene songγudaγ γaliγ bisi bain-a. üsüγ-iyen silγan-a uu.', // Энэ сонгодог галиг биш байна. Үсгээ шалгана уу.
	ed_errCyrillic: 'bičilge büri-yi khirill-iyer, ǰiǰig üsüg-iyer, nigen l udaγ-a bičin-e üü.', // Бичлэг бүрийг кириллээр, жижиг үсгээр, нэг л удаа бичнэ үү.
	ed_errChoose: 'ǰiγsaγalta-ača niγen-i songγun-a uu.', // Жагсаалтаас нэгийг сонгоно уу.
	ed_errSame: 'buruγu bičilge ni üγe öber-iyen baiǰu bolqu ügei.', // Буруу бичлэг нь үг өөрөө байж болохгүй.
	ed_errTwice: 'buruγu bičilγe büri-yi niγen l udaγ-a bičin-e.', // Буруу бичлэг бүрийг нэг л удаа бичнэ.
	ed_errIsWord: 'ene buruγu bičilγe tolin-du tus-tu-ban üγe bolǰu oruγsan bain-a.', // Энэ буруу бичлэг толинд тусдаа үг болж орсон байна.
	ed_errIsMisspelling: 'öγer-e üγe ene bičilγe-yi buruγu γeǰü temdeγleγsen.', // Өөр үг энэ бичлэгийг буруу гэж тэмдэглэсэн.
	ed_errLong: 'qetü urtu bain-a. tobčilan-a uu.', // Хэт урт байна. Товчилно уу.
	ed_errBoth: 'niγen bičilγe qoyar üγen-dü ǰerγe oruqu üγei.', // Нэг бичлэг хоёр үгэнд зэрэг орохгүй.
	ed_errEmptyPart: 'üγe büri-dü yadaǰu niγen khirill toluγai üγe bain-a.', // Үг бүрт ядаж нэг кирилл толгой үг байна.
	ed_errUnchanged: 'odu-yin-qi-tai iǰil bain-a. ekileged nigen ǰüil ögerečilen-e üü.', // Одоогийнхтой ижил байна. Эхлээд нэг зүйл өөрчилнө үү.
	ed_errDuplicate: 'egün-dü tan-u siidügdege ügei sanal bain-a.', // Үүнд таны шийдэгдээгүй санал байна.
	ed_errStale: 'tan-i qaraǰu baiqu-du öγerečileγdeγsen. daqin qaran-a uu.', // Таныг харж байхад өөрчлөгдсөн. Дахин харна уу.
	ed_errForbidden: 'ta eγün-i qiqü erqe üγei.', // Та үүнийг хийх эрхгүй.
	ed_errState: 'tölüb ni ögerečilegdegsen. qaγudasu-ban sinečilen-e üü.', // Төлөв нь өөрчлөгдсөн. Хуудсаа шинэчилнэ үү.
	ed_errSameEditor: 'qoyar-daqi rēdakht1or öγer-e qümün bain-a.', // Хоёр дахь редактор өөр хүн байна.
	ed_errNotFound: 'oldaγsan ügei.', // Олдсонгүй.
	ed_errRate: 'qetü olan udaγ-a ilegel-e. tür küliyeged daqin oruldun-a uu.', // Хэт олон удаа илгээлээ. Түр хүлээгээд дахин оролдоно уу.
	ed_errInvalid: 'qadaγalaǰu čidaγsan ügei. talabur-ud-iyan silγan-a uu.', // Хадгалж чадсангүй. Талбаруудаа шалгана уу.
	ed_errConfirm: 'čiγtalaǰu batulaγaǰiγulun-a uu.', // Чагталж баталгаажуулна уу.
	ed_errOther: 'siltaγan-iyan öber-ün üγe-ber bičin-e üü.', // Шалтгаанаа өөрийн үгээр бичнэ үү.
	ed_nextOpen: 'qinaγči notalaγ-a-yi ni silγaγad rēdakht1or-tu debsiγülün-e.', // Хянагч нотолгоог нь шалгаад редакторт дэвшүүлнэ.
	ed_nextProposed: 'qinaγči silγaγsan. odu rēdakht1or siidün-e.', // Хянагч шалгасан. Одоо редактор шийднэ.
	ed_nextPending:
		'rēdakht1or küliyen abuγsan. öγer-e niγen rēdakht1or ǰöbsiyerebel üγe öγerečileγden-e.', // Редактор хүлээн авсан. Өөр нэг редактор зөвшөөрвөл үг өөрчлөгдөнө.
	ed_nextAccepted: 'küliyen abču, tolin-du oruγsan.', // Хүлээн авч, толинд орсон.
	ed_nextRejected: 'tataγalǰaγsan. siltaγan-i door-a bičiγsen.', // Татгалзсан. Шалтгааныг доор бичсэн.
	ed_nextWithdrawn: 'sanal bolγaγsan kümün bučaγaǰu abuγsan.', // Санал болгосон хүн буцааж авсан.
	ed_seeWord: 'üγe-yi üǰeqü', // Үгийг үзэх

	// The meanings, changed and written on the site
	entry_changedBy: 'ǰasaγsan', // зассан
	entry_addMeaning: 'udq-a nemekü', // Утга нэмэх
	entry_changeMeaning: 'udq-a-yi ǰasaqu', // Утгыг засах
	ed_meaning: 'udq-a', // Утга
	ed_senseHint: 'khirill-iyer, tobči, oilaγamǰi-tai bičigerei.', // Кириллээр, товч, ойлгомжтой бичээрэй.
	ed_examples: 'ǰišiy-e', // Жишээ
	ed_examplesHint: 'mör büri-dü nige ǰišiy-e bičin-e.', // Мөр бүрд нэг жишээ бичнэ.
	ed_phrase: 'kelelge', // Хэллэг
	ed_addPhrase: 'kelelge nemekü', // Хэллэг нэмэх
	ed_addSense: 'öger-e udq-a nemekü', // Өөр утга нэмэх
	ed_meaningEvidence: 'inggiǰü keregledeg-i qamiγ-a-ača medegsen bui?', // Ингэж хэрэглэдгийг хаанаас мэдсэн бэ?
	ed_meaningEvidenceHint:
		'ken inggiǰü keledeg, esebel qamiγ-a-ača ungsiγsan-iyan bičigerei. udq-a-yi öber-ün üge-ber bičin-e. toli, nom, saitu-ača qaγulǰu bolqu ügei.', // Хэн ингэж хэлдэг, эсвэл хаанаас уншсанаа бичээрэй. Утгыг өөрийн үгээр бичнэ: толь, ном, сайтаас хуулж болохгүй.
	ed_meaningGiven: 'bičigsen-iyen ene licēn1z-iyer öggün-e.', // Бичсэнээ энэ лицензээр өгнө:
	ed_meaningStays: 'ene udq-a {site} saitu-yin-qi. ǰasaburi ni-ču iǰil licēn1z-tei.', // Энэ утга {site} сайтынх. Засвар нь ч ижил лицензтэй:
	ed_meaningShared: 'ene udq-a öger-e üγen-dü-čü bui. ǰasabal tende-čü ögerečilegden-e.', // Энэ утга өөр үгэнд ч бий. Засвал тэнд ч өөрчлөгдөнө.
	ed_meaningRejected: 'ene üge küčün ügei boluγsan tula udq-a nemekü ügei.', // Энэ үг хүчингүй болсон тул утга нэмэхгүй.
	ed_meaningOut: 'udq-a-yi qasuqu', // Утгыг хасах
	ed_meaningOutHint: 'ǰišiy-e, kelelge-tei ni qamtu qasun-a. teüken-dü üleden-e.', // Жишээ, хэллэгтэй нь хамт хасна. Түүхэнд үлдэнэ.
	ed_kindMeaningNew: 'sin-e udq-a', // Шинэ утга
	ed_kindMeaningEdit: 'udq-a-yin ǰasaburi', // Утгын засвар
	ed_sameMeanings: 'qeb-iyer baiγ-a udq-a {count}', // Хэвээр байгаа утга {count}
	ed_samePhrases: 'qeb-iyer baiγ-a kelelge {count}', // Хэвээр байгаа хэллэг {count}
	ed_moved: 'ǰögegegsen', // Зөөсөн
	ed_errInCyrillic: 'khirill-iyer bičin-e üü.', // Кириллээр бичнэ үү.
	ed_errRepeats: 'eimü udq-a ali kedüin bui. tegün-i ni ǰasan-a uu.', // Ийм утга аль хэдийн бий. Түүнийг нь засна уу.
	ed_errCopied: 'yaγ eimü üge-ber bičigsen udq-a öger-e üγen-dü bui. öber-ün üge-ber bičin-e üü.', // Яг ийм үгээр бичсэн утга өөр үгэнд бий. Өөрийн үгээр бичнэ үү.
	ed_errQuotes: 'büridkel neite-dü ile. udq-a-yi ni qaγulqu ügei, siltaγan-iyan bičin-e üü.', // Бүртгэл нийтэд ил. Утгыг нь хуулахгүй, шалтгаанаа бичнэ үү.
	log_typeMeaningAdd: 'udq-a nemegsen', // Утга нэмсэн
	log_typeMeaningEdit: 'udq-a-yi ǰasaγsan', // Утгыг зассан
	log_typeMeaningRemove: 'udq-a-yi qasuγsan', // Утгыг хассан
	admin_rollbackMeanings: 'sergügekü udq-a', // Сэргээх утга
	admin_rollbackMeaningsHint:
		'udq-a büri teden-ü angq-a ögerečilekü-eče emüneki baidal-du-ban orun-a. öbersed-ün ni nemegsen udq-a-yi qasun-a.', // Утга бүр тэдний анх өөрчлөхөөс өмнөх байдалдаа орно. Өөрсдийн нь нэмсэн утгыг хасна.
	admin_rollbackMeaningCreated: 'öber-iyen nemegsen tula qasun-a', // Өөрөө нэмсэн тул хасна
	admin_rollbackMeaningsChanged: 'ögerečilegsen udq-a', // Өөрчилсөн утга
	info_dlMeaningChanges:
		'ene saitu-du ǰasaγsan, nemegsen udq-a tus-tu-ban fail-tai. {site} saitu-yin udq-a-yin ǰasaburi {set}, sin-e-ber nemegsen ni {own} licēn1z-tei.', // Энэ сайтад зассан, нэмсэн утга тусдаа файлтай. {site} сайтын утгын засвар {set}, шинээр нэмсэн нь {own} лицензтэй.
	ed_tabPending: 'ǰöbsiyerel qüliyeǰü bui', // Зөвшөөрөл хүлээж буй
	ed_forWord: 'ene üγe-yin sanal', // Энэ үгийн санал
	ed_byPerson: 'ene kümün-ü sanal', // Энэ хүний санал
	ed_errDraft: 'eqileγed bičilγe-ben silγaǰu batulaγaǰiγulun-a uu.' // Эхлээд бичлэгээ шалгаж баталгаажуулна уу.
} as const;

export type TextKey = keyof typeof ROMAN;

const MARKS: Record<string, string> = {
	',': '\u1802',
	'.': '\u1803',
	'?': '\uFF1F',
	'《': '《',
	'》': '》'
};

/** Latin names written in lowercase, which the capital rule below cannot tell from romanization. */
const LATIN = new Set(['gzip']);

/**
 * Kept as written: a Latin name (`GitHub`, `MVS`, `CC`: romanization has no
 * capitals), a message's placeholder (`{page}`, `{percent}%`) or a version
 * number (`4.0`, as in CC BY 4.0).
 */
const KEPT = /^(?:[A-Z][A-Za-z0-9]*|\{\w+\}%?|\d+\.\d+)$/;

function word(token: string): string {
	if (/^\d+$/.test(token)) return token;
	if (KEPT.test(token) || LATIN.has(token)) return token;
	return token
		.split(/([.,?《》])/)
		.map(
			(part) =>
				MARKS[part] ??
				(/^\d+$/.test(part) || KEPT.test(part) || LATIN.has(part) ? part : part && toScript(part))
		)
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
