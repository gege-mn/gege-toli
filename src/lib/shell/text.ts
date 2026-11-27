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

	// The admin pages
	admin_navLabel: 'uduridulγ-a-yin cēsē', // Удирдлагын цэс
	admin_navOverview: 'toimu', // Тойм
	admin_navPeople: 'qümüs', // Хүмүүс
	admin_navRollback: 'bučaγaqu', // Буцаах
	admin_setupTitle: 'eqileγed büridqel-iyen γüičeγen-e üü', // Эхлээд бүртгэлээ гүйцээнэ үү
	admin_setupText: 'ende yum öγerečileqü-eče emün-e ner-e-ben oruγulǰu, nöqüčel-i ǰöbsiyeren-e üü.', // Энд юм өөрчлөхөөс өмнө нэрээ оруулж, нөхцөлийг зөвшөөрнө үү.
	admin_setupAction: 'büridqel γüičeγeqü', // Бүртгэл гүйцээх
	admin_passkeyTitle: 'tülqiγür-iyer batulaγaǰiγulun-a uu', // Түлхүүрээр баталгаажуулна уу
	admin_passkeyText:
		'ende öγerečilelte büri-tü seγül-ün 12 čaγ-tu batulaγaǰiγuluγsan tülqiγür qereγtei. tüngγüiγ-iyer ǰöbqen qaraǰu bolun-a.', // Энд өөрчлөлт бүрт сүүлийн 12 цагт баталгаажуулсан түлхүүр хэрэгтэй. Түүнгүйгээр зөвхөн харж болно.
	admin_passkeyAction: 'tülqiγür-iyer batulaγaǰiγulqu', // Түлхүүрээр баталгаажуулах
	admin_overviewLead: 'qümüs, teden-ü erqe, tan-i qüliyeǰü bui aǰil.', // Хүмүүс, тэдний эрх, таныг хүлээж буй ажил.
	admin_peopleTitle: 'qümüs', // Хүмүүс
	admin_statPeople: 'qümün', // Хүн
	admin_statBlocked: 'qaγaγdaγsan', // Хаагдсан
	admin_statRequests: 'neγeγeltetei qüselte', // Нээлттэй хүсэлт
	admin_roleContributor: 'orulčaγči', // Оролцогч
	admin_roleReviewer: 'qinaγči', // Хянагч
	admin_roleEditor: 'rēdakht1ur', // Редактор
	admin_roleOwner: 'erqileγči', // Эрхлэгч
	admin_awaitingTitle: 'tan-i qüliyeǰü bain-a', // Таныг хүлээж байна
	admin_awaitingHint:
		'öγer-e rēdakht1ur qüseγsen. qoyar-daqi rēdakht1ur ǰöbsiyereqü qürtel-e yaγu-ču öγerečileγdeqü üγei.', // Өөр редактор хүссэн. Хоёр дахь редактор зөвшөөрөх хүртэл юу ч өөрчлөгдөхгүй.
	admin_awaitingEmpty: 'tan-i qüliyeǰü bui ǰüil alaγ-a', // Таныг хүлээж буй зүйл алга
	admin_mineTitle: 'tan-u qüselte', // Таны хүсэлт
	admin_mineHint: 'öγer-e rēdakht1ur ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Өөр редактор зөвшөөрөхийг хүлээж байна.
	admin_open: 'neγeγeqü', // Нээх
	admin_candidatesTitle: 'erqe aqiγulǰu bolqu qümüs', // Эрх ахиулж болох хүмүүс
	admin_candidatesHint:
		'olan sanal ni batulaγdaγsan orulčaγči, büqü qinaγči. yaγu dutaγu-yi ni qaǰaγuda bičibe.', // Олон санал нь батлагдсан оролцогч, бүх хянагч. Юу дутууг нь хажууд бичив.
	admin_candidatesEmpty: 'daraγ-a-yin erqe-dü oiraduγsan qümün alaγ-a', // Дараагийн эрхэд ойртсон хүн алга
	admin_eligible: 'erqe aqiγulǰu bolun-a', // Эрх ахиулж болно
	admin_notYet: 'dutaγu', // Дутуу:
	admin_recentTitle: 'seγül-ün erqe-yin öγerečilelte', // Сүүлийн эрхийн өөрчлөлт
	admin_recentEmpty: 'erqe öγerečilegdegsen üγei bain-a', // Эрх өөрчлөгдөөгүй байна
	admin_askedBy: 'qüseγsen', // хүссэн:
	admin_by: 'qiγsen', // хийсэн:
	admin_requestMakeEditor: 'rēdakht1ur bolγaqu', // Редактор болгох
	admin_requestDemote: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_requestBlock: 'qaγaqu', // Хаах
	admin_requestUnblock: 'qaγalta neγeγeqü', // Хаалт нээх
	admin_thresholdAccepted: 'batulaγdaγsan sanal', // Батлагдсан санал
	admin_thresholdShare: 'batulaγdaγsan qubi', // Батлагдсан хувь
	admin_thresholdDays: 'angqan-u sanal-ača qoisi edür', // Анхны саналаас хойш өдөр
	admin_thresholdDaysAsReviewer: 'qinaγči boluγsan-ača qoisi edür', // Хянагч болсноос хойш өдөр
	admin_thresholdVerified: 'ǰingqini ner-e-yi silγaγsan', // Жинхэнэ нэрийг шалгасан
	admin_met: 'qangγaγsan', // хангасан
	admin_unmet: 'qangγaγ-a üγei', // хангаагүй
	admin_errorForbidden: 'eγün-i ta qiǰü bolqu üγei.', // Үүнийг та хийж болохгүй.
	admin_errorNotFound: 'olduγsan üγei.', // Олдсонгүй.
	admin_errorInvalid: 'may1iγtu-du aldaγ-a bain-a.', // Маягтад алдаа байна.
	admin_errorState: 'odu eγün-i qiǰü bolqu üγei.', // Одоо үүнийг хийж болохгүй.
	admin_errorStale: 'tan-i qaraǰu baiqu-du öγerečileγdeγsen. daqin qaraγad siidün-e üü.', // Таныг харж байхад өөрчлөгдсөн. Дахин хараад шийднэ үү.
	admin_errorUnchanged: 'yaγu-ču öγerečileγdeqü üγei.', // Юу ч өөрчлөгдөхгүй.
	admin_errorDuplicate: 'eimü qüselte ali qedü-yin neγeγeltetei bain-a.', // Ийм хүсэлт аль хэдийн нээлттэй байна.
	admin_errorSameEditor: 'qoyar-daqi rēdakht1ur öγer-e qümün bain-a.', // Хоёр дахь редактор өөр хүн байна.
	admin_errorTooLarge: 'qetü yeqe bain-a.', // Хэт их байна.
	admin_errorTampered:
		'ene may1iγtu ende qaraγuluγsan tölübleγe-yin bisi. yaγu bolqu-yi daqin qaran-a uu.', // Энэ маягт энд харуулсан төлөвлөгөөнийх биш. Юу болохыг дахин харна уу.
	admin_errorExpired: 'tölübleγe qaγučiraγsan. sinečilegsen-i ungsiγad aǰillaγulun-a uu.', // Төлөвлөгөө хуучирсан. Шинэчилснийг уншаад ажиллуулна уу.
	admin_errorOutdated:
		'qaraγsan-ača tan-u qoisi öγerečilelte γaruγsan. sin-e tölübleγe-yi daqin ungsin-a uu.', // Харснаас тань хойш өөрчлөлт гарсан. Шинэ төлөвлөгөөг дахин уншина уу.
	admin_reason: 'siltaγan', // Шалтгаан
	admin_reasonHint: 'öγerečileltetei qamtu qadaγalan-a. 1000 temdeγ-tü qürtel-e.', // Өөрчлөлттэй хамт хадгална. 1000 тэмдэгт хүртэл.
	admin_cancel: 'boliqu', // Болих
	admin_searchLabel: 'd1uγar esbel ner-e', // Дугаар эсвэл нэр
	admin_searchHint: 'd1uγar, esbel ner-e-yin qeseγ. ali-ču bičiγ-iyer bolun-a.', // Дугаар, эсвэл нэрийн хэсэг. Аль ч бичгээр болно.
	admin_filterRole: 'erqe', // Эрх
	admin_filterBlock: 'qaγalta', // Хаалт
	admin_filterAll: 'büγüde', // Бүгд
	admin_filterBlocked: 'qaγaγdaγsan', // Хаагдсан
	admin_filterNotBlocked: 'qaγaγdaγ-a üγei', // Хаагдаагүй
	admin_search: 'qaiqu', // Хайх
	admin_resultsTitle: 'olduγsan', // Олдсон
	admin_peopleEmpty: 'büridqeγülüγsen qümün alaγ-a', // Бүртгүүлсэн хүн алга
	admin_peopleNone: 'toqiraqu qümün alaγ-a', // Тохирох хүн алга
	admin_peopleNoneHint: 'd1uγar-iyar, esbel ner-e-yin čöγeγen üsüγ-iyer qaiγad üǰegerei.', // Дугаараар, эсвэл нэрийн цөөн үсгээр хайгаад үзээрэй.
	admin_blocked: 'qaγaγdaγsan', // Хаагдсан
	admin_unblocked: 'qaγalta neγeγeγsen', // Хаалт нээсэн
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
	admin_doneDemoted: 'erqe-yi baγuraγulba.', // Эрхийг бууруулав.
	admin_doneBlocked: 'qaγaǰu, büqü töqüγeremǰi-eče γarγal-a.', // Хааж, бүх төхөөрөмжөөс гаргалаа.
	admin_doneUnblocked: 'qaγalta-yi neγeγel-e.', // Хаалтыг нээлээ.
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
		'rēdakht1ur sanal šiideǰi, üγe ǰasaǰu, batulaǰu, tataγalǰaǰu, qümüs-ün erqe-yi uduridun-a.', // Редактор санал шийдэж, үг засаж, батлаж, татгалзаж, хүмүүсийн эрхийг удирдана.
	admin_pointRequest: 'qoyar-daqi rēdakht1ur ǰöbsiyerebel l öγerečileγden-e.', // Хоёр дахь редактор зөвшөөрвөл л өөрчлөгдөнө.
	admin_pointPublic:
		'erqe-yin öγerečilelte neite-dü qaraγdan-a. siltaγantai tani qamtu büridqel-dü orun-a.', // Эрхийн өөрчлөлт нийтэд харагдана. Шалтгаантай тань хамт бүртгэлд орно.
	admin_pointNotEligible:
		'šaγardalγ-a-yi bürin qangγaγ-a üγei tula erqe-yi ni aqiγulǰu bolqu üγei.', // Шаардлагыг бүрэн хангаагүй тул эрхийг нь ахиулж болохгүй.
	admin_promote: 'erqe aqiγulqu', // Эрх ахиулах
	admin_askSecond: 'qoyar-daqi rēdakht1ur-ača qüseqü', // Хоёр дахь редактороос хүсэх
	admin_demoteTitle: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_pointDemote: 'erqe-ber-iyen qideγ baiγsan ǰüil-iyen siγud qiǰü čadaqu üγei bolun-a.', // Эрхээрээ хийдэг байсан зүйлээ шууд хийж чадахгүй болно.
	admin_demoteTo: 'sin-e erqe', // Шинэ эрх
	admin_demote: 'erqe baγuraγulqu', // Эрх бууруулах
	admin_blockTitle: 'qaγaqu', // Хаах
	admin_pointBlock: 'saitu-du yaγu-ču qiǰü čadaqu üγei, büqü töqüγeremǰi-eče γarun-a.', // Сайтад юу ч хийж чадахгүй, бүх төхөөрөмжөөс гарна.
	admin_pointPrivate:
		'ene neite-dü qaraγdaqu üγei, büridqel-dü oruqu üγei. siltaγan-i ni ǰöbqen rēdakht1ur-nar qaran-a.', // Энэ нийтэд харагдахгүй, бүртгэлд орохгүй. Шалтгааныг нь зөвхөн редакторууд харна.
	admin_blockReasonHint: 'niγuča ǰöbqen rēdakht1ur-nar qaran-a. 1000 temdeγ-tü qürtel-e.', // Нууц: зөвхөн редакторууд харна. 1000 тэмдэгт хүртэл.
	admin_block: 'qaγaqu', // Хаах
	admin_unblockTitle: 'qaγalta neγeγeqü', // Хаалт нээх
	admin_pointUnblock: 'daqin nebterüǰü, orulčaǰu bolun-a.', // Дахин нэвтэрч, оролцож болно.
	admin_unblock: 'qaγalta neγeγeqü', // Хаалт нээх
	admin_setRoleTitle: 'erqe toγtaγaqu', // Эрх тогтоох
	admin_pointSetRole: 'ǰöbqen erqileγči-yin erqe šaγardalγ-a, qoyar-daqi rēdakht1ur qereγ üγei.', // Зөвхөн эрхлэгчийн эрх: шаардлага, хоёр дахь редактор хэрэггүй.
	admin_setRoleTo: 'erqe', // Эрх
	admin_setRole: 'erqe toγtaγaqu', // Эрх тогтоох
	admin_agreeTitle: 'qoyar-daqi rēdakht1ur-iyar ǰöbsiyereqü', // Хоёр дахь редактороор зөвшөөрөх
	admin_pointAgree: 'qüseγsen siltaγantai ni siγud beyelen-e.', // Хүссэн шалтгаантай нь шууд биелнэ.
	admin_agree: 'ǰöbsiyereqü', // Зөвшөөрөх
	admin_withdrawTitle: 'qüselte-ben bučaγaqu', // Хүсэлтээ буцаах
	admin_declineTitle: 'qüselte-eče tataγalǰaqu', // Хүсэлтээс татгалзах
	admin_pointCancel: 'teden-dü yaγu-ču öγerečileγdeqü üγei. daqin qüseǰü bolun-a.', // Тэдэнд юу ч өөрчлөгдөхгүй. Дахин хүсэж болно.
	admin_withdraw: 'bučaγaqu', // Буцаах
	admin_decline: 'tataγalǰaqu', // Татгалзах
	admin_clearTitle: 'tülqiγür-i ni usadqaqu', // Түлхүүрийг нь устгах
	admin_pointClear: 'büqü tülqiγür-i ni usadqaǰu, büqü töqüγeremǰi-eče γarγan-a.', // Бүх түлхүүрийг нь устгаж, бүх төхөөрөмжөөс гаргана.
	admin_pointClearAfter: 'imeil-iyer daqin nebterüǰü, sin-e tülqiγür nemen-e.', // Имэйлээр дахин нэвтэрч, шинэ түлхүүр нэмнэ.
	admin_pointClearWho:
		'qüselte-yi yaγ tere qümün γarγaγsan γedeγ-tü iteγeltei bol l usadqan-a uu. imeil-i ni ungsidaγ qen-čü daraγ-a ni sin-e tülqiγür nemeǰü čadna.', // Хүсэлтийг яг тэр хүн гаргасан гэдэгт итгэлтэй бол л устгана уу. Имэйлийг нь уншдаг хэн ч дараа нь шинэ түлхүүр нэмж чадна.
	admin_clearReasonHint: 'yaγaqiǰu qüseγsen, tere qümün mön γedeγ-i yaγaqiǰu medeγsen. niγuča.', // Яаж хүссэн, тэр хүн мөн гэдгийг яаж мэдсэн. Нууц.
	admin_clear: 'tülqiγür usadqaqu', // Түлхүүр устгах
	admin_verifyTitle: 'ǰingqini ner-e-yi silγaγsan γeǰü temdeγleqü', // Жинхэнэ нэрийг шалгасан гэж тэмдэглэх
	admin_pointVerify: 'ner-e-yi ni alban bičiγtei tulγaǰu silγaγsan.', // Нэрийг нь албан бичигтэй тулгаж шалгасан.
	admin_pointVerifyWhy: 'rēdakht1ur bolqu-du eγün-i šaγardadaγ.', // Редактор болоход үүнийг шаарддаг.
	admin_verify: 'ner-e silγaγsan γeǰü temdeγleqü', // Нэр шалгасан гэж тэмдэглэх
	admin_unverifyTitle: 'ner-e silγaγsan temdeγ-i čučalaqu', // Нэр шалгасан тэмдгийг цуцлах
	admin_pointUnverify: 'ner-e-yi daqin silγaǰu temdeγleqü qürtel-e rēdakht1ur bolǰu čadaqu üγei.', // Нэрийг дахин шалгаж тэмдэглэх хүртэл редактор болж чадахгүй.
	admin_unverify: 'temdeγ-i čučalaqu', // Тэмдгийг цуцлах
	admin_actionsTitle: 'qiǰü bolqu ǰüil', // Хийж болох зүйл
	admin_noActions: 'ende öγerečileqü ǰüil alaγ-a', // Энд өөрчлөх зүйл алга
	admin_noActionsSelf: 'ene bol ta. öber-ün-iyen erqe-yi öγerečilen bolqu üγei.', // Энэ бол та. Өөрийнхөө эрхийг өөрчилж болохгүй.
	admin_noActionsOwner: 'erqileγči-yin erqe-yi qen-čü öγerečilen bolqu üγei.', // Эрхлэгчийн эрхийг хэн ч өөрчилж болохгүй.
	admin_blockedTitle: 'qaγaγdaγsan', // Хаагдсан
	admin_blockedSince: 'qaγaγsan edür', // Хаасан өдөр
	admin_reasonPrivate: 'siltaγan-i ǰöbqen rēdakht1ur-nar qaran-a.', // Шалтгааныг зөвхөн редакторууд харна.
	admin_towardReviewer: 'qinaγči bolqu-du', // Хянагч болоход
	admin_towardEditor: 'rēdakht1ur bolqu-du', // Редактор болоход
	admin_statsTitle: 'qiγsen aǰil', // Хийсэн ажил
	admin_statSuggested: 'sanal', // Санал
	admin_statAccepted: 'batulaγdaγsan', // Батлагдсан
	admin_statRejected: 'tataγalǰaγsan', // Татгалзсан
	admin_statWithdrawn: 'bučaγaγsan', // Буцаасан
	admin_statOpen: 'siidegsen üγei', // Шийдээгүй
	admin_statDecisions: 'siidbüri', // Шийдвэр
	admin_statVotes: 'sanal öγüγsen', // Санал өгсөн
	admin_statComments: 'sedqiγdel', // Сэтгэгдэл
	admin_statPasskeys: 'tülqiγür', // Түлхүүр
	admin_roleHistory: 'erqe-yin teüqe', // Эрхийн түүх
	admin_roleHistoryEmpty: 'erqe ni öγerečileγdeǰü baiγ-a üγei', // Эрх нь өөрчлөгдөж байгаагүй
	admin_privateHistory: 'qaγalta, tülqiγür-ün usadqal-tu', // Хаалт, түлхүүрийн устгалт
	admin_privateHistoryHint: 'neite-dü qaraγdaqu üγei. ǰöbqen rēdakht1ur-nar qaran-a.', // Нийтэд харагдахгүй. Зөвхөн редакторууд харна.
	admin_passkeysCleared: 'tülqiγür usadqaγsan', // Түлхүүр устгасан
	admin_rollbackTitle: 'öγerečilelte bučaγaqu', // Өөрчлөлт буцаах
	admin_rollbackLead:
		'niγen qümün-ü todurqai quγučaγan-du qiγsen öγerečilelte-yi bučaγan-a. eqileγed yaγ yaγu bolqu-yi qaraγ-a-du daraγ-a ni aǰillulna.', // Нэг хүний тодорхой хугацаанд хийсэн өөрчлөлтийг буцаана. Эхлээд яг юу болохыг хараад дараа нь ажиллуулна.
	admin_rollbackWho: 'd1uγar', // Дугаар
	admin_rollbackWhoHint: 'd1uγar-iyar ni qen-ü öγerečilelte-yi bučaγaqu-yi ǰaγan-a.', // Дугаараар нь хэний өөрчлөлтийг буцаахыг заана.
	admin_rollbackWhoInvalid: 'd1uγar bičin-e üü.', // Дугаар бичнэ үү.
	admin_rollbackFrom: 'eqileqü', // Эхлэх
	admin_rollbackTo: 'daγusqu', // Дуусах
	admin_rollbackUtc: 'čaγ ni UTC. eqileqü čaγ orun-a, daγusqu čaγ oruqu üγei.', // Цаг нь UTC. Эхлэх цаг орно, дуусах цаг орохгүй.
	admin_rollbackTimeInvalid: 'ongnaγ-a, čaγ bičin-e üü.', // Огноо, цаг бичнэ үү.
	admin_rollbackDry: 'yaγu bolqu-yi qaraqu', // Юу болохыг харах
	admin_rollbackLocked:
		'yaγu bolqu-yi qaraqu-du seγül-ün 12 čaγ-tu batulaγaǰiγuluγsan tülqiγür qereγtei.', // Юу болохыг харахад сүүлийн 12 цагт баталгаажуулсан түлхүүр хэрэгтэй.
	admin_rollbackPlanTitle: 'yaγu bolqu', // Юу болох
	admin_rollbackRestore: 'serγüγeqü', // Сэргээх
	admin_rollbackRestoreHint:
		'üγe büri teden-ü angq-a öγerečileqü-eče emüneqi baidal-du-ban orun-a. öbersed-ün ni nemeγsen üγe-eče tataγalǰan-a.', // Үг бүр тэдний анх өөрчлөхөөс өмнөх байдалдаа орно. Өөрсдийн нь нэмсэн үгээс татгалзана.
	admin_rollbackNoRestore: 'öγerečileγdeqü üγe alaγ-a', // Өөрчлөгдөх үг алга
	admin_rollbackCreated: 'öber-iyen nemeγsen tula tataγalǰan-a', // Өөрөө нэмсэн тул татгалзана
	admin_rollbackUndoes: 'bučaγaqu', // Буцаах
	admin_rollbackSkipped: 'alγasaqu', // Алгасах
	admin_rollbackSkippedHint: 'qeb-iyer üleden-e. šaγardalγatai bol γar-iyar ǰasan-a uu.', // Хэвээр үлдэнэ. Шаардлагатай бол гараар засна уу.
	admin_rollbackWhyLater:
		'teden-eče qoisi öγer-e qümün öγerečilegsen, esbel quγučaγan-u daraγ-a öbersed-iyen öγerečilegsen.', // Тэднээс хойш өөр хүн өөрчилсөн, эсвэл хугацааны дараа өөрсдөө өөрчилсөн.
	admin_rollbackWhyRuled: 'batulaγdaγsan üγe tula öγerečileqü-dü qoyar-daqi rēdakht1ur qereγtei.', // Батлагдсан үг тул өөрчлөхөд хоёр дахь редактор хэрэгтэй.
	admin_rollbackLeaves: 'üledeγeqü', // Үлдээх
	admin_rollbackLater: 'daraγ-a-yin öγerečilelte', // Дараагийн өөрчлөлт
	admin_rollbackUnchanged: 'ali qedü-yin qaγučin-iyar-iyan', // Аль хэдийн хуучнаараа
	admin_rollbackUnchangedHint:
		'öγerečilelte-nüγüd ni bey-e bi-ben arilγaγsan tula bičiqü ǰüil alaγ-a.', // Өөрчлөлтүүд нь бие биенээ арилгасан тул бичих зүйл алга.
	admin_rollbackSuggestions: 'tataγalǰaqu sanal', // Татгалзах санал
	admin_rollbackSuggestionsHint: 'teden-ü ene quγučaγan-du neγeγeγsen, siidegsen üγei sanal.', // Тэдний энэ хугацаанд нээсэн, шийдээгүй санал.
	admin_rollbackNothing: 'bučaγaqu ǰüil alaγ-a', // Буцаах зүйл алга
	admin_rollbackRunTitle: 'bučaγalta-yi aǰillaγulqu', // Буцаалтыг ажиллуулах
	admin_rollbackPointExact:
		'deger-e qaraγuluγsan-i bügüdeger-i ni niγen udaγ-a kin-e. tegün-eče qoisi öγerečilelte γaruγsan bol ǰoγsuγad sin-e tölübleγe-yi qaraγulun-a.', // Дээр харуулсныг бүгдийг нь нэг удаа хийнэ. Түүнээс хойш өөрчлөлт гарсан бол зогсоод шинэ төлөвлөгөөг харуулна.
	admin_rollbackPointKept: 'yaγu-ču usadqu üγei. bučaγaγsan öγerečilelte büri teüqe-dü üleden-e.', // Юу ч устахгүй. Буцаасан өөрчлөлт бүр түүхэнд үлдэнэ.
	admin_rollbackPointReason: 'siltaγan ni bučaγalta-yin bičiγsen üiledül büri-tü qamtu orun-a.', // Шалтгаан нь буцаалтын бичсэн үйлдэл бүрт хамт орно.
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
	admin_replacedBy: 'orulaqu üγe', // Орлох үг:
	admin_entryPublic: 'üγe-yin qaγudasu', // Үгийн хуудас
	admin_entryHistory: 'teüqe', // Түүх
	admin_entryApplied: 'qadaγalal-a.', // Хадгаллаа.
	admin_entryPending: 'ileγel-e. qoyar-daqi rēdakht1ur ǰöbsiyereqü-yi qüliyeǰü bain-a.', // Илгээлээ. Хоёр дахь редактор зөвшөөрөхийг хүлээж байна.
	admin_entryOpenSuggestion: 'sanal-i neγeγeqü', // Саналыг нээх
	admin_secondTitle: 'ene üγe batulaγdaγsan', // Энэ үг батлагдсан
	admin_secondText:
		'öγerečilelte tani siγud oruqu üγei. tan-u ǰöbsiyereγsen sanal bolǰu, qoyar-daqi rēdakht1ur-i qüliyen-e.', // Өөрчлөлт тань шууд орохгүй. Таны зөвшөөрсөн санал болж, хоёр дахь редакторыг хүлээнэ.
	admin_secondOwner: 'ene üγe batulaγdaγsan. ta erqileγči tula öγerečilelte tani siγud orun-a.', // Энэ үг батлагдсан. Та эрхлэгч тул өөрчлөлт тань шууд орно.
	admin_waitingTitle: 'qoyar-daqi rēdakht1ur-i qüliyeǰü bain-a', // Хоёр дахь редакторыг хүлээж байна
	admin_waitingHint: 'öγer-e rēdakht1ur sanal-un qaγudasun-du ǰöbsiyerečü bolun-a.', // Өөр редактор саналын хуудсанд зөвшөөрч болно.
	admin_acceptedBy: 'ǰöbsiyereγsen', // Зөвшөөрсөн:
	admin_editTitle: 'ǰasaqu', // Засах
	admin_editHint: 'üγe, tölüb-i qamtu ǰasan-a.', // Үг, төлвийг хамт засна.
	admin_fieldRoman: 'γaliγ', // Галиг
	admin_fieldRomanHint:
		'γaliγ-ača mongγul bičiγ γarun-a. qubilburi songγuγči-yi cifr-iyer, MVS temdeγ-i ǰiruγasu-bar bičin-e.', // Галигаас монгол бичиг гарна. Хувилбар сонгогчийг цифрээр, MVS тэмдгийг зураасаар бичнэ.
	admin_fieldCyrillic: 'khirill', // Кирилл
	admin_fieldCyrillicHint: 'mör büri-tü niγen bičilγe. eqin-ü ni toluγai üγe.', // Мөр бүрт нэг бичлэг. Эхнийх нь толгой үг.
	admin_fieldKind: 'törül', // Төрөл
	admin_kindStem: 'ündüsü', // Үндэс
	admin_kindForm: 'qelberi', // Хэлбэр
	admin_fieldPos: 'üγe-yin aimaγ', // Үгийн аймаг
	admin_posNone: 'todurqai üγei', // Тодорхойгүй
	admin_fieldMisspellings: 'buruγu bičilγe', // Буруу бичлэг
	admin_fieldMisspellingsHint: 'γaliγ-iyar, mör büri-tü niγen.', // Галигаар, мөр бүрт нэг.
	admin_fieldUnstableN: 'toγtaburi üγei n', // Тогтворгүй н
	admin_fieldUnstableNHint: 'teγüsqel-ün n γarču, γegdedeg.', // Төгсгөлийн н гарч, гээгддэг.
	admin_fieldStatus: 'tölüb', // Төлөв
	admin_fieldReplacedBy: 'orulaqu üγe', // Орлох үг
	admin_fieldReplacedByHint: 'd1uγar-i ni bičin-e. orulaqu üge ügei bol qoγusun üldegen-e.', // Дугаарыг нь бичнэ. Орлох үг байхгүй бол хоосон үлдээнэ.
	admin_save: 'qadaγalaqu', // Хадгалах
	admin_fileForSecond: 'qoyar-daqi rēdakht1ur-tü ileγeqü', // Хоёр дахь редакторт илгээх
	admin_ruleTitle: 'baiγ-a-bar ni batulaqu', // Байгаагаар нь батлах
	admin_pointRule:
		'üγe-yi odu baiγ-a-bar ni batulan-a. čaγasida qoyar-daqi rēdakht1ur ǰöbsiyerebel l öγerečileγden-e.', // Үгийг одоо байгаагаар нь батална. Цаашид хоёр дахь редактор зөвшөөрвөл л өөрчлөгдөнө.
	admin_rule: 'batulaqu', // Батлах
	admin_rejectTitle: 'üγe-eče tataγalǰaqu', // Үгээс татгалзах
	admin_pointReject: 'tataγalǰaγsan üγe tolin-du üledeǰü, orulaqu üγe baibal teγün uruγu ǰiγan-a.', // Татгалзсан үг толинд үлдэж, орлох үг байвал түүн рүү заана.
	admin_reject: 'tataγalǰaqu', // Татгалзах
	admin_splitTitle: 'salγaqu', // Салгах
	admin_splitHint: 'qedü qedün khirill toluγai üγetei tula qedü qedün üγe baiǰu bolun-a.', // Хэд хэдэн кирилл толгой үгтэй тул хэд хэдэн үг байж болно.
	admin_split: 'üγe-yi salγaqu', // Үгийг салгах
	admin_posNoun: 'ner-e üγe', // Нэр үг
	admin_posVerb: 'üile üγe', // Үйл үг
	admin_posAdjective: 'temdeγ ner-e', // Тэмдэг нэр
	admin_posAdverb: 'daiburi üγe', // Дайвар үг
	admin_posPronoun: 'tölüγen-ü üγe', // Төлөөний үг
	admin_posNumeral: 'toγan-u ner-e', // Тооны нэр
	admin_posPostposition: 'daγaburi üγe', // Дагавар үг
	admin_posParticle: 'sula üγe', // Сул үг
	admin_posConjunction: 'qolbuγasu üγe', // Холбоос үг
	admin_posInterjection: 'ayalγ-a üγe' // Аялга үг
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
