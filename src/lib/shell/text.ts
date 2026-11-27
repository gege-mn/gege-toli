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
