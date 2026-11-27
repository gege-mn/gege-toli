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

	// The editorial pages (ed_…)
	ed_fieldBichig: 'mongγul bičiγ', // Монгол бичиг
	ed_fieldRoman: 'γaliγ', // Галиг
	ed_romanHint: 'üγe-ben songγudaγ γaliγ-iyar bičin-e üü.', // JavaScript унтраалттай тул үгээ сонгодог галигаар бичнэ үү, жишээ нь aγula. Зураас нөхцөл залгана, үсгийн араас бичсэн 1–4 тоо хувилбар хэлбэрийг сонгоно.
	ed_fieldCyrillic: 'khirill bičilγe', // Кирилл бичлэг
	ed_cyrillicHint: 'eqniiqü ni toluγai üγe. talabur büri-tü niγen üγe.', // Эхнийх нь толгой үг. Талбар бүрт нэг үг.
	ed_addCyrillic: 'bičilγe nemeqü', // Бичлэг нэмэх
	ed_remove: 'qasuqu', // Хасах
	ed_moveUp: 'deγeγsi ǰögegeqü', // Дээш зөөх
	ed_moveDown: 'doγuγsi ǰögegeqü', // Доош зөөх
	ed_fieldKind: 'törül', // Төрөл
	ed_fieldPos: 'üγe-yin aimaγ', // Үгийн аймаг
	ed_posNone: 'ǰiγaγ-a ügei', // Заагаагүй
	ed_fieldMisspellings: 'aldatai bičilγe', // Алдаатай бичлэг
	ed_misspellingsHint: 'andaγuraǰu bičideg qelberi. tegüber qaiqu-du ene üγe γarun-a.', // Андуурч бичдэг хэлбэр. Түүгээр хайхад энэ үг гарна.
	ed_addMisspelling: 'aldatai bičilγe nemeqü', // Алдаатай бичлэг нэмэх
	ed_fieldUnstableN: 'toγtaburi ügei n', // Тогтворгүй н
	ed_unstableNHint: 'ečüs-ün n ni γarču, gegdeǰü baidaγ, ǰisiy-e ni usu, usun.', // Эцсийн н нь гарч, гээгдэж байдаг, жишээ нь ус, усан.
	ed_fieldEvidence: 'qamiγ-a bičigsen-i qaraγsan bui?', // Хаана бичсэнийг харсан бэ?
	ed_evidenceHint: 'nom, sonin, sambar-a, wēb qaγudasu geged ner-e-yi ni bičigerei. on, qayaγ ni baibal bür sain. rēdakht1ur silγan-a. notalaγ-a ügei bičilge-yi abqu ügei.', // Ном, сонин, самбар, вэб хуудас гээд нэрийг нь бичээрэй. Он, хаяг нь байвал бүр сайн. Редактор шалгана. Нотолгоогүй бичлэгийг авахгүй.
	ed_fieldComment: 'tailburi', // Тайлбар
	ed_commentHint: 'qinaγči-du medeqü qereγtei öγer-e ǰüil.', // Хянагчид мэдэх хэрэгтэй өөр зүйл.
	ed_preview: 'tan-u öγerečilelte', // Таны өөрчлөлт
	ed_previewEmpty: 'odu-bar yaγu-ču öγerečilegsen ügei.', // Одоогоор юу ч өөрчлөөгүй.
	ed_send: 'sanal ileγeqü', // Санал илгээх
	ed_backToEntry: 'üγe uruγu bučaqu', // Үг рүү буцах
	ed_before: 'emün-e', // Өмнө
	ed_after: 'daraγ-a', // Дараа
	ed_added: 'nemeγsen', // Нэмсэн
	ed_removed: 'qasuγsan', // Хассан
	ed_same: 'öγerečilegsen ügei', // Өөрчлөөгүй
	ed_yes: 'teimü', // Тийм
	ed_no: 'üγei', // Үгүй
	ed_fieldReplacedBy: 'orun-du ni', // Оронд нь
	ed_langMn: 'mongγul', // Монгол
	ed_fieldStatus: 'tölüb', // Төлөв
	ed_suggestTitle: 'ǰasaburi sanal bolγaqu', // Засвар санал болгох
	ed_suggestLead: 'buruγu ǰüil-i ǰasaγad qamiγ-a bičigsen-i qaraγsan-iyan kelegerei. sanal büri-yi qinaγči, rēdakht1ur ungsin-a.', // Буруу зүйлийг засаад хаана бичсэнийг харснаа хэлээрэй. Санал бүрийг хянагч, редактор уншина.
	ed_suggestDescription: 'mongγul bičig-ün negegelte-tei toli gege toli-yin üγen-dü ǰasaburi sanal bolγaqu.', // Монгол бичгийн нээлттэй толь Гэгэ толийн үгэнд засвар санал болгох.
	ed_entryNow: 'odu-yin baidal', // Одоогийн байдал
	ed_yourOpen: 'ene üγen-dü tan-u siidügdegsen ügei sanal bain-a.', // Энэ үгэнд таны шийдэгдээгүй санал байна.
	ed_openIt: 'negegekü', // Нээх
	ed_ruledNote: 'ene üγe-yi siidügsen. qoyar rēdakht1ur ǰöbsiyerebel l öγerečilegden-e.', // Энэ үгийг шийдсэн. Хоёр редактор зөвшөөрвөл л өөрчлөгдөнө.
	ed_rejectedNote: 'ene üγe küčün ügei boluγsan. öγerečilekü ügei ilegebel sergügekü-yi küsegsen gesen üγe.', // Энэ үг хүчингүй болсон. Өөрчлөхгүй илгээвэл сэргээхийг хүссэн гэсэн үг.
	ed_newTitle: 'sin-e üγe sanal bolγaqu', // Шинэ үг санал болгох
	ed_newLead: 'tolin-du qaraqan baiqu ügei üγe-yi nemen-e. eqileged qaiǰu üǰegerei, öger-e bičilge-ber baiǰu maγad ügei.', // Толинд хараахан байхгүй үгийг нэмнэ. Эхлээд хайж үзээрэй, өөр бичлэгээр байж магадгүй.
	ed_newDescription: 'mongγul bičig-ün negegelte-tei toli gege tolin-du sin-e üγe sanal bolγaqu.', // Монгол бичгийн нээлттэй толь Гэгэ толинд шинэ үг санал болгох.
	ed_draftNotice: 'khirill-eče γarγaγsan noγuraγ bol qörbüleγči-yin taγamaγ, olanki ni aldatai. üsüg büri-yi silγaǰu ǰasaγad batulaγaǰiγularai. mašin1-u bičilge-yi öber-ün dügnelte metü ilegekü-yi ǰirum qoriγlan-a.', // Кириллээс гаргасан ноорог бол хөрвүүлэгчийн таамаг, ихэнхдээ алдаатай. Үсэг бүрийг шалгаж засаад баталгаажуулаарай. Машины бичлэгийг өөрийн дүгнэлт мэт илгээхийг журам хориглоно.
	ed_dupTitle: 'tolin-du ali qedü-yin bain-a', // Толинд аль хэдийн байна
	ed_dupText: 'edeger üγe iǰil bičig esebel khirilltei. tan-u üγe teden-ü niγen bol tegün-dü ǰasaburi sanal bolγaγarai.', // Эдгээр үг ижил бичиг эсвэл кириллтэй. Таны үг тэдний нэг бол түүнд засвар санал болгоорой.
	ed_dupBichig: 'iǰil bičiγ', // Ижил бичиг
	ed_dupCyrillic: 'iǰil khirill', // Ижил кирилл
	ed_dupNone: 'eimü bičiγ, khirilltei üγe tolin-du alaγ-a.', // Ийм бичиг, кириллтэй үг толинд алга.
	ed_check: 'toli-ača silγaqu', // Толиос шалгах
	ed_listDescription: 'gege tolin-du sanal bolγaγsan sin-e üγe, ǰasaburi, demǰilγe, sedqiγdel, siidbüri-yin qamtu.', // Гэгэ толинд санал болгосон шинэ үг, засвар: дэмжлэг, сэтгэгдэл, шийдвэрийн хамт.
	ed_listLead: 'nebtersen qümün büri üγe, ǰasaburi sanal bolγaǰu bolun-a. qinaγči notalaγ-a-yi silγaǰu, rēdakht1ur siidün-e.', // Нэвтэрсэн хүн бүр үг, засвар санал болгож болно. Хянагч нотолгоог шалгаж, редактор шийднэ.
	ed_tabs: 'yamar sanal', // Ямар санал
	ed_stateOpen: 'negegelte-tei', // Нээлттэй
	ed_stateProposed: 'debsiγülüγsen', // Дэвшүүлсэн
	ed_statePending: 'qoyar-daqi rēdakht1ur-i qüliyeǰü bui', // Хоёр дахь редакторыг хүлээж буй
	ed_stateAccepted: 'abuγsan', // Авсан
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
	ed_oneDescription: 'gege tolin-du ireγsen sanal, öγerečilelte, notalaγ-a, demǰilγe, sedqiγdel, siidbüri.', // Гэгэ толинд ирсэн санал: өөрчлөлт, нотолгоо, дэмжлэг, сэтгэгдэл, шийдвэр.
	ed_change: 'öγerečilelte', // Өөрчлөлт
	ed_staleTitle: 'sanal bičigsen-eče qoisi üγe öγerečilegdegsen', // Санал бичснээс хойш үг өөрчлөгдсөн
	ed_staleText: 'siidekü-eče-ben emün-e odu-yin üγetei daqin qaričaγuluγarai.', // Шийдэхээсээ өмнө одоогийн үгтэй дахин харьцуулаарай.
	ed_againstThen: 'tuqai-yin üy-e-yin üγetei', // Тухайн үеийн үгтэй
	ed_againstNow: 'odu-yin üγetei', // Одоогийн үгтэй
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
	ed_pendingNote: 'rēdakht1ur ǰöbsiyeregsen. qoyar-daqi rēdakht1ur ǰöbsiyerebel üγe öγerečilegden-e.', // Редактор зөвшөөрсөн. Хоёр дахь редактор зөвшөөрвөл үг өөрчлөгдөнө.
	ed_events: 'büridkel-dü', // Бүртгэлд
	ed_evOpen: 'negegegsen', // Нээсэн
	ed_evWord: 'üγe öγerečileγdeγsen', // Үг өөрчлөгдсөн
	ed_entry: 'üγe', // Үг
	ed_actions: 'qiǰü bolqu ǰüil', // Хийж болох зүйл
	ed_withdraw: 'bučaγaǰu abqu', // Буцааж авах
	ed_withdrawHint: 'bučaγaǰu abuγsan sanal-i daqin negegekü ügei.', // Буцааж авсан саналыг дахин нээхгүй.
	ed_markProposed: 'rēdakht1ur-tü debsiγülqü', // Редакторт дэвшүүлэх
	ed_markProposedHint: 'notalaγ-a-yi silγaγsan-u daraγ-a debsigülün-e.', // Нотолгоог шалгасны дараа дэвшүүлнэ.
	ed_reject: 'tataγalǰaqu', // Татгалзах
	ed_accept: 'abqu', // Авах
	ed_agree: 'qoyar-daqi rēdakht1ur-iyar ǰöbsiyerekü', // Хоёр дахь редактороор зөвшөөрөх
	ed_words: 'tailburi', // Тайлбар
	ed_wordsHint: 'sanal bolγaγsan kümün qaran-a. 《busud》 siltaγan-du ǰabal bičin-e.', // Санал болгосон хүн харна. «Бусад» шалтгаанд заавал бичнэ.
	ed_confirm: 'öγerečilelte, notalaγ-a-yi ungsiγsan', // Өөрчлөлт, нотолгоог уншсан
	ed_confirmStale: 'odu-yin üγetei qaričaγuluγsan', // Одоогийн үгтэй харьцуулсан
	ed_passkeyNeeded: 'rēdakht1ur-un siidbüri-dü segül-ün 12 čaγ-tu silγaγuluγsan nebterekü tülkigür kereγtei.', // Редакторын шийдвэрт сүүлийн 12 цагт шалгуулсан нэвтрэх түлхүүр хэрэгтэй.
	ed_passkeyCheck: 'tülkigür-iyen silγaγulqu', // Түлхүүрээ шалгуулах
	ed_ownSuggestion: 'ene tan-u sanal.', // Энэ таны санал.
	ed_firstEditorNote: 'ta ǰöbsiyereγsen tula qoyar-daqi rēdakht1ur öγer-e qümün bain-a.', // Та зөвшөөрсөн тул хоёр дахь редактор өөр хүн байна.
	ed_doneSent: 'sanal ileγel-e. qinaγči üǰen-e.', // Санал илгээлээ. Хянагч үзнэ.
	ed_doneWithdrawn: 'bučaγaǰu abul-a.', // Буцааж авлаа.
	ed_doneProposed: 'rēdakht1ur-tü debsiγülül-e.', // Редакторт дэвшүүллээ.
	ed_doneAccepted: 'abul-a. üγe öγerečileγdel-e.', // Авлаа. Үг өөрчлөгдлөө.
	ed_donePending: 'ǰöbsiyerel-e. odu qoyar-daqi rēdakht1ur-i küliyen-e.', // Зөвшөөрлөө. Одоо хоёр дахь редакторыг хүлээнэ.
	ed_doneRejected: 'tataγalǰal-a.', // Татгалзлаа.
	ed_doneSplit: 'salγal-a. sin-e üγe belen.', // Салгалаа. Шинэ үг бэлэн.
	ed_reviewDescription: 'gege toli-yin qinaqu daraγalal, qinaγči, rēdakht1ur-i qüliyeǰü bui sanal, üγe.', // Гэгэ толийн хянах дараалал: хянагч, редакторыг хүлээж буй санал, үг.
	ed_reviewLead: 'qinaγči, rēdakht1ur-i küliyeǰü bui ǰüil. negegelte-tei sanal-i eqileged qinaǰu, debsigülügsen-i rēdakht1ur siidün-e.', // Хянагч, редакторыг хүлээж буй зүйл. Нээлттэй саналыг эхлээд хянаж, дэвшүүлснийг редактор шийднэ.
	ed_tabSplit: 'qedüi qedün üγe baiǰu maγad ügei', // Хэд хэдэн үг байж магадгүй
	ed_splitHint: 'edeger üγe qedüi qedün khirill toluγai üγetei. öger-e öger-e üγe bol salγaǰu, niγen üγe bol siidügerei.', // Эдгээр үг хэд хэдэн кирилл толгой үгтэй. Өөр өөр үг бол салгаж, нэг үг бол шийдээрэй.
	ed_actDecide: 'siidqü', // Шийдэх
	ed_queueEmpty: 'qüliyeǰü bui ǰüil alaγ-a', // Хүлээж буй зүйл алга
	ed_queueEmptyHint: 'ende baiγsan bükün-i üǰegsen.', // Энд байсан бүхнийг үзсэн.
	ed_splitTitle: 'üγe-yi salγaqu', // Үгийг салгах
	ed_splitDescription: 'gege toli-yin qedüi qedün üγetei bičilge-yi salγaqu.', // Гэгэ толийн хэд хэдэн үгтэй бичлэгийг салгах.
	ed_splitLead: 'sin-e üγen-dü silǰiqü bičilγe-yi songγun-a. üγe büri-tü yadaǰi niγen khirill toluγai üγe üledeǰü, niγen bičilγe qoyaγula-du ni oruqu üγei.', // Шинэ үгэнд шилжих бичлэгийг сонгоно. Үг бүрт ядаж нэг кирилл толгой үг үлдэж, нэг бичлэг хоёуланд нь орохгүй.
	ed_moveCyrillic: 'sin-e üγen-dü silǰiqü khirill bičilγe', // Шинэ үгэнд шилжих кирилл бичлэг
	ed_moveMisspellings: 'sin-e üγen-dü silǰiqü aldatai bičilγe', // Шинэ үгэнд шилжих алдаатай бичлэг
	ed_newEntry: 'sin-e üγe', // Шинэ үг
	ed_thisEntry: 'ene üγe', // Энэ үг
	ed_splitStatus: 'qoyar üγe-yin tölüb', // Хоёр үгийн төлөв
	ed_whyHint: 'öγerečilelte-yin qamtu büridqel-dü üleden-e.', // Өөрчлөлтийн хамт бүртгэлд үлдэнэ.
	ed_splitPreview: 'qoyar üγe-yi qaraqu', // Хоёр үгийг харах
	ed_splitSubmit: 'salγaqu', // Салгах
	ed_splitRuledNote: 'ene üγe-yi siidüγsen tula salγalta qoyar-daqi rēdakht1ur-i qüliyen-e.', // Энэ үгийг шийдсэн тул салгалт хоёр дахь редакторыг хүлээнэ.
	ed_splitOne: 'ene üγe γaγča khirill toluγai üγetei tula salγaqu ǰüil alaγ-a.', // Энэ үг ганц кирилл толгой үгтэй тул салгах зүйл алга.
	ed_splitNotLive: 'qüčü üγei üγe-yi salγaqu üγei.', // Хүчингүй үгийг салгахгүй.
	ed_errRequired: 'eγün-i böγlen-e üü.', // Үүнийг бөглөнө үү.
	ed_errScript: 'üγe-yi mongγul bičiγ-iyer bičin-e üü.', // Үгийг монгол бичгээр бичнэ үү.
	ed_errRoman: 'γaliγ ni ene bičiγtei taγaraqu üγei bain-a.', // Галиг нь энэ бичигтэй таарахгүй байна.
	ed_errUnreadable: 'ene songγudaγ γaliγ bisi bain-a. üsüγ-iyen silγan-a uu.', // Энэ сонгодог галиг биш байна. Үсгээ шалгана уу.
	ed_errCyrillic: 'bičilγe büri-yi niγen udaγ-a, khirill ǰiǰiγ üsüγ-iyer, talabur-tu niγen üγe bičin-e üü.', // Бичлэг бүрийг нэг удаа, кирилл жижиг үсгээр, талбарт нэг үг бичнэ үү.
	ed_errChoose: 'ǰiγsaγalta-ača niγen-i songγun-a uu.', // Жагсаалтаас нэгийг сонгоно уу.
	ed_errSame: 'aldatai bičilge ni üγe öber-iyen baiǰu bolqu ügei.', // Алдаатай бичлэг нь үг өөрөө байж болохгүй.
	ed_errTwice: 'aldatai bičilγe büri-yi niγen l udaγ-a bičin-e.', // Алдаатай бичлэг бүрийг нэг л удаа бичнэ.
	ed_errIsWord: 'ene aldatai bičilγe tolin-du tus-tu-ban üγe bolǰu oruγsan bain-a.', // Энэ алдаатай бичлэг толинд тусдаа үг болж орсон байна.
	ed_errIsMisspelling: 'öγer-e üγe ene bičilγe-yi aldatai γeǰü temdeγleγsen.', // Өөр үг энэ бичлэгийг алдаатай гэж тэмдэглэсэн.
	ed_errLong: 'qetü urtu bain-a. tobčilan-a uu.', // Хэт урт байна. Товчилно уу.
	ed_errBoth: 'niγen bičilγe qoyar üγen-dü ǰerγe oruqu üγei.', // Нэг бичлэг хоёр үгэнд зэрэг орохгүй.
	ed_errEmptyPart: 'üγe büri-tü yadaǰi niγen khirill toluγai üγe bain-a.', // Үг бүрт ядаж нэг кирилл толгой үг байна.
	ed_errUnchanged: 'odu-yin üγetei iǰil bain-a. eqileged niγen ǰüil öγerečilen-e üü.', // Одоогийн үгтэй ижил байна. Эхлээд нэг зүйл өөрчилнө үү.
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
	ed_errDraft: 'eqileγed noγuraγ-iyan silγaǰu batulaγaǰiγulun-a uu.', // Эхлээд ноорогоо шалгаж баталгаажуулна уу.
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
