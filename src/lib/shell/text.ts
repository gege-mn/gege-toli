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
 * - `,` is U+1802 and `.` is U+1803; `?` is the fullwidth U+FF1F, since
 *   Noto Sans Mongolian has no ASCII question mark. Whole sentences end in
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
	footerFree: 'toli-yi ner-e-yi ni duraduγad ken-čü čilüγe-tei asiγlaǰu bolun-a.', // Толийг нэрийг нь дурдаад хэн ч чөлөөтэй ашиглаж болно.
	termsTitle: 'nöküčel', // Нөхцөл
	privacyTitle: 'niγučalal', // Нууцлал
	policyTitle: 'rēdakhci-yin bodulγ-a', // Редакцийн бодлого

	// Errors
	pageNotFound: 'qaγudasu oldaγsan ügei', // Хуудас олдсонгүй
	notFoundHint: 'qayaγ-iyan silγaγarai.', // Хаягаа шалгаарай.
	pageError: 'qaγudasu-yi negegejü čidaγsan ügei', // Хуудсыг нээж чадсангүй
	errorHint: 'daqin orulduγarai.', // Дахин оролдоорой.
	errorSearch: 'esebel üge-ben qaiǰu üǰegerei.', // Эсвэл үгээ хайж үзээрэй.
	errorReload: 'daqin ačiyalaqu', // Дахин ачаалах
	pageForbidden: 'ene qaγudasun-du erke tani kürkü ügei', // Энэ хуудсанд эрх тань хүрэхгүй
	forbiddenHint:
		'öger-e büridkel-tei bol tegüber-iyen nebteregerei. erke yaγakiǰu abqu-yi rēdakhci-yin bodulγ-a-ača ungsiγarai.', // Өөр бүртгэлтэй бол түүгээрээ нэвтрээрэй. Эрх яаж авахыг редакцийн бодлогоос уншаарай.

	// The components
	close: 'qaγaqu', // Хаах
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
		'ende öγerečilelte büri-tü seγül-ün 12 čaγ-tu batulaγaǰiγuluγsan tülqiγür qereγtei. tüngγüiγ-iyer ǰöbqen qaraǰu bolun-a.', // Энд өөрчлөлт бүрт сүүлийн 12 цагт баталгаажуулсан түлхүүр хэрэгтэй. Түүнгүйгээр зөвхөн харж болно.
	admin_passkeyAction: 'tülqiγür-iyer batulaγaǰiγulqu', // Түлхүүрээр баталгаажуулах
	admin_overviewLead: 'qümüs, teden-ü erqe, tan-i qüliyeǰü bui aǰil.', // Хүмүүс, тэдний эрх, таныг хүлээж буй ажил.
	admin_peopleTitle: 'qümüs', // Хүмүүс
	admin_statPeople: 'qümün', // Хүн
	admin_statBlocked: 'qoriγlaγsan', // Хориглосон
	admin_statRequests: 'neγeγelte-tei qüselte', // Нээлттэй хүсэлт
	admin_awaitingTitle: 'tan-i qüliyeǰü bain-a', // Таныг хүлээж байна
	admin_awaitingHint:
		'öγer-e rēdakht1ur qüseγsen. qoyar-daqi rēdakht1ur ǰöbsiyereqü qürtel-e yaγu-ču öγerečileγdeqü üγei.', // Өөр редактор хүссэн. Хоёр дахь редактор зөвшөөрөх хүртэл юу ч өөрчлөгдөхгүй.
	admin_awaitingEmpty: 'tan-i qüliyeǰü bui ǰüil alaγ-a', // Таныг хүлээж буй зүйл алга
	admin_mineTitle: 'tan-u qüselte', // Таны хүсэлт
	admin_mineHint: 'öγer-e rēdakht1ur ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Өөр редактор зөвшөөрөхийг хүлээж байна.
	admin_open: 'neγeγeqü', // Нээх
	admin_candidatesTitle: 'erqe aqiγulǰu bolqu qümüs', // Эрх ахиулж болох хүмүүс
	admin_candidatesHint:
		'olan sanal-i ni küliyen abuγsan orulčaγči, büqü qinaγči. yaγu dutaγu-yi ni qaǰaγuda ni bičil-e.', // Олон саналыг нь хүлээн авсан оролцогч, бүх хянагч. Юу дутууг нь хажууд нь бичлээ.
	admin_candidatesEmpty: 'daraγ-a-yin erqe-dü oiraduγsan qümün alaγ-a', // Дараагийн эрхэд ойртсон хүн алга
	admin_eligible: 'erqe aqiγulǰu bolun-a', // Эрх ахиулж болно
	admin_notYet: 'dutaγu', // Дутуу:
	admin_recentTitle: 'seγül-ün erqe-yin öγerečilelte', // Сүүлийн эрхийн өөрчлөлт
	admin_recentEmpty: 'erqe öγerečilegdegsen üγei bain-a', // Эрх өөрчлөгдөөгүй байна
	admin_askedBy: 'qüseγsen', // хүссэн:
	admin_by: 'qiγsen', // хийсэн:
	admin_requestMakeEditor: 'rēdakht1ur bolγaqu', // Редактор болгох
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
	admin_errorNotFound: 'olduγsan üγei.', // Олдсонгүй.
	admin_errorInvalid: 'may1iγtu-du aldaγ-a bain-a.', // Маягтад алдаа байна.
	admin_errorState: 'odu eγün-i qiǰü bolqu üγei.', // Одоо үүнийг хийж болохгүй.
	admin_errorStale: 'tan-i qaraǰu baiqu-du öγerečileγdeγsen. daqin qaraγad siidün-e üü.', // Таныг харж байхад өөрчлөгдсөн. Дахин хараад шийднэ үү.
	admin_errorUnchanged: 'yaγu-ču öγerečileγdeqü üγei.', // Юу ч өөрчлөгдөхгүй.
	admin_errorDuplicate: 'eimü qüselte ali qedü-yin neγeγelte-tei bain-a.', // Ийм хүсэлт аль хэдийн нээлттэй байна.
	admin_errorSameEditor: 'qoyar-daqi rēdakht1ur öγer-e qümün bain-a.', // Хоёр дахь редактор өөр хүн байна.
	admin_errorTooLarge: 'qetü yeqe bain-a.', // Хэт их байна.
	admin_errorLimited: 'qetü olan udaγ-a ilegebe. tür qüliyeged daqin oruldun-a uu.', // Хэт олон удаа илгээлээ. Түр хүлээгээд дахин оролдоно уу.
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
	admin_problemAsker: 'qüselte γarγaγsan qümün odu rēdakht1ur bisi. qüselte-eče tataγalǰan-a uu.', // Хүсэлт гаргасан хүн одоо редактор биш. Хүсэлтээс татгалзана уу.
	admin_problemEligible: 'šaγardalγ-a-yi ni qangγaγ-a üγei bain-a.', // Шаардлагыг нь хангаагүй байна.
	admin_reason: 'siltaγan', // Шалтгаан
	admin_reasonHint: 'öγerečilelte-tei qamtu qadaγalan-a. 1000 temdeγ-tü qürtel-e.', // Өөрчлөлттэй хамт хадгална. 1000 тэмдэгт хүртэл.
	admin_cancel: 'boliqu', // Болих
	admin_searchLabel: 'd1uγar esbel ner-e', // Дугаар эсвэл нэр
	admin_searchHint: 'd1uγar, esbel ner-e-yin qeseγ. ali-ču bičiγ-iyer bolun-a.', // Дугаар, эсвэл нэрийн хэсэг. Аль ч бичгээр болно.
	admin_filterRole: 'erqe', // Эрх
	admin_filterBlock: 'qoriγ', // Хориг
	admin_filterAll: 'büγüde', // Бүгд
	admin_filterBlocked: 'qoriγlaγsan', // Хориглосон
	admin_filterNotBlocked: 'qoriγlaγ-a ügei', // Хориглоогүй
	admin_search: 'qaiqu', // Хайх
	admin_resultsTitle: 'olduγsan', // Олдсон
	admin_peopleEmpty: 'büridqeγülüγsen qümün alaγ-a', // Бүртгүүлсэн хүн алга
	admin_peopleNone: 'toqiraqu qümün alaγ-a', // Тохирох хүн алга
	admin_peopleNoneHint: 'd1uγar-iyar, esbel ner-e-yin čöγeγen üsüγ-iyer qaiγad üǰegerei.', // Дугаараар, эсвэл нэрийн цөөн үсгээр хайгаад үзээрэй.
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
	admin_doneRequested: 'qüselte ileγel-e. qoyar-daqi rēdakht1ur ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Хүсэлт илгээлээ. Хоёр дахь редактор зөвшөөрөхийг хүлээж байна.
	admin_doneDemoted: 'erqe-yi baγuraγulul-a.', // Эрхийг бууруллаа.
	admin_doneBlocked: 'qoriγlaǰu, büqü töqüγeremǰi-eče γarγal-a.', // Хориглож, бүх төхөөрөмжөөс гаргалаа.
	admin_doneUnblocked: 'qoriγ-i čučalal-a.', // Хоригийг цуцаллаа.
	admin_doneRoleSet: 'erqe-yi toγtaγaba.', // Эрхийг тогтоолоо.
	admin_doneAgreed: 'ǰöbsiyerečü, qüselte-yi beyeleγülül-e.', // Зөвшөөрч, хүсэлтийг биелүүллээ.
	admin_doneCancelled: 'qüselte-yi qaγal-a.', // Хүсэлтийг хаалаа.
	admin_donePasskeysCleared: 'tülqiγür-i ni usadqaǰu, büqü töqüγeremǰi-eče γarγal-a.', // Түлхүүрийг нь устгаж, бүх төхөөрөмжөөс гаргалаа.
	admin_doneVerified: 'ner-e-yi silγaγsan γeǰü temdeγlebe.', // Нэрийг шалгасан гэж тэмдэглэлээ.
	admin_doneUnverified: 'ner-e silγaγsan temdeγ-i čučalaba.', // Нэр шалгасан тэмдгийг цуцаллаа.
	admin_promoteReviewerTitle: 'qinaγči bolγaqu', // Хянагч болгох
	admin_promoteEditorTitle: 'rēdakht1ur bolγaqu', // Редактор болгох
	admin_pointReviewer:
		'qinaγči sanal-i debsiγülǰü, spam, dabqurdaγsan sanal-ača tataγalǰaǰu, sedqiγdel niγun-a.', // Хянагч саналыг дэвшүүлж, спам, давхардсан саналаас татгалзаж, сэтгэгдэл нууна.
	admin_pointEditor:
		'rēdakht1ur sanal siideǰü, üγe-yi ǰasaǰu, siideǰü, küčün ügei bolγaǰu, qümüs-ün erqe-yi uduridun-a.', // Редактор санал шийдэж, үгийг засаж, шийдэж, хүчингүй болгож, хүмүүсийн эрхийг удирдана.
	admin_pointRequest: 'qoyar-daqi rēdakht1ur ǰöbsiyerebel l öγerečileγden-e.', // Хоёр дахь редактор зөвшөөрвөл л өөрчлөгдөнө.
	admin_pointPublic:
		'erqe-yin öγerečilelte neite-dü qaraγdan-a. siltaγan-tai tani qamtu büridqel-dü orun-a.', // Эрхийн өөрчлөлт нийтэд харагдана. Шалтгаантай тань хамт бүртгэлд орно.
	admin_pointNotEligible:
		'šaγardalγ-a-yi bürin qangγaγ-a üγei tula erqe-yi ni aqiγulǰu bolqu üγei.', // Шаардлагыг бүрэн хангаагүй тул эрхийг нь ахиулж болохгүй.
	admin_promote: 'erqe aqiγulqu', // Эрх ахиулах
	admin_askSecond: 'qoyar-daqi rēdakht1ur-ača qüseqü', // Хоёр дахь редактороос хүсэх
	admin_demoteTitle: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_pointDemote: 'erqe-ber-iyen qideγ baiγsan ǰüil-iyen siγud qiǰü čadaqu üγei bolun-a.', // Эрхээрээ хийдэг байсан зүйлээ шууд хийж чадахгүй болно.
	admin_demoteTo: 'sin-e erqe', // Шинэ эрх
	admin_demote: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_blockTitle: 'qoriγlaqu', // Хориглох
	admin_pointBlock: 'saitu-du yaγu-ču qiǰü čadaqu üγei, büqü töqüγeremǰi-eče γarun-a.', // Сайтад юу ч хийж чадахгүй, бүх төхөөрөмжөөс гарна.
	admin_pointPrivate:
		'ene neite-dü qaraγdaqu üγei, büridqel-dü oruqu üγei. siltaγan-i ni ǰöbqen rēdakht1ur-nar qaran-a.', // Энэ нийтэд харагдахгүй, бүртгэлд орохгүй. Шалтгааныг нь зөвхөн редакторууд харна.
	admin_blockReasonHint: 'niγuča ǰöbqen rēdakht1ur-nar qaran-a. 1000 temdeγ-tü qürtel-e.', // Нууц: зөвхөн редакторууд харна. 1000 тэмдэгт хүртэл.
	admin_block: 'qoriγlaqu', // Хориглох
	admin_unblockTitle: 'qoriγ čučalaqu', // Хориг цуцлах
	admin_pointUnblock: 'daqin nebterüǰü, orulčaǰu bolun-a.', // Дахин нэвтэрч, оролцож болно.
	admin_unblock: 'qoriγ čučalaqu', // Хориг цуцлах
	admin_setRoleTitle: 'erqe toγtaγaqu', // Эрх тогтоох
	admin_pointSetRole: 'ǰöbqen erqileγči-yin erqe šaγardalγ-a, qoyar-daqi rēdakht1ur qereγ üγei.', // Зөвхөн эрхлэгчийн эрх: шаардлага, хоёр дахь редактор хэрэггүй.
	admin_setRoleTo: 'erqe', // Эрх
	admin_setRole: 'erqe toγtaγaqu', // Эрх тогтоох
	admin_agreeTitle: 'qoyar-daqi rēdakht1ur-iyar ǰöbsiyereqü', // Хоёр дахь редактороор зөвшөөрөх
	admin_pointAgree: 'qüseγsen siltaγan-tai ni siγud beyelen-e.', // Хүссэн шалтгаантай нь шууд биелнэ.
	admin_agree: 'ǰöbsiyereqü', // Зөвшөөрөх
	admin_withdrawTitle: 'qüselte-ben bučaγaǰu abqu', // Хүсэлтээ буцааж авах
	admin_declineTitle: 'qüselte-eče tataγalǰaqu', // Хүсэлтээс татгалзах
	admin_pointCancel: 'teden-dü yaγu-ču öγerečileγdeqü üγei. daqin qüseǰü bolun-a.', // Тэдэнд юу ч өөрчлөгдөхгүй. Дахин хүсэж болно.
	admin_withdraw: 'bučaγaǰu abqu', // Буцааж авах
	admin_decline: 'tataγalǰaqu', // Татгалзах
	admin_clearTitle: 'tülqiγür-i ni usadqaqu', // Түлхүүрийг нь устгах
	admin_pointClear: 'büqü tülqiγür-i ni usadqaǰu, büqü töqüγeremǰi-eče γarγan-a.', // Бүх түлхүүрийг нь устгаж, бүх төхөөрөмжөөс гаргана.
	admin_pointClearAfter: 'imeil-iyer daqin nebterüǰü, sin-e tülqiγür nemen-e.', // И-мэйлээр дахин нэвтэрч, шинэ түлхүүр нэмнэ.
	admin_pointClearWho:
		'qüselte-yi yaγ tere qümün γarγaγsan γedeγ-tü iteγel-tei bol l usadqan-a uu. imeil-i ni ungsidaγ qen-čü daraγ-a ni sin-e tülqiγür nemeǰü čadna.', // Хүсэлтийг яг тэр хүн гаргасан гэдэгт итгэлтэй бол л устгана уу. И-мэйлийг нь уншдаг хэн ч дараа нь шинэ түлхүүр нэмж чадна.
	admin_clearReasonHint: 'yaγaqiǰu qüseγsen, tere qümün mön γedeγ-i yaγaqiǰu medeγsen. niγuča.', // Яаж хүссэн, тэр хүн мөн гэдгийг яаж мэдсэн. Нууц.
	admin_clear: 'tülqiγür usadqaqu', // Түлхүүр устгах
	admin_verifyTitle: 'qauli yosun-u ner-e-yi silγaγsan γeǰü temdeγleqü', // Хууль ёсны нэрийг шалгасан гэж тэмдэглэх
	admin_pointVerify: 'ner-e-yi ni alban bičiγ-tei tulγaǰu silγaγsan.', // Нэрийг нь албан бичигтэй тулгаж шалгасан.
	admin_pointVerifyWhy: 'rēdakht1ur bolqu-du eγün-i šaγardadaγ.', // Редактор болоход үүнийг шаарддаг.
	admin_verify: 'ner-e silγaγsan γeǰü temdeγleqü', // Нэр шалгасан гэж тэмдэглэх
	admin_unverifyTitle: 'ner-e silγaγsan temdeγ-i čučalaqu', // Нэр шалгасан тэмдгийг цуцлах
	admin_pointUnverify: 'ner-e-yi daqin silγaǰu temdeγleqü qürtel-e rēdakht1ur bolǰu čadaqu üγei.', // Нэрийг дахин шалгаж тэмдэглэх хүртэл редактор болж чадахгүй.
	admin_unverify: 'temdeγ-i čučalaqu', // Тэмдгийг цуцлах
	admin_actionsTitle: 'qiǰü bolqu ǰüil', // Хийж болох зүйл
	admin_noActions: 'ende öγerečileqü ǰüil alaγ-a', // Энд өөрчлөх зүйл алга
	admin_noActionsSelf: 'ene bol ta. öber-ün-iyen erqe-yi öγerečilen bolqu üγei.', // Энэ бол та. Өөрийнхөө эрхийг өөрчилж болохгүй.
	admin_noActionsOwner: 'erqileγči-yin erqe-yi qen-čü öγerečilen bolqu üγei.', // Эрхлэгчийн эрхийг хэн ч өөрчилж болохгүй.
	admin_blockedTitle: 'qoriγlaγsan', // Хориглосон
	admin_blockedSince: 'qoriγlaγsan edür', // Хориглосон өдөр
	admin_reasonPrivate: 'siltaγan-i ǰöbqen rēdakht1ur-nar qaran-a.', // Шалтгааныг зөвхөн редакторууд харна.
	admin_towardReviewer: 'qinaγči bolqu-du', // Хянагч болоход
	admin_towardEditor: 'rēdakht1ur bolqu-du', // Редактор болоход
	admin_statsTitle: 'qiγsen aǰil', // Хийсэн ажил
	admin_statSuggested: 'sanal', // Санал
	admin_statAccepted: 'küliyen abuγsan', // Хүлээн авсан
	admin_statRejected: 'tataγalǰaγsan', // Татгалзсан
	admin_statWithdrawn: 'bučaγaǰu abuγsan', // Буцааж авсан
	admin_statOpen: 'siidegsen üγei', // Шийдээгүй
	admin_statDecisions: 'siidbüri', // Шийдвэр
	admin_statVotes: 'demǰigsen, eserγüčeγsen', // Дэмжсэн, эсэргүүцсэн
	admin_statComments: 'sedqiγdel', // Сэтгэгдэл
	admin_statPasskeys: 'tülqiγür', // Түлхүүр
	admin_roleHistory: 'erqe-yin teüqe', // Эрхийн түүх
	admin_roleHistoryEmpty: 'erqe ni öγerečileγdeǰü baiγ-a üγei', // Эрх нь өөрчлөгдөж байгаагүй
	admin_privateHistory: 'qoriγ, tülqiγür-ün öγerečilelte', // Хориг, түлхүүрийн өөрчлөлт
	admin_privateHistoryHint: 'neite-dü qaraγdaqu üγei. ǰöbqen rēdakht1ur-nar qaran-a.', // Нийтэд харагдахгүй. Зөвхөн редакторууд харна.
	admin_passkeysCleared: 'tülqiγür usadqaγsan', // Түлхүүр устгасан
	admin_rollbackTitle: 'öγerečilelte bučaγaqu', // Өөрчлөлт буцаах
	admin_rollbackLead:
		'niγen qümün-ü todurqai quγučaγan-du qiγsen öγerečilelte-yi bučaγan-a. eqileγed yaγ yaγu bolqu-yi qaraγ-a-du daraγ-a ni aǰillulna.', // Нэг хүний тодорхой хугацаанд хийсэн өөрчлөлтийг буцаана. Эхлээд яг юу болохыг хараад дараа нь ажиллуулна.
	admin_rollbackWho: 'orulčaγči-yin toγ-a', // Оролцогчийн дугаар
	admin_rollbackWhoHint: 'öγerečilelte-yi ni bučaγaqu qümün-ü toγ-a.', // Өөрчлөлтийг нь буцаах хүний дугаар.
	admin_rollbackWhoInvalid: 'orulčaγči-yin toγ-a bičin-e üü.', // Оролцогчийн дугаар бичнэ үү.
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
		'teden-eče qoisi öγer-e qümün öγerečilegsen, esbel quγučaγan-u daraγ-a öbersed-iyen öγerečilegsen.', // Тэднээс хойш өөр хүн өөрчилсөн, эсвэл хугацааны дараа өөрсдөө өөрчилсөн.
	admin_rollbackWhyRuled: 'siidügsen üγe tula öγerečileqü-dü qoyar-daqi rēdakht1ur qereγtei.', // Шийдсэн үг тул өөрчлөхөд хоёр дахь редактор хэрэгтэй.
	admin_rollbackLeaves: 'üledeγeqü', // Үлдээх
	admin_rollbackLater: 'daraγ-a-yin öγerečilelte', // Дараагийн өөрчлөлт
	admin_rollbackUnchanged: 'ali qedü-yin qaγučin-iyar-iyan', // Аль хэдийн хуучнаараа
	admin_rollbackUnchangedHint:
		'öγerečilelte-nüγüd ni bey-e bi-ben arilγaγsan tula bičiqü ǰüil alaγ-a.', // Өөрчлөлтүүд нь бие биенээ арилгасан тул бичих зүйл алга.
	admin_rollbackSuggestions: 'tataγalǰaqu sanal', // Татгалзах санал
	admin_rollbackSuggestionsHint:
		'teden-ü ene quγučaγan-du neγeγeγsen, siidegsen üγei sanal, basa teden-ü ǰöbsiyereγsen-čü qoyar-daqi rēdakht1ur-i qüliyeǰü bui sanal.', // Тэдний энэ хугацаанд нээсэн, шийдээгүй санал, бас тэдний зөвшөөрсөн ч хоёр дахь редакторыг хүлээж буй санал.
	admin_rollbackComments: 'niγuqu sedqiγdel', // Нуух сэтгэгдэл
	admin_rollbackCommentsHint:
		'teden-ü ene quγučaγan-du bičigsen sedqiγdel. daraγ-a ni daqin qaraγulǰu bolun-a.', // Тэдний энэ хугацаанд бичсэн сэтгэгдэл. Дараа нь дахин харуулж болно.
	admin_rollbackRequests: 'čučalaqu qüselte', // Цуцлах хүсэлт
	admin_rollbackRequestsHint:
		'teden-ü ene quγučaγan-du γarγaγsan, qoyar-daqi rēdakht1ur-i qüliyeǰü bui qüselte.', // Тэдний энэ хугацаанд гаргасан, хоёр дахь редакторыг хүлээж буй хүсэлт.
	admin_rollbackCommentsHidden: 'niγuγsan sedqiγdel', // Нуусан сэтгэгдэл
	admin_rollbackRequestsCancelled: 'čučalaγsan qüselte', // Цуцалсан хүсэлт
	admin_rollbackNothing: 'bučaγaqu ǰüil alaγ-a', // Буцаах зүйл алга
	admin_rollbackRunTitle: 'bučaγalta-yi aǰillaγulqu', // Буцаалтыг ажиллуулах
	admin_rollbackPointExact:
		'deger-e qaraγuluγsan-i bügüdeger-i ni niγen udaγ-a kin-e. tegün-eče qoisi öγerečilelte γaruγsan bol ǰoγsuγad sin-e tölübleγe-yi qaraγulun-a.', // Дээр харуулсныг бүгдийг нь нэг удаа хийнэ. Түүнээс хойш өөрчлөлт гарсан бол зогсоод шинэ төлөвлөгөөг харуулна.
	admin_rollbackPointKept: 'yaγu-ču usadqu üγei. bučaγaγsan öγerečilelte büri teüqe-dü üleden-e.', // Юу ч устахгүй. Буцаасан өөрчлөлт бүр түүхэнд үлдэнэ.
	admin_rollbackPointReason: 'bučaγalta-yin bičiqü öγerečilelte büri-tü siltaγan qamtu orun-a.', // Буцаалтын бичих өөрчлөлт бүрт шалтгаан хамт орно.
	admin_rollbackCode: 'sanal-ača tataγalǰaqu siltaγan', // Саналаас татгалзах шалтгаан
	admin_rollbackRun: 'bučaγaqu', // Буцаах
	admin_rollbackDoneTitle: 'bučaγal-a', // Буцаалаа
	admin_rollbackDone: 'öγerečilelte-nüγüd-i bučaγal-a.', // Өөрчлөлтүүдийг буцаалаа.
	admin_rollbackEvent: 'büridqel-dü qaraqu', // Бүртгэлд харах
	admin_rollbackEntriesChanged: 'öγerečilegsen üγe', // Өөрчилсөн үг
	admin_rollbackSuggestionsRejected: 'tataγalǰaγsan sanal', // Татгалзсан санал
	admin_rollbackEventsUndone: 'bučaγaγsan öγerečilelte', // Буцаасан өөрчлөлт
	admin_rollbackEventsSkipped: 'üledeγeγsen öγerečilelte', // Үлдээсэн өөрчлөлт
	admin_rollbackAnother: 'öγer-e bučaγalta', // Өөр буцаалт
	admin_entryHeading: 'üγe', // Үг
	admin_version: 'qubilburi', // Хувилбар
	admin_reviewedBy: 'qinaγsan', // Хянасан:
	admin_replacedBy: 'orun-a ni oruγsan üge', // Оронд нь орсон үг:
	admin_entryPublic: 'üγe-yin qaγudasu', // Үгийн хуудас
	admin_entryHistory: 'teüqe', // Түүх
	admin_entryApplied: 'qadaγalal-a.', // Хадгаллаа.
	admin_entryPending: 'ileγel-e. qoyar-daqi rēdakht1ur ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Илгээлээ. Хоёр дахь редактор зөвшөөрөхийг хүлээж байна.
	admin_entryOpenSuggestion: 'sanal-i neγeγeqü', // Саналыг нээх
	admin_secondTitle: 'ene üγe-yi siidügsen', // Энэ үгийг шийдсэн
	admin_secondText:
		'öγerečilelte tani siγud oruqu üγei. tan-u küliyen abuγsan sanal bolǰu, qoyar-daqi rēdakht1ur-i qüliyen-e.', // Өөрчлөлт тань шууд орохгүй. Таны хүлээн авсан санал болж, хоёр дахь редакторыг хүлээнэ.
	admin_secondOwner: 'ene üγe-yi siidügsen. ta erqileγči tula öγerečilelte tani siγud orun-a.', // Энэ үгийг шийдсэн. Та эрхлэгч тул өөрчлөлт тань шууд орно.
	admin_waitingTitle: 'qoyar-daqi rēdakht1ur-i qüliyeǰü bain-a', // Хоёр дахь редакторыг хүлээж байна
	admin_waitingHint: 'öγer-e rēdakht1ur sanal-un qaγudasun-du ǰöbsiyerečü bolun-a.', // Өөр редактор саналын хуудсанд зөвшөөрч болно.
	admin_acceptedBy: 'küliyen abuγsan', // Хүлээн авсан:
	admin_editTitle: 'ǰasaqu', // Засах
	admin_editHint: 'üγe, tölüb-i qamtu ǰasan-a.', // Үг, төлвийг хамт засна.
	admin_fieldRoman: 'γaliγ', // Галиг
	admin_fieldRomanHint:
		'mongγul bičiγ γaliγ-ača γarun-a. üsüg-ün öger-e qelberi-yi cifr-iyer, tasurqai a, e-yin emüneqi ǰai-yi ǰiruγasu-bar bičin-e.', // Монгол бичиг галигаас гарна. Үсгийн өөр хэлбэрийг цифрээр, тасархай а, э-гийн өмнөх зайг зураасаар бичнэ.
	admin_fieldCyrillic: 'khirill', // Кирилл
	admin_fieldCyrillicHint: 'mör büri-tü niγen bičilγe. eqin-ü ni toluγai üγe.', // Мөр бүрт нэг бичлэг. Эхнийх нь толгой үг.
	admin_fieldKind: 'törül', // Төрөл
	admin_fieldPos: 'üges-ün aimaγ', // Үгсийн аймаг
	admin_posNone: 'todurqai üγei', // Тодорхойгүй
	admin_fieldMisspellings: 'buruγu bičilγe', // Буруу бичлэг
	admin_fieldMisspellingsHint: 'γaliγ-iyar, mör büri-tü niγen.', // Галигаар, мөр бүрт нэг.
	admin_fieldUnstableN: 'toγtaburi üγei n', // Тогтворгүй н
	admin_fieldUnstableNHint: 'ečüs-ün n γarču, γegdedeg.', // Эцсийн н гарч, гээгддэг.
	admin_fieldStatus: 'tölüb', // Төлөв
	admin_fieldReplacedBy: 'orun-a ni oruγsan üge', // Оронд нь орсон үг
	admin_fieldReplacedByHint:
		'orun-a ni oruγsan üge-yin toγ-a-yi bičin-e. baiqu ügei bol qoγusun üldegen-e.', // Оронд нь орсон үгийн дугаарыг бичнэ. Байхгүй бол хоосон үлдээнэ.
	admin_save: 'qadaγalaqu', // Хадгалах
	admin_fileForSecond: 'qoyar-daqi rēdakht1ur-tü ileγeqü', // Хоёр дахь редакторт илгээх
	admin_ruleTitle: 'baiγ-a-bar ni siidkü', // Байгаагаар нь шийдэх
	admin_pointRule:
		'üγe-yi odu baiγ-a-bar ni siidün-e. čaγasida qoyar-daqi rēdakht1ur ǰöbsiyerebel l öγerečileγden-e.', // Үгийг одоо байгаагаар нь шийднэ. Цаашид хоёр дахь редактор зөвшөөрвөл л өөрчлөгдөнө.
	admin_rule: 'siidkü', // Шийдэх
	admin_rejectTitle: 'üγe-yi küčün ügei bolγaqu', // Үгийг хүчингүй болгох
	admin_pointReject:
		'küčün ügei üγe tolin-du üledeǰü, orun-a ni oruγsan üγe baibal teγün uruγu ǰiγan-a.', // Хүчингүй үг толинд үлдэж, оронд нь орсон үг байвал түүн рүү заана.
	admin_reject: 'küčün ügei bolγaqu', // Хүчингүй болгох
	admin_splitTitle: 'salγaqu', // Салгах
	admin_splitHint: 'qedü qedün khirill toluγai üγe-tei tula qedü qedün üγe baiǰu bolun-a.', // Хэд хэдэн кирилл толгой үгтэй тул хэд хэдэн үг байж болно.
	admin_split: 'üγe-yi salγaqu', // Үгийг салгах

	// The pages about the site, the downloads and the contributors
	info_aboutTitle: 'gege toli-yin tuqai', // Гэгэ толийн тухай
	info_policyTitle: 'rēdakhci-yin bodulγ-a', // Редакцийн бодлого
	info_termsTitle: 'orulčaqu, asiγlaqu nöküčel', // Оролцох, ашиглах нөхцөл
	info_privacyTitle: 'niγučalal-un bodulγ-a', // Нууцлалын бодлого
	info_updated: 'sinečilegsen {date}', // Шинэчилсэн {date}
	info_contents: 'γarčiγ', // Гарчиг
	info_dlTitle: 'tataǰu abqu', // Татаж авах
	info_dlLead:
		'toli-yin bügüde öggügdel-i üne ügei tataǰu, ner-e-yi ni durdaγad čilüge-tei asiγlaγarai.', // Толийн бүх өгөгдлийг үнэгүй татаж, нэрийг нь дурдаад чөлөөтэй ашиглаарай.
	info_dlAllTitle: 'büqü üge niγen dor-a', // Бүх үг нэг дор
	info_dlAllCount: '{count} üge. mongγul bičig, khirill bičilγe, γalig, tügemel aldaγ-a.', // {count} үг: монгол бичиг, кирилл бичлэг, галиг, түгээмэл алдаа.
	info_dlZipHint:
		'GitHub deger-e-ki toli-yin qabtasu-yi bütün-iyer ni niγen ZIP fayil-iyar tatan-a.', // GitHub дээрх толийн хавтсыг бүтнээр нь нэг ZIP файлаар татна.
	info_dlBrowse: 'GitHub deger-e üǰekü', // GitHub дээр үзэх
	info_dlFirst:
		'edür büri ulaγanbaγatur-un čaγ-iyar 11 čaγ-tu šinečileǰü, sar-a büri-yin qaγulbur-i {date} edür-eče ende γarγan-a.', // Өдөр бүр Улаанбаатарын цагаар 11:00-д шинэчилж, сар бүрийн хуулбарыг {date} өдрөөс энд гаргана.
	info_dlSnapshotFiles: 'sar-a-yin qaγulbur {date}', // Сарын хуулбар, {date}
	info_dlFormats: 'ali kelberi-yi songγuqu bui?', // Аль хэлбэрийг сонгох вэ?
	info_dlCsvTitle: 'qüsnegt', // Хүснэгт
	info_dlCsvLine: 'Excel, Google Sheets deger-e negegeǰü, üges-i erembeleǰü siγün-e.', // Excel, Google Sheets дээр нээж, үгсийг эрэмбэлж шүүнэ.
	info_dlSqliteTitle: 'öggügdel-ün sang', // Өгөгдлийн сан
	info_dlSqliteLine: 'niγen fayil. qaiγulta kiǰü, toγalaqu-du amur.', // Нэг файл. Хайлт хийж, тоолоход амар.
	info_dlJsonlTitle: 'mör büri niγen üge', // Мөр бүр нэг үг
	info_dlJsonlLine: 'büqü talbur-tai ni. GitHub deger-e-ki fayil-ud-ču eimü.', // Бүх талбартай нь. GitHub дээрх файлууд ч ийм.
	info_dlCredit: 'ner-e-yi ni durdaγarai', // Нэрийг нь дурдаарай
	info_dlCreditLead:
		'toli-yi qaγulǰu, ögerečileǰü, arilǰiy-a-du-ču asiγlaǰu bolun-a. niγen l nöküčel-tei, ene mör-i qamtu bičin-e üü.', // Толийг хуулж, өөрчилж, арилжаанд ч ашиглаж болно. Нэг л нөхцөлтэй: энэ мөрийг хамт бичнэ үү.
	info_dlCopyCredit: 'mör-i qaγulqu', // Мөрийг хуулах
	info_dlDev: 'kögǰigülügčid-tü', // Хөгжүүлэгчдэд
	info_dlDevLead:
		'fayil büri-yin SHA 256, edür büri-yin γarγalta, ögerečilelte-yin büridkel, talbur-un tailburi.', // Файл бүрийн SHA-256, өдөр бүрийн гаргалт, өөрчлөлтийн бүртгэл, талбарын тайлбар.
	info_dlClone: 'Git asiγlan qaγulqu', // Git ашиглан хуулах
	info_dlTaken: 'abuγsan edür {date}', // Авсан өдөр: {date}
	info_dlCheck: 'tataγsan fayil-iyan silγaqu', // Татсан файлаа шалгах
	info_dlCheckLead:
		'fayil-iyan SHA256SUMS fayil-tai nigen qabtasu-du kigeged ene tusiyal-i aǰillaγulun-a.', // Файлаа SHA256SUMS файлтай нэг хавтсанд хийгээд энэ тушаалыг ажиллуулна:
	info_dlCheckOk: 'OK γarbal fayil bürin bütün.', // OK гарвал файл бүрэн бүтэн.
	info_dlToday: 'edür büri-yin γarγalta', // Өдөр бүрийн гаргалт
	info_dlTodayLead:
		'edür büri ulaγanbaγatur-un čaγ-iyar 11 čaγ-tu sin-e-ber γarγadaγ. šaqaγ-a ügei, GitHub deger-e-ki öggügdel-ün qabtasu-tai yaγ adali fayil.', // Өдөр бүр Улаанбаатарын цагаар 11:00-д шинээр гаргадаг. Шахаагүй, GitHub дээрх data хавтсан дахь файлтай яг ижил.
	info_dlHead: 'segül-ün ögerečilelte, toγ-a, fayil büri-yin kemǰiy-e, SHA 256', // Сүүлийн өөрчлөлт, тоо, файл бүрийн хэмжээ, SHA-256
	info_dlEvents: 'ögerečilelte-yin büridkel', // Өөрчлөлтийн бүртгэл
	info_dlExported: 'γarγaγsan {date}', // Гаргасан: {date}
	info_dlNoExport: 'önüdür-ün γarγalta qaraqan γaraγ-a ügei', // Өнөөдрийн гаргалт хараахан гараагүй
	info_dlNoExportHint: 'tere kürtel-e GitHub deger-e-eče tataγarai.', // Тэр хүртэл GitHub-аас татаарай.
	info_dlZip: 'ZIP fayil tataqu', // ZIP файл татах
	info_dlReadme: 'README ungsiqu', // README унших
	info_peopleTitle: 'orulčaγčid', // Оролцогчид
	info_peopleLead: 'toli-yi bütügeǰü bui kümüs. kümün büri-yin kigsen aǰil neite-dü ile.', // Толийг бүтээж буй хүмүүс. Хүн бүрийн хийсэн ажил нийтэд ил.
	info_peopleOrder: 'küliyen abuγsan sanal, qinaγsan üge-yin toγ-a-bar ǰiγsaγaγsan.', // Хүлээн авсан санал, хянасан үгийн тоогоор жагсаасан.
	info_accepted: 'küliyen abuγsan sanal', // Хүлээн авсан санал
	info_reviews: 'qinaγsan üge', // Хянасан үг
	info_changes: 'ögerečilelte', // Өөрчлөлт
	info_joined: 'büridkegülügsen {date}', // Бүртгүүлсэн: {date}
	info_noPeople: 'orulčaγči qaraqan alaγ-a', // Оролцогч хараахан алга
	info_noPeopleHint: 'üge, ǰasabur sanal bolγaγsan kümün ende γarun-a.', // Үг, засвар санал болгосон хүн энд гарна.
	info_roleHistory: 'erke-yin teüke', // Эрхийн түүх
	info_changedBy: 'ögerečilegsen', // Өөрчилсөн
	info_numberedNote: 'ner-e-ben bisi, dugar-iyan qaruγulqu-yi songγuγsan.', // Нэрээ биш, дугаараа харуулахыг сонгосон.
	info_scriptCyrillic: 'khirill', // Кирилл
	info_scriptLatin: 'latin', // Латин
	info_noReviews: 'qinaγsan üge alaγ-a', // Хянасан үг алга
	info_noWork: 'ögerečilelte qaraqan alaγ-a', // Өөрчлөлт хараахан алга
	info_suggestion: 'sanal', // Санал
	info_work: 'kigsen aǰil', // Хийсэн ажил
	info_reviewedCount: '{count} üge qinaγsan', // {count} үг хянасан
	info_reviewedOne: '{count} üge qinaγsan', // {count} үг хянасан
	info_importedCount: '{count} mör oruγuluγsan', // {count} мөр оруулсан
	info_imported: 'oruγuluγsan üge', // Оруулсан үг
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
	word_splitText: 'ende nige-eče olan khirill üge bui. tusγai salγaqu keregtei bayiǰu maγad.', // Энд нэгээс олон кирилл үг бий. Тусад нь салгах хэрэгтэй байж магадгүй.
	word_rejectedTitle: 'ene bičilge küčün ügei boluγsan', // Энэ бичлэг хүчингүй болсон
	word_replacedBy: 'orun-a ni oruγsan üge', // Оронд нь орсон үг
	word_onward: 'tere ni basa solibai', // Тэр нь бас солигдсон
	word_replaces: 'ene üge-ber soliγsan bičilge', // Энэ үгээр сольсон бичлэг
	word_replacesHint: 'küčün ügei boluγsan, orun-a ni ene üge oruγsan.', // Хүчингүй болсон, оронд нь энэ үг орсон.
	word_unstableText: 'üge-yin ečüs-ün n ǰarim nökür-ün emün-e l γarun-a.', // Үгийн эцсийн н зарим нөхцөлийн өмнө л гарна.
	word_cite: 'isi tataqu', // Иш татах
	word_citeAuthors: 'gege toli-yin orulčaγčid', // Гэгэ толийн оролцогчид
	word_citeHint: 'ene qayiγ keziy-e-čü ögerečilegdekü ügei.', // Энэ хаяг хэзээ ч өөрчлөгдөхгүй.
	word_codePoints: 'temdeg-ün khod1', // Тэмдэгтийн код
	word_codePointsHint: 'ene bičilge yamar temdeg-üd-eče bürildügsen ni.', // Энэ бичлэг ямар тэмдэгтүүдээс бүрдсэн нь.
	word_updated: 'següle-dü ögerečilegsen', // Сүүлд өөрчилсөн
	word_copy: 'qaγulqu', // Хуулах
	word_also: 'mön', // Мөн
	word_saidRuled: 'rēdakht1ur silγaǰu batulaγsan.', // Редактор шалгаж баталсан.
	word_saidRuledByRule: 'rēdakht1ur neyitelig dürim-iyer batulaγsan.', // Редактор нийтлэг дүрмээр баталсан.
	word_saidProposed: 'kümün silγaγsan, rēdakht1ur qaraqan batulaγ-a ügei.', // Хүн шалгасан, редактор хараахан батлаагүй.
	word_saidUnreviewed: 'qaraqan ken-čü silγaγ-a ügei. yekengki-dü-ben ǰöb-čü batalγ-a ügei.', // Хараахан хэн ч шалгаагүй. Ихэнхдээ зөв ч баталгаагүй.
	word_saidRejected: 'buruγu γeǰü qasuγsan bičilge.', // Буруу гэж хассан бичлэг.
	word_wrongTitle: 'ene bičilge buruγu', // Энэ бичлэг буруу
	word_rightOne: 'ǰöb ni', // Зөв нь
	word_wrong: 'buruγu', // Буруу
	word_right: 'ǰöb', // Зөв
	word_letters: 'üsüg üsüg-iyer ni', // Үсэг үсгээр нь
	word_latin: 'latin üsüg-iyer', // Латин үсгээр
	word_cpMvs: 'egesig tusγaγarlaγči', // эгшиг тусгаарлагч
	word_cpFvs: 'qelberi songγuγči {n}', // хэлбэр сонгогч {n}
	word_cpNnbsp: 'narin ǰai', // нарийн зай
	word_kindStem: 'nöküčel, daγaburi ǰalγaγ-a ügei üge', // Нөхцөл, дагавар залгаагүй үг
	word_kindForm: 'nöküčel, daγaburi ǰalγaγsan qelberi', // Нөхцөл, дагавар залгасан хэлбэр

	// The history of an entry: /w/[id]/history
	word_fix: 'ǰasaqu', // Засах
	word_split: 'salγaqu', // Салгах
	word_goRight: 'ǰöb üge-dür očiqu', // Зөв үг рүү очих
	word_openSuggestions: 'küliyegdeǰü bui sanal', // Хүлээгдэж буй санал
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
	history_event: 'ögerečilelte', // Өөрчлөлт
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
	history_fieldReplacedBy: 'orun-a ni oruγsan üge', // Оронд нь орсон үг
	history_bichigChanged: 'bičilge-yi ögerečilegsen', // Бичлэгийг өөрчилсөн
	history_romanChanged: 'latin bičilge-yi ögerečilegsen', // Латин бичлэгийг өөрчилсөн
	history_cyrillicChanged: 'khirill üge-yi ögerečilegsen', // Кирилл үгийг өөрчилсөн
	history_cyrillicAdded: 'khirill üge nemegsen', // Кирилл үг нэмсэн
	history_cyrillicRemoved: 'khirill üge qasuγsan', // Кирилл үг хассан
	history_statusChanged: 'tölüb-i ögerečilegsen', // Төлөвийг өөрчилсөн
	history_misspellingsAdded: 'buruγu bičilge nemegsen', // Буруу бичлэг нэмсэн
	history_misspellingsRemoved: 'buruγu bičilge qasuγsan', // Буруу бичлэг хассан
	history_reviewed: 'silγaγsan', // Шалгасан
	history_reviewRemoved: 'silγalta-yi qasuγsan', // Шалгалтыг хассан
	history_checked: 'silγaγsan', // Шалгасан
	history_inLog: 'büridkel-eče üǰekü', // Бүртгэлээс үзэх

	// Recent changes: /changes
	changes_title: 'següle-yin ögerečilelte', // Сүүлийн өөрчлөлт
	changes_lead: 'toli-yin següle-yin ögerečilelte, sin-e-eče ni.', // Толийн сүүлийн өөрчлөлт, шинээс нь.
	changes_filter: 'qaraγulqu', // Харуулах (read out)
	changes_all: 'bügüde', // Бүгд
	changes_entries: 'üge', // Үг
	changes_suggestions: 'sanal', // Санал
	changes_roles: 'erke', // Эрх
	changes_emptyTitle: 'ögerečilelte qaraqan alaγ-a', // Өөрчлөлт хараахан алга
	changes_emptyText: 'ken nige toli-yi ögerečilekü-dür ende γarun-a.', // Хэн нэгэн толийг өөрчлөхөд энд гарна.
	changes_older: 'emüneki ögerečilelte', // Өмнөх өөрчлөлт
	changes_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	changes_feed: 'Atom subaγ-iyar daγaqu', // Atom сувгаар дагах
	changes_log: 'bügüde büridkel', // Бүх бүртгэл
	changes_changed: 'ögerečilegsen', // Өөрчилсөн
	changes_began: 'toli {count} mör-tei ekilegsen', // Толь {count} мөртэй эхэлсэн
	changes_beganSplit: 'egün-ü {words} ni üge, {rejected} ni buruγu γeǰü qasuγsan kelberi.', // Үүний {words} нь үг, {rejected} нь буруу гэж хассан хэлбэр.
	changes_beganSee: 'büridkel-eče üǰekü', // Бүртгэлээс үзэх
	changes_since:
		'emün-e ni qinaǰu siidügsen üges kebeber-iyen oruγsan. tegün-eče qoyisi kigsen ögerečilelte ende γarun-a.', // Өмнө нь хянаж шийдсэн үгс хэвээрээ орсон. Түүнээс хойш хийсэн өөрчлөлт энд гарна.
	changes_reviewsTitle: 'ekilekü-eče emün-e qinaγsan', // Эхлэхээс өмнө хянасан

	// The event log: /log, /log/[n]
	log_typeImport: 'gege toli-dur oruγuluγsan', // Гэгэ толинд оруулсан
	log_typeCreate: 'sin-e üge nemegsen', // Шинэ үг нэмсэн
	log_typeEdit: 'ǰasaγsan', // Зассан
	log_typeSplit: 'salγaγsan', // Салгасан
	log_typeOpen: 'sanal iregsen', // Санал ирсэн
	log_typePropose: 'rēdakht1ur-tü debsigülügsen', // Редакторт дэвшүүлсэн
	log_typeAccept: 'sanal-i küliyen abuγsan', // Саналыг хүлээн авсан
	log_typeReject: 'sanal-ača tataγalǰaγsan', // Саналаас татгалзсан
	log_typeWithdraw: 'sanal-iyan bučaγaǰu abuγsan', // Саналаа буцааж авсан
	log_typeRole: 'erke ögerečilegsen', // Эрх өөрчилсөн
	log_typeRollback: 'ögerečilelte-yi bučaγaγsan', // Өөрчлөлтийг буцаасан
	log_title: 'ögerečilelte-yin büridkel', // Өөрчлөлтийн бүртгэл
	log_lead:
		'toli-dur oruγsan ögerečilelte büri ende daraγalal-iyar-iyan üleden-e. ken-ču öber-iyen silγaǰu bolun-a.', // Толинд орсон өөрчлөлт бүр энд дарааллаараа үлдэнэ. Хэн ч өөрөө шалгаж болно.
	log_number: 'd1uγar', // Дугаар
	log_time: 'čaγ', // Цаг
	log_type: 'törül', // Төрөл
	log_actor: 'ken', // Хэн
	log_head: 'següle-yin ögerečilelte', // Сүүлийн өөрчлөлт
	log_jump: 'ögerečilelte-dür očiqu', // Өөрчлөлт рүү очих
	log_go: 'očiqu', // Очих
	log_older: 'emüneki ögerečilelte', // Өмнөх өөрчлөлт
	log_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	log_verifyTitle: 'γinǰi-yi öber-iyen silγaqu', // Гинжийг өөрөө шалгах
	log_verifyFiles:
		'ögerečilelte-yi sar-a büri-ber ni nige fayil-du, següle-yin qesi-yi tusγai fayil-du qadaγaladaγ.', // Өөрчлөлтийг сар бүрээр нь нэг файлд, сүүлийн хэшийг тусдаа файлд хадгалдаг.
	log_verifyHow:
		'ögerečilelte büri-yin talbur-ud-i sin-e mör-iyer ǰalγaǰu SHA 256 toγačan-a. γaruγsan qesi ni tere ögerečilelte-yin qesi, daraγaki-yin emüneki qesi.', // Өөрчлөлт бүрийн талбаруудыг шинэ мөрөөр залгаад SHA-256 тооцно. Гарсан хэш нь тэр өөрчлөлтийн хэш, дараагийнхын өмнөх хэш.
	log_example: 'ǰiši-e khod1', // Жишээ код
	log_line: 'fayil-du bičigdegsen-iyer-iyen', // Файлд бичигдсэнээрээ
	log_hashed: 'qesilegsen bičig', // Хэшлэсэн текст
	log_hashedHint: 'ülü üǰegdekü temdeg-i khod1-iyar ni qaraγuluγsan.', // Үл үзэгдэх тэмдэгтийг кодоор нь харуулсан.
	log_matches: 'qesi taγaraǰu bain-a', // Хэш таарч байна
	log_mismatch: 'qesi taγaraqu ügei bain-a', // Хэш таарахгүй байна
	log_linked: 'emüneki ögerečilelte-tei-ben qolbuγdaγsan', // Өмнөх өөрчлөлттэйгээ холбогдсон
	log_unlinked: 'emüneki ögerečilelte-tei-ben qolbuγdaγ-a ügei', // Өмнөх өөрчлөлттэйгээ холбогдоогүй
	log_first: 'ekin-ü ögerečilelte', // Эхний өөрчлөлт
	log_download: 'yaγ ene bičig-i tataqu', // Яг энэ текстийг татах
	log_subject: 'ken-ü tuqai', // Хэний тухай
	log_entry: 'üge', // Үг
	log_count: '{count} ögerečilelte', // {count} өөрчлөлт
	log_newestFirst: 'sin-e ni eke-dü-ben', // Шинэ нь эхэндээ
	log_check: 'büridkel-i silγaqu', // Бүртгэлийг шалгах
	log_intact: 'qesi ni büridkel-tei taγaraǰu bain-a', // Хэш нь бүртгэлтэй таарч байна
	log_raw: 'tüqei öggügdel, qesi', // Түүхий өгөгдөл, хэш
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
	search_examples: 'ǰišiy-e ni', // Жишээ нь
	search_recent: 'segül-ün öγerečilelte', // Сүүлийн өөрчлөлт
	search_recentAll: 'bügüde öγerečilelte', // Бүх өөрчлөлт
	search_paths: 'busu', // Бусад
	search_pathSuggestions: 'sin-e üge, ǰasabur sanal bolγaqu', // Шинэ үг, засвар санал болгох
	search_pathDownload: 'toli-yi bütün-iyer ni tataqu', // Толийг бүтнээр нь татах
	search_pathAbout: 'toli-yin tuqai', // Толийн тухай
	search_didYouMean: 'egün-i qaiγsan uu?', // Үүнийг хайсан уу?
	search_misspelling: 'buruγu bičilge', // Буруу бичлэг
	search_groupHeadword: 'taγaraγsan üge', // Таарсан үг
	search_groupSpelling: 'öger-e bičilge', // Өөр бичлэг
	search_groupBichig: 'mongγul bičig-iyer', // Монгол бичгээр
	search_groupRoman: 'latin üsüg-iyer', // Латин үсгээр
	search_groupLoose: 'töstei üge', // Төстэй үг
	search_groupSubstring: 'öger-e üge-yin dotur-a', // Өөр үгийн дотор
	search_groupRejected: 'küčün ügei üge', // Хүчингүй үг
	search_replacedBy: 'orun-a ni oruγsan üge', // Оронд нь орсон үг
	search_noneHint:
		'bičilge-ben silγaγad daqin qaiγarai. toli-du ügei üge bol nemekü-yi sanal bolγaǰu bolun-a.', // Бичлэгээ шалгаад дахин хайгаарай. Толинд байхгүй үг бол нэмэхийг санал болгож болно.
	search_noneNew: 'sin-e üge sanal bolγaqu', // Шинэ үг санал болгох
	search_wordCount: '{count} üge', // {count} үг
	search_ruled: 'segül-dü siidügsen üge', // Сүүлд шийдсэн үг
	search_nearHint: '{q} geǰü ekiledeg üge', // «{q}» гэж эхэлдэг үг
	search_near: 'oiralčaγ-a üge', // Ойролцоо үг
	search_none: '{q} gegsen üge oldaγsan ügei', // «{q}» гэсэн үг олдсонгүй
	search_found: '{count} üge oldaba', // {count} үг олдлоо
	spelling_which: 'ali üge bui?', // Аль үг вэ?
	spelling_whichHint: 'ingǰü bičideg {count} üge bain-a.', // Ингэж бичдэг {count} үг байна.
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
	scriptInput_keyboardHint:
		'tobči büri γar deger-e-ki orun-iyar-iyan bičin-e. ǰiruγasu daγaburi ǰalγan-a.', // Товч бүр гар дээрх байрлалаараа бичнэ. Зураас дагавар залгана.
	scriptInput_layout: 'γar-un bairilal', // Гарын байрлал
	scriptInput_layoutStandard: 'st1andart', // Стандарт
	scriptInput_layoutLatin: 'lat1in', // Латин
	scriptInput_layoutMonkhgal: 'möngkegal', // Мөнхгал
	scriptInput_layoutSystem: 'öber-ün γar', // Өөрийн гар
	scriptInput_preview: 'bičigsen ni', // Бичсэн нь
	scriptInput_romanization: 'γaliγ', // Галиг
	scriptInput_codePoints: 'temdeg-tü-yin kod', // Тэмдэгтийн код
	scriptInput_checks: 'silγalta', // Шалгалт
	scriptInput_clean: 'aldaγ-a oldaγsan ügei.', // Алдаа олдсонгүй.
	scriptInput_problem: 'bičilge-dü aldaγ-a bain-a.', // Бичлэгт алдаа байна.
	scriptInput_fix: 'ǰasaqu', // Засах
	scriptInput_fixAll: 'bügüde-yi ǰasaqu', // Бүгдийг засах
	scriptInput_draft: 'kirill-eče qörbegülkü', // Кириллээс хөрвүүлэх
	scriptInput_draftInput: 'kirill üge', // Кирилл үг
	scriptInput_draftButton: 'qörbegülkü', // Хөрвүүлэх
	scriptInput_draftWaiting: 'eqileγed kirill-iyer bičin-e üü.', // Эхлээд кириллээр бичнэ үү.
	scriptInput_drafting: 'qörbegülǰü bain-a', // Хөрвүүлж байна…
	scriptInput_draftNone: 'ene üge-yi qörbegülǰü čidaγsan ügei. γaliγ-iyar bičin-e üü.', // Энэ үгийг хөрвүүлж чадсангүй. Галигаар бичнэ үү.
	scriptInput_draftFailed: 'qörbegülǰü čidaγsan ügei. daqin oruldun-a uu.', // Хөрвүүлж чадсангүй. Дахин оролдоно уу.
	scriptInput_draftNotice:
		'masin-iyar qörbegülügsen tula aldaγ-a-tai baiǰu bolun-a. silγaγad, ǰöb bol batalan-a uu.', // Машинаар хөрвүүлсэн тул алдаатай байж болно. Шалгаад, зөв бол баталгаажуулна уу.
	scriptInput_draftConfirm: 'ǰöb bain-a', // Зөв байна
	scriptInput_draftOthers: 'öger-e qubilburi', // Өөр хувилбар
	scriptInput_details: 'delgerenggüi', // Дэлгэрэнгүй
	scriptInput_marksHint:
		'ǰiruγasu daγaburi ǰalγan-a. üsüg-ün aru-ača bičigsen nige-eče dörbe kürtel-e cifr tere üsüg-ün öger-e kelberi-yi songγun-a.', // Зураас дагаврыг залгана. Үсгийн араас бичсэн 1–4 цифр тэр үсгийн өөр хэлбэрийг сонгоно.

	// Signing in and the account (account_…)
	account_signInLead: 'imeil-iyer tani nebterekü qolbuγasu ilegen-e. niγuča üge kereg ügei.', // И-мэйлээр тань нэвтрэх холбоос илгээнэ. Нууц үг хэрэггүй.
	account_email: 'imeil qayaγ', // И-мэйл хаяг
	account_emailHint: 'angq-a nebterebel orulčaγči bolun-a. qayaγ-i tan-u ken-dü-čü qaraγulqu ügei.', // Анх нэвтэрвэл оролцогч болно. Хаягийг тань хэнд ч харуулахгүй.
	account_sendLink: 'qolbuγasu ilegekü', // Холбоос илгээх
	account_errorEmail: 'imeil qayaγ buruγu bain-a. silγaγad daqin bičin-e üü.', // И-мэйл хаяг буруу байна. Шалгаад дахин бичнэ үү.
	account_errorLimited: 'kete olan udaγ-a qolbuγasu küsel-e. tür küliyeged daqin oruldun-a uu.', // Хэт олон удаа холбоос хүслээ. Түр хүлээгээд дахин оролдоно уу.
	account_errorTurnstile: 'kümün esekü-yi silγaǰu čidaγsan ügei. daqin oruldun-a uu.', // Хүн эсэхийг шалгаж чадсангүй. Дахин оролдоно уу.
	account_errorUnavailable:
		'imeil ilegeǰü čidaγsan ügei. kedün minut-un daraγ-a daqin oruldun-a uu.', // И-мэйл илгээж чадсангүй. Хэдэн минутын дараа дахин оролдоно уу.
	account_check: 'kümün esekü-yi silγaqu', // Хүн эсэхийг шалгах
	turnstile_failed:
		'silγalta ačiyalaγdaγsan ügei. qaγudasu-ban daqin ačiyalan-a uu, esebel utasun-u-ban kötüči-ber neγeγen-e üü.', // Шалгалт ачаалагдсангүй. Хуудсаа дахин ачаална уу, эсвэл утасныхаа хөтчөөр нээнэ үү.
	turnstile_retry: 'daqin orulduqu', // Дахин оролдох
	account_needsScript:
		'egün-dü JavaScript keregtei. kötüči-eče-ben asaγaγad qaγudasu-ban daqin ačiyalan-a uu.', // Үүнд JavaScript хэрэгтэй. Хөтчөөсөө асаагаад хуудсаа дахин ачаална уу.
	account_signedIn:
		'ta nebteregsen bain-a. öger-e qayaγ-iyar nebterebel ene büridkel-eče-ben γarun-a.', // Та нэвтэрсэн байна. Өөр хаягаар нэвтэрвэл энэ бүртгэлээсээ гарна.
	account_deleted: 'büridkel-i tani usadqal-a. oruγuluγsan ǰüil qeb-iyer, d1uγar-iyar qaraγdan-a.', // Бүртгэлийг тань устгалаа. Оруулсан зүйл хэвээр, дугаараар харагдана.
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
	account_errorAlsoHere: 'busud kesig-i ene üsüg-iyer bičigsen tula egün-i bas bičin-e üü.', // Бусад хэсгийг энэ үсгээр бичсэн тул үүнийг бас бичнэ үү.
	account_errorPartsDiffer:
		'khirill, latin ner-e mongγul bičig-ün ner-e-tei adali kesüg-tei bain-a. ǰisiy-e ni, mongγul bičig-iyer ečige-yin ner-e-ben bičigsen bol khirill-iyer-čü bičin-e.', // Кирилл, латин нэр монгол бичгийн нэртэй ижил хэсэгтэй байна. Жишээ нь, монгол бичгээр эцгийн нэрээ бичсэн бол кириллээр ч бичнэ.
	account_errorInvalid: 'ner-e-yi ingǰü qadaγalaǰu čidaγsan ügei. kesüg büri-yi silγan-a uu.', // Нэрийг ингэж хадгалж чадсангүй. Хэсэг бүрийг шалгана уу.
	account_errorForm: 'temdeglegsen talbur-i ǰasan-a uu.', // Тэмдэглэсэн талбарыг засна уу.
	account_preview: 'ner-e tan-u ingǰü qaraγdan-a', // Нэр тань ингэж харагдана
	account_previewEmpty: 'ner-e-ben bičibel ende qaraγdan-a.', // Нэрээ бичвэл энд харагдана.
	account_termsShort: 'nöküčel-ün tobči', // Нөхцөлийн товч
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
	account_setupDecline: 'nöküčel-i ǰöbsiyerekü ügei bol büridkel-iyen usadqaǰu bolun-a', // Нөхцөлийг зөвшөөрөхгүй бол бүртгэлээ устгаж болно
	account_setupSave: 'qadaγalaγad ürgülǰilegülkü', // Хадгалаад үргэлжлүүлэх
	account_nameTitle: 'ner-e', // Нэр
	account_nameEdit: 'ner-e ǰasaqu', // Нэр засах
	account_number: 'orulčaγči-yin toγ-a', // Оролцогчийн дугаар
	account_role: 'erke', // Эрх
	account_save: 'qadaγalaqu', // Хадгалах
	account_saved: 'qadaγalal-a.', // Хадгаллаа.
	account_passkeys: 'nebterekü tülkigür', // Нэвтрэх түлхүүр
	account_passkeysLead:
		'nebterekü tülkigür-i utasu, khompyü1t1ēr esebel niγuča üge-yin meneǰer tan-u qadaγalan-a. rēdakht1ur erke-yin üiledel kikü-yin emün-e tegüber batulaγaǰiγulun-a.', // Нэвтрэх түлхүүрийг утас, компьютер эсвэл нууц үгийн менежер тань хадгална. Редактор эрхийн үйлдэл хийхийн өмнө түүгээр баталгаажуулна.
	account_passkeysNone: 'nebterekü tülkigür qaraqan alaγ-a.', // Нэвтрэх түлхүүр хараахан алга.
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
	account_deleteOwner: 'erqileγči-yin büridkel-i usadqaǰu bolqu ügei.', // Эрхлэгчийн бүртгэлийг устгаж болохгүй.
	account_deletePasskeyFirst: 'ekileged tülkigür-iyer batulaγaǰiγulun-a uu.', // Эхлээд түлхүүрээр баталгаажуулна уу.

	// The editorial pages (ed_…)
	ed_fieldBichig: 'mongγul bičiγ', // Монгол бичиг
	ed_fieldRoman: 'γaliγ', // Галиг
	ed_romanHint: 'üγe-ben songγudaγ γaliγ-iyar bičin-e üü. daγaburi-yi ǰiruγasu-bar ǰalγan-a.', // Үгээ сонгодог галигаар бичнэ үү. Дагаврыг зураасаар залгана.
	ed_fieldCyrillic: 'khirill bičilγe', // Кирилл бичлэг
	ed_cyrillicHint: 'eqniiqü ni toluγai üγe. talabur büri-tü niγen üγe.', // Эхнийх нь толгой үг. Талбар бүрт нэг үг.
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
	ed_unstableNHint: 'ečüs-ün n ni γarču, gegdeǰü baidaγ, ǰisiy-e ni usu, usun.', // Эцсийн н нь гарч, гээгдэж байдаг, жишээ нь ус, усан.
	ed_fieldEvidence: 'qamiγ-a bičigsen-i qaraγsan bui?', // Хаана бичсэнийг харсан бэ?
	ed_evidenceHint:
		'nom, sonin, sambar-a, wēb qaγudasu geged ner-e-yi ni bičigerei. on, qayaγ ni baibal bür sain. rēdakht1ur silγan-a. notalaγ-a ügei bičilge-yi abqu ügei.', // Ном, сонин, самбар, вэб хуудас гээд нэрийг нь бичээрэй. Он, хаяг нь байвал бүр сайн. Редактор шалгана. Нотолгоогүй бичлэгийг авахгүй.
	ed_fieldComment: 'tailburi', // Тайлбар
	ed_commentHint: 'qinaγči-du medeqü qereγtei öγer-e ǰüil.', // Хянагчид мэдэх хэрэгтэй өөр зүйл.
	ed_preview: 'tan-u öγerečilelte', // Таны өөрчлөлт
	ed_previewEmpty: 'qaraqan yaγu-ču öγerečilegsen ügei.', // Хараахан юу ч өөрчлөөгүй.
	ed_send: 'sanal ileγeqü', // Санал илгээх
	ed_backToEntry: 'üγe uruγu bučaqu', // Үг рүү буцах
	ed_before: 'emün-e', // Өмнө
	ed_after: 'daraγ-a', // Дараа
	ed_yes: 'teimü', // Тийм
	ed_no: 'üγei', // Үгүй
	ed_fieldReplacedBy: 'orun-du ni', // Оронд нь
	ed_langMn: 'mongγul', // Монгол
	ed_fieldStatus: 'tölüb', // Төлөв
	ed_suggestTitle: 'ǰasaburi sanal bolγaqu', // Засвар санал болгох
	ed_suggestLead:
		'buruγu ǰüil-i ǰasaγad qamiγ-a bičigsen-i qaraγsan-iyan kelegerei. sanal büri-yi qinaγči, rēdakht1ur ungsin-a.', // Буруу зүйлийг засаад хаана бичсэнийг харснаа хэлээрэй. Санал бүрийг хянагч, редактор уншина.
	ed_suggestDescription:
		'mongγul bičig-ün neγeγelte-tei toli gege toli-yin üγen-dü ǰasaburi sanal bolγaqu.', // Монгол бичгийн нээлттэй толь Гэгэ толийн үгэнд засвар санал болгох.
	ed_entryNow: 'odu-yin baidal', // Одоогийн байдал
	ed_yourOpen: 'ene üγen-dü tan-u siidügdegsen ügei sanal bain-a.', // Энэ үгэнд таны шийдэгдээгүй санал байна.
	ed_openIt: 'negegekü', // Нээх
	ed_ruledNote: 'ene üγe-yi siidügsen. qoyar rēdakht1ur ǰöbsiyerebel l öγerečilegden-e.', // Энэ үгийг шийдсэн. Хоёр редактор зөвшөөрвөл л өөрчлөгдөнө.
	ed_rejectedNote:
		'ene üγe küčün ügei boluγsan. öγerečilekü ügei ilegebel sergügekü-yi küsegsen gesen üγe.', // Энэ үг хүчингүй болсон. Өөрчлөхгүй илгээвэл сэргээхийг хүссэн гэсэн үг.
	ed_newTitle: 'sin-e üγe sanal bolγaqu', // Шинэ үг санал болгох
	ed_newLead:
		'tolin-du qaraqan baiqu ügei üγe-yi nemen-e. eqileged qaiǰu üǰegerei, öger-e bičilge-ber baiǰu maγad ügei.', // Толинд хараахан байхгүй үгийг нэмнэ. Эхлээд хайж үзээрэй, өөр бичлэгээр байж магадгүй.
	ed_newDescription: 'mongγul bičig-ün neγeγelte-tei toli gege tolin-du sin-e üγe sanal bolγaqu.', // Монгол бичгийн нээлттэй толь Гэгэ толинд шинэ үг санал болгох.
	ed_draftNotice:
		'khirill-eče γarγaγsan noγuraγ bol qörbüleγči-yin taγamaγ, olanki ni aldaγ-a-tai. üsüg büri-yi silγaǰu ǰasaγarai.', // Кириллээс гаргасан ноорог бол хөрвүүлэгчийн таамаг, ихэнхдээ алдаатай. Үсэг бүрийг шалгаж засаарай.
	ed_dupTitle: 'tolin-du ali qedü-yin bain-a', // Толинд аль хэдийн байна
	ed_dupText:
		'edeger üγe iǰil bičig esebel khirill-tei. tan-u üγe teden-ü niγen bol tegün-dü ǰasaburi sanal bolγaγarai.', // Эдгээр үг ижил бичиг эсвэл кириллтэй. Таны үг тэдний нэг бол түүнд засвар санал болгоорой.
	ed_dupBichig: 'iǰil bičiγ', // Ижил бичиг
	ed_dupCyrillic: 'iǰil khirill', // Ижил кирилл
	ed_dupNone: 'eimü bičiγ, khirill-tei üγe tolin-du alaγ-a.', // Ийм бичиг, кириллтэй үг толинд алга.
	ed_check: 'toli-ača silγaqu', // Толиос шалгах
	ed_listDescription:
		'gege tolin-du sanal bolγaγsan sin-e üγe, ǰasaburi, demǰilγe, sedqiγdel, siidbüri-yin qamtu.', // Гэгэ толинд санал болгосон шинэ үг, засвар: дэмжлэг, сэтгэгдэл, шийдвэрийн хамт.
	ed_listLead:
		'nebtersen qümün büri üγe, ǰasaburi sanal bolγaǰu bolun-a. qinaγči notalaγ-a-yi silγaǰu, rēdakht1ur siidün-e.', // Нэвтэрсэн хүн бүр үг, засвар санал болгож болно. Хянагч нотолгоог шалгаж, редактор шийднэ.
	ed_tabs: 'yamar sanal', // Ямар санал
	ed_stateOpen: 'neγeγelte-tei', // Нээлттэй
	ed_stateProposed: 'debsiγülüγsen', // Дэвшүүлсэн
	ed_statePending: 'qoyar-daqi rēdakht1ur-i qüliyeǰü bui', // Хоёр дахь редакторыг хүлээж буй
	ed_stateAccepted: 'küliyen abuγsan', // Хүлээн авсан
	ed_stateRejected: 'tataγalǰaγsan', // Татгалзсан
	ed_stateWithdrawn: 'bučaγaǰu abuγsan', // Буцааж авсан
	ed_tabDecided: 'siidüγsen', // Шийдсэн
	ed_kindNew: 'sin-e üγe', // Шинэ үг
	ed_kindEdit: 'ǰasaburi', // Засвар
	ed_kindSplit: 'salγalta', // Салгалт
	ed_filterEntry: 'üγe-yin toγ-a', // Үгийн дугаар
	ed_filterPerson: 'orulčaγči-yin toγ-a', // Оролцогчийн дугаар
	ed_filter: 'siγüqü', // Шүүх
	ed_filterClear: 'bügüde-yi qaraγulqu', // Бүгдийг харуулах
	ed_listEmpty: 'ende sanal alaγ-a', // Энд санал алга
	ed_listEmptyHint: 'sin-e üγe, esebel mededeg üγen-dü-ben ǰasaburi sanal bolγaγarai.', // Шинэ үг, эсвэл мэддэг үгэндээ засвар санал болгоорой.
	ed_votesFor: 'demǰiγsen', // Дэмжсэн
	ed_votesAgainst: 'eserγüčeγsen', // Эсэргүүцсэн
	ed_older: 'qaγučin', // Хуучин
	ed_newest: 'qamuγ-un sin-e', // Хамгийн шинэ
	ed_oneDescription:
		'gege tolin-du ireγsen sanal, öγerečilelte, notalaγ-a, demǰilγe, sedqiγdel, siidbüri.', // Гэгэ толинд ирсэн санал: өөрчлөлт, нотолгоо, дэмжлэг, сэтгэгдэл, шийдвэр.
	ed_change: 'öγerečilelte', // Өөрчлөлт
	ed_staleTitle: 'sanal bičigsen-eče qoisi üγe öγerečilegdegsen', // Санал бичснээс хойш үг өөрчлөгдсөн
	ed_staleText: 'siidekü-eče-ben emün-e odu-yin üγe-tei daqin qaričaγuluγarai.', // Шийдэхээсээ өмнө одоогийн үгтэй дахин харьцуулаарай.
	ed_againstThen: 'tuqai-yin üy-e-yin üγe-tei', // Тухайн үеийн үгтэй
	ed_againstNow: 'odu-yin üγe-tei', // Одоогийн үгтэй
	ed_splitKeep: 'ene üγen-dü üleden-e', // Энэ үгэнд үлдэнэ
	ed_splitInto: 'sin-e üγe bolun-a', // Шинэ үг болно
	ed_evidence: 'notalaγ-a', // Нотолгоо
	ed_noEvidence: 'durdaγ-a ügei', // Дурдаагүй
	ed_author: 'sanal bolγaγsan', // Санал болгосон
	ed_votes: 'demǰilγe', // Дэмжлэг
	ed_voteFor: 'demǰiqü', // Дэмжих
	ed_voteAgainst: 'eserγüčeqü', // Эсэргүүцэх
	ed_voteTakeBack: 'songγulta-ban boliqu', // Сонголтоо болих
	ed_ownNoVote: 'öber-ün sanal-iyan demǰiqü üγei.', // Өөрийн саналаа дэмжихгүй.
	ed_signInToJoin: 'nebterbel demǰiǰü, sedqiγdel bičiǰü bolun-a.', // Нэвтэрвэл дэмжиж, сэтгэгдэл бичиж болно.
	ed_comments: 'sedqiγdel', // Сэтгэгдэл
	ed_commentsEmpty: 'sedqiγdel alaγ-a.', // Сэтгэгдэл алга.
	ed_commentAdd: 'sedqiγdel bičiqü', // Сэтгэгдэл бичих
	ed_commentSend: 'ileγeqü', // Илгээх
	ed_hide: 'niγuqu', // Нуух
	ed_show: 'daqin qaraγulqu', // Дахин харуулах
	ed_hidden: 'qinaγči niγuγsan.', // Хянагч нуусан.
	ed_decision: 'siidbüri', // Шийдвэр
	ed_decidedBy: 'siidüγsen', // Шийдсэн
	ed_secondBy: 'ǰöbsiyereγsen', // Зөвшөөрсөн
	ed_acceptedAs: 'üγe-yin tölüb', // Үгийн төлөв
	ed_reason: 'siltaγan', // Шалтгаан
	ed_pendingNote:
		'rēdakht1ur küliyen abuγsan. qoyar-daqi rēdakht1ur ǰöbsiyerebel üγe öγerečilegden-e.', // Редактор хүлээн авсан. Хоёр дахь редактор зөвшөөрвөл үг өөрчлөгдөнө.
	ed_events: 'büridkel-dü', // Бүртгэлд
	ed_evOpen: 'negegegsen', // Нээсэн
	ed_evWord: 'üγe öγerečileγdeγsen', // Үг өөрчлөгдсөн
	ed_actions: 'qiǰü bolqu ǰüil', // Хийж болох зүйл
	ed_withdraw: 'bučaγaǰu abqu', // Буцааж авах
	ed_withdrawHint: 'bučaγaǰu abuγsan sanal-i daqin negegekü ügei.', // Буцааж авсан саналыг дахин нээхгүй.
	ed_markProposed: 'rēdakht1ur-tü debsiγülqü', // Редакторт дэвшүүлэх
	ed_markProposedHint: 'notalaγ-a-yi silγaγsan-u daraγ-a debsigülün-e.', // Нотолгоог шалгасны дараа дэвшүүлнэ.
	ed_reject: 'tataγalǰaqu', // Татгалзах
	ed_accept: 'küliyen abqu', // Хүлээн авах
	ed_agree: 'qoyar-daqi rēdakht1ur-iyar ǰöbsiyerekü', // Хоёр дахь редактороор зөвшөөрөх
	ed_words: 'tailburi', // Тайлбар
	ed_wordsHint: 'sanal bolγaγsan kümün qaran-a. 《busud》 siltaγan-du ǰabal bičin-e.', // Санал болгосон хүн харна. «Бусад» шалтгаанд заавал бичнэ.
	ed_confirm: 'öγerečilelte, notalaγ-a-yi ungsiγsan', // Өөрчлөлт, нотолгоог уншсан
	ed_confirmStale: 'odu-yin üγe-tei qaričaγuluγsan', // Одоогийн үгтэй харьцуулсан
	ed_passkeyNeeded:
		'rēdakht1ur-un siidbüri-dü segül-ün 12 čaγ-tu batulaγaǰiγuluγsan nebterekü tülkigür kereγtei.', // Редакторын шийдвэрт сүүлийн 12 цагт баталгаажуулсан нэвтрэх түлхүүр хэрэгтэй.
	ed_passkeyCheck: 'tülkigür-iyer batulaγaǰiγulqu', // Түлхүүрээр баталгаажуулах
	ed_firstEditorNote: 'ta küliyen abuγsan tula qoyar-daqi rēdakht1ur öγer-e qümün bain-a.', // Та хүлээн авсан тул хоёр дахь редактор өөр хүн байна.
	ed_doneSent: 'sanal ileγel-e. qinaγči üǰen-e.', // Санал илгээлээ. Хянагч үзнэ.
	ed_doneWithdrawn: 'bučaγaǰu abul-a.', // Буцааж авлаа.
	ed_doneProposed: 'rēdakht1ur-tü debsiγülül-e.', // Редакторт дэвшүүллээ.
	ed_doneAccepted: 'küliyen abul-a. üγe öγerečileγdel-e.', // Хүлээн авлаа. Үг өөрчлөгдлөө.
	ed_donePending: 'küliyen abul-a. qoyar-daqi rēdakht1ur ǰöbsiyerekü-ber üγe öγerečilegden-e.', // Хүлээн авлаа. Хоёр дахь редактор зөвшөөрөхөөр үг өөрчлөгдөнө.
	ed_doneRejected: 'tataγalǰal-a.', // Татгалзлаа.
	ed_doneSplit: 'salγal-a. sin-e üγe belen.', // Салгалаа. Шинэ үг бэлэн.
	ed_reviewDescription:
		'gege toli-yin qinaqu daraγalal, qinaγči, rēdakht1ur-i qüliyeǰü bui sanal, üγe.', // Гэгэ толийн хянах дараалал: хянагч, редакторыг хүлээж буй санал, үг.
	ed_reviewLead:
		'qinaγči, rēdakht1ur-i küliyeǰü bui ǰüil. neγeγelte-tei sanal-i eqileged qinaǰu, debsigülügsen-i rēdakht1ur siidün-e.', // Хянагч, редакторыг хүлээж буй зүйл. Нээлттэй саналыг эхлээд хянаж, дэвшүүлснийг редактор шийднэ.
	ed_tabSplit: 'qedüi qedün üγe baiǰu maγad ügei', // Хэд хэдэн үг байж магадгүй
	ed_splitHint:
		'edeger üγe qedüi qedün khirill toluγai üγe-tei. öger-e öger-e üγe bol salγaǰu, niγen üγe bol siidügerei.', // Эдгээр үг хэд хэдэн кирилл толгой үгтэй. Өөр өөр үг бол салгаж, нэг үг бол шийдээрэй.
	ed_actCheck: 'silγaqu', // Шалгах
	ed_actDecide: 'siidqü', // Шийдэх
	ed_queueEmpty: 'qüliyeǰü bui ǰüil alaγ-a', // Хүлээж буй зүйл алга
	ed_queueEmptyHint: 'ende baiγsan bükün-i üǰegsen.', // Энд байсан бүхнийг үзсэн.
	ed_splitTitle: 'üγe-yi salγaqu', // Үгийг салгах
	ed_splitDescription: 'gege toli-yin qedüi qedün üγe-tei bičilge-yi salγaqu.', // Гэгэ толийн хэд хэдэн үгтэй бичлэгийг салгах.
	ed_splitLead:
		'sin-e üγen-dü silǰiqü bičilγe-yi songγun-a. üγe büri-tü yadaǰi niγen khirill toluγai üγe üledeǰü, niγen bičilγe qoyaγula-du ni oruqu üγei.', // Шинэ үгэнд шилжих бичлэгийг сонгоно. Үг бүрт ядаж нэг кирилл толгой үг үлдэж, нэг бичлэг хоёуланд нь орохгүй.
	ed_moveCyrillic: 'sin-e üγen-dü silǰiqü khirill bičilγe', // Шинэ үгэнд шилжих кирилл бичлэг
	ed_moveMisspellings: 'sin-e üγen-dü silǰiqü buruγu bičilγe', // Шинэ үгэнд шилжих буруу бичлэг
	ed_newEntry: 'sin-e üγe', // Шинэ үг
	ed_thisEntry: 'ene üγe', // Энэ үг
	ed_splitStatus: 'qoyar üγe-yin tölüb', // Хоёр үгийн төлөв
	ed_whyHint: 'öγerečilelte-yin qamtu büridqel-dü üleden-e.', // Өөрчлөлтийн хамт бүртгэлд үлдэнэ.
	ed_splitPreview: 'qoyar üγe-yi qaraqu', // Хоёр үгийг харах
	ed_splitSubmit: 'salγaqu', // Салгах
	ed_splitRuledNote: 'ene üγe-yi siidüγsen tula salγalta qoyar-daqi rēdakht1ur-i qüliyen-e.', // Энэ үгийг шийдсэн тул салгалт хоёр дахь редакторыг хүлээнэ.
	ed_splitOne: 'ene üγe γaγča khirill toluγai üγe-tei tula salγaqu ǰüil alaγ-a.', // Энэ үг ганц кирилл толгой үгтэй тул салгах зүйл алга.
	ed_splitNotLive: 'qüčü üγei üγe-yi salγaqu üγei.', // Хүчингүй үгийг салгахгүй.
	ed_errRequired: 'eγün-i böγlen-e üü.', // Үүнийг бөглөнө үү.
	ed_errScript: 'üγe-yi mongγul bičiγ-iyer bičin-e üü.', // Үгийг монгол бичгээр бичнэ үү.
	ed_errRoman: 'γaliγ ni ene bičiγ-tei taγaraqu üγei bain-a.', // Галиг нь энэ бичигтэй таарахгүй байна.
	ed_errUnreadable: 'ene songγudaγ γaliγ bisi bain-a. üsüγ-iyen silγan-a uu.', // Энэ сонгодог галиг биш байна. Үсгээ шалгана уу.
	ed_errCyrillic:
		'bičilγe büri-yi niγen udaγ-a, khirill ǰiǰiγ üsüγ-iyer, talabur-tu niγen üγe bičin-e üü.', // Бичлэг бүрийг нэг удаа, кирилл жижиг үсгээр, талбарт нэг үг бичнэ үү.
	ed_errChoose: 'ǰiγsaγalta-ača niγen-i songγun-a uu.', // Жагсаалтаас нэгийг сонгоно уу.
	ed_errSame: 'buruγu bičilge ni üγe öber-iyen baiǰu bolqu ügei.', // Буруу бичлэг нь үг өөрөө байж болохгүй.
	ed_errTwice: 'buruγu bičilγe büri-yi niγen l udaγ-a bičin-e.', // Буруу бичлэг бүрийг нэг л удаа бичнэ.
	ed_errIsWord: 'ene buruγu bičilγe tolin-du tus-tu-ban üγe bolǰu oruγsan bain-a.', // Энэ буруу бичлэг толинд тусдаа үг болж орсон байна.
	ed_errIsMisspelling: 'öγer-e üγe ene bičilγe-yi buruγu γeǰü temdeγleγsen.', // Өөр үг энэ бичлэгийг буруу гэж тэмдэглэсэн.
	ed_errLong: 'qetü urtu bain-a. tobčilan-a uu.', // Хэт урт байна. Товчилно уу.
	ed_errBoth: 'niγen bičilγe qoyar üγen-dü ǰerγe oruqu üγei.', // Нэг бичлэг хоёр үгэнд зэрэг орохгүй.
	ed_errEmptyPart: 'üγe büri-tü yadaǰi niγen khirill toluγai üγe bain-a.', // Үг бүрт ядаж нэг кирилл толгой үг байна.
	ed_errUnchanged: 'odu-yin üγe-tei iǰil bain-a. eqileged niγen ǰüil öγerečilen-e üü.', // Одоогийн үгтэй ижил байна. Эхлээд нэг зүйл өөрчилнө үү.
	ed_errDuplicate: 'egün-dü tan-u siidügdegsen ügei sanal bain-a.', // Үүнд таны шийдэгдээгүй санал байна.
	ed_errStale: 'tan-i qaraǰu baiqu-du üγe öγerečileγdeγsen. daqin qaran-a uu.', // Таныг харж байхад үг өөрчлөгдсөн. Дахин харна уу.
	ed_errForbidden: 'ta eγün-i qiqü erqe üγei.', // Та үүнийг хийх эрхгүй.
	ed_errState: 'sanal-un tölüb öγerečilegdegsen. qaγudasu-ban sinečilen-e üü.', // Саналын төлөв өөрчлөгдсөн. Хуудсаа шинэчилнэ үү.
	ed_errSameEditor: 'qoyar-daqi rēdakht1ur öγer-e qümün bain-a.', // Хоёр дахь редактор өөр хүн байна.
	ed_errNotFound: 'oldaγsan ügei.', // Олдсонгүй.
	ed_errRate: 'qetü olan udaγ-a ilegel-e. tür küliyeged daqin orulduγarai.', // Хэт олон удаа илгээлээ. Түр хүлээгээд дахин оролдоно уу.
	ed_errInvalid: 'qadaγalaǰu čidaγsan ügei. talabur-ud-iyan silγan-a uu.', // Хадгалж чадсангүй. Талбаруудаа шалгана уу.
	ed_errConfirm: 'čaγtalaǰu batulaγaǰiγulun-a uu.', // Чагталж баталгаажуулна уу.
	ed_errOther: 'siltaγan-iyan öber-ün üγe-ber bičin-e üü.', // Шалтгаанаа өөрийн үгээр бичнэ үү.
	ed_nextOpen: 'qinaγči notalaγ-a-yi ni silγaγad rēdakht1ur-tu debsiγülün-e.', // Хянагч нотолгоог нь шалгаад редакторт дэвшүүлнэ.
	ed_nextProposed: 'qinaγči silγaγsan. odu rēdakht1ur siidün-e.', // Хянагч шалгасан. Одоо редактор шийднэ.
	ed_nextPending:
		'rēdakht1ur küliyen abuγsan. öγer-e niγen rēdakht1ur ǰöbsiyerebel üγe öγerečileγden-e.', // Редактор хүлээн авсан. Өөр нэг редактор зөвшөөрвөл үг өөрчлөгдөнө.
	ed_nextAccepted: 'küliyen abču, tolin-du oruγsan.', // Хүлээн авч, толинд орсон.
	ed_nextRejected: 'tataγalǰaγsan. siltaγan-i ni doγur-a bičiγsen.', // Татгалзсан. Шалтгааныг доор бичсэн.
	ed_nextWithdrawn: 'sanal bolγaγsan kümün bučaγaǰu abuγsan.', // Санал болгосон хүн буцааж авсан.
	ed_seeWord: 'üγe-yi üǰeqü', // Үгийг үзэх
	ed_tabPending: 'ǰöbsiyerel qüliyeǰü bui', // Зөвшөөрөл хүлээж буй
	ed_forWord: 'ene üγe-yin sanal', // Энэ үгийн санал
	ed_byPerson: 'ene kümün-ü sanal', // Энэ хүний санал
	ed_decideTitle: 'tan-u siidbüri', // Таны шийдвэр
	ed_rejectReason: 'tataγalǰaqu bol siltaγan', // Татгалзах бол шалтгаан
	ed_acceptAs: 'küliyen abubal üγe-yin tölüb', // Хүлээн авбал үгийн төлөв
	ed_willAdd: 'nemeγdeqü üγe', // Нэмэгдэх үг
	ed_kindStemHint: 'nöküčel, daγaburi ǰalγaγ-a ügei üγe, ǰišiy-e ni usu', // Нөхцөл, дагавар залгаагүй үг, жишээ нь ус
	ed_kindFormHint: 'nöküčel, daγaburi-tai qelberi, ǰišiy-e ni usun-du', // Нөхцөл, дагавартай хэлбэр, жишээ нь усанд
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
