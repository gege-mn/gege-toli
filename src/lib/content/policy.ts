import type { Page } from './types.ts';

export const policy: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Редакцийн бодлого',
		description: 'Үгийг хэрхэн бичихийг хэн, ямар үндэслэлээр шийдвэрлэдэг тухай.',
		updated: '2026-12-30',
		body: `Энэ хуудсанд толинд юу багтаах, үгийг хэрхэн бичихийг хэн, ямар үндэслэлээр шийдвэрлэхийг заасан. Эдгээр дүрэм редактор, эрхлэгч гэлтгүй хүн бүрд адил үйлчилнэ.

## Толинд юу багтаах вэ?

Монгол хэлний бүх үгийг толинд багтаахыг зорьж байна: хуучин, шинэ, түгээмэл, ховор, өдөр тутмын ярианы болон аль ч мэргэжлийн үг ялгаагүй. Өөр хэлнээс орсон үгийг монгол хэлэнд хэрэглэдэг болсон бол толинд оруулна.

Толинд дараах зүйлсийг багтаана:

- **Үг**. Нөхцөл залгасан хэлбэрийн бичлэгийг тусад нь заах шаардлагатай бол түүнийг ч оруулна.
- **Хоршоо үг, холбоо үг, хэлц үг, зүйр цэцэн үг.**
- **Хүний нэр, газар усны нэр**, байгууллага, баяр, ном зэрэг оноосон нэрийг хэдэн ч үгээс бүтсэн бай ялгаагүй оруулна.
- **Товчилсон үг**: дэлгэрэнгүй хэлбэрийнх нь хуудсанд тэмдэглэнэ.

Толинд орсон үг бүр өөрийн дугаартай. Монгол бичгийн бичлэгээс гадна кирилл бичлэг, латин галиг, үгсийн аймаг болон хүмүүсийн түгээмэл гаргадаг алдаатай бичлэгийг нь оруулж болно. Үгийн утга нь тусдаа багц бөгөөд үгийнхээ хамт харагдана (доорх «Үгийн утга» хэсгийг үзнэ үү).

Зохиомол өгүүлбэр, зохиомол нэр, зөвхөн өөр хэлэнд хэрэглэдэг үгийг толинд оруулахгүй. Оноосон нэрийн хувьд монгол хэлээр яг ийм хэлбэрээр бичдэгийг баримтаар нотлох шаардлагатай.

## Баримтлах зөв бичих дүрэм

Монгол бичгээр бичихдээ хамгийн сүүлд баталсан албан ёсны [«Монгол бичгийн зөв бичих дүрэм»](https://nclp.mn/content/329)-ийг баримтална. Уг дүрмийг Монгол Улсын Шинжлэх ухааны академийн Хэл зохиолын хүрээлэн боловсруулж, Хэлний бодлогын үндэсний зөвлөл 2026 оны 2 дугаар сарын 11-ний өдөр баталсан. Кирилл бичлэгт кирилл бичгийн албан ёсны зөв бичих дүрмийг баримтална.

- Санал зөв бичих дүрэмтэй зөрчилдвөл дүрмийг баримтална.
- Тухайн үгийн бичлэгийг дүрэмд тодорхой заагаагүй, эсвэл хэд хэдэн бичлэгийг зөвшөөрсөн бол хэвлэмэл бүтээлд хэрхэн бичсэнийг баримтлан шийдвэрлэнэ.
- Дүрэм өөрчлөгдвөл толинд орсон үгсийг түүнд нийцүүлнэ. Редакторын баталсан үгийн хувьд ч шинэ дүрмийг шинэ нотолгоонд тооцно.

Толинд орсон ихэнх үгийг хараахан шалгаагүй тул дүрэмд нийцээгүй бичлэг байж болно. Ийм бичлэг олбол засах санал илгээнэ үү.

## Хэн шийдвэр гаргах вэ?

- **Оролцогч**: сайтад нэвтэрсэн хүн бүр. Үг засах, шинээр нэмэх санал гаргана. Бусдын саналыг дэмжиж эсвэл эсэргүүцэж, сэтгэгдэл бичнэ. Нээлттэй байгаа саналаа буцааж авч болно.
- **Хянагч**: оролцогчийн хийж болох бүх үйлдлийг хийх эрхтэй. Нотолгоог нь шалгасан саналыг *дэвшүүлсэн* гэж тэмдэглэн редакторуудад шилжүүлнэ. Спам болон давхардсан саналаас татгалзаж, дүрэм зөрчсөн сэтгэгдлийг нууна.
- **Редактор**: аливаа саналыг хүлээн авах, татгалзах эрхтэй. Үгийг засах, батлах, хүчингүй болгох, салгах, үгийн утга нэмэх, засах, хасах эрхтэй. Хэн нэгний хийсэн өөрчлөлтийг буцаана. Оролцогчийг хянагч болгоно. Хоёр дахь редактортой хамтран шинэ редактор томилно. Хэн нэгний эрхийг бууруулж, эсвэл түүнийг хориглож болно. Тухайн хүн редактор бол хоёр дахь редакторын зөвшөөрөл авна. Эдгээр үйлдлийн аль нэгийг хийхийн өмнөх 12 цагийн дотор нэвтрэх түлхүүрээр (passkey) өөрийгөө баталгаажуулсан байх ёстой.
- **Эрхлэгч**: сайтыг ажиллуулдаг 1 дугаартай оролцогч. Эрхлэгч аливаа үйлдлийг дангаараа хийх эрхтэй бөгөөд түүний үйлдэл бусад хүнийхтэй адил өөрчлөлтийн бүртгэлд тэмдэглэгдэнэ.

## Саналыг хэрхэн шийдвэрлэх вэ?

1. Та үг засах, эсвэл шинээр үг нэмэх санал гаргана. Санал нээлттэй төлөвт орох бөгөөд хэн ч үзэж болно.
2. Бусад хүн саналыг дэмжиж эсвэл эсэргүүцэж, сэтгэгдэл бичнэ. Энэ нь хүмүүсийн санал бодол болохоос шийдвэр биш: редакторуудад тус болох ч олонхоороо шийддэггүй.
3. Хянагч нотолгоог шалгаж, саналыг редакторуудад дэвшүүлнэ.
4. Редактор саналыг хүлээн авбал үг өөрчлөгдөнө. Саналыг хүлээн авсан редакторыг тухайн үгийг баталсанд мөн тооцно. Татгалзвал доорх жагсаалтаас үндэслэлийг сонгож, хүсвэл тайлбар нэмж бичнэ. Санал гаргасан хүнд үндэслэл болон тайлбарыг хоёуланг нь харуулна.
5. Нээлттэй байгаа саналаа хүссэн үедээ буцааж авч болно.

Алхам бүр өөрчлөлтийн бүртгэлд тэмдэглэгдэнэ. Дэмжлэг, эсэргүүцэл, сэтгэгдэл нийтэд нээлттэй боловч өөрчлөлтийн бүртгэлийн хэлхээнд багтахгүй.

## Тухайн бичлэгийг хаана харсан бэ?

Бичлэгийн тухай санал бүр энэ асуултад хариулна. Өөр хүн тухайн бичлэгийг олж шалгаж болохоор тодорхой бичээрэй.

- Албан ёсны зөв бичих дүрэм, зөв бичих дүрмийн толь, эсвэл сурах бичиг.
- Монгол бичгээр хэвлэсэн ном, сонин, сэтгүүл: нэр, он, хуудасны дугаар.
- Хаяг самбар, баримт бичиг, захидал: хаана байгааг нь бичих, эсвэл зургийн холбоосыг өгөх.
- Цахим орчинд уншсан бол холбоосыг нь өгөх.

«Би ингэж бичдэг» гэдэг нь баттай нотолгоо биш юм. Үүнийг бичиж болох ч редакторууд төдийлөн ач холбогдол өгөхгүй. Редакторын баталсан үгтэй зөрчилдөх саналд илүү баттай нотолгоо шаардлагатай.

## Жагсаалт, файл болон бусад зүйл илгээх

Санал илгээх маягтаар нэг удаад нэг л үгийн тухай санал гаргана. Үүнээс их хэмжээний, эсвэл өөр хэлбэртэй зүйл байвал toli@gege.mn хаягаар илгээнэ үү. Тухайлбал, үгийн жагсаалт, цахим хүснэгт, өгөгдлийн сан, сканердсан ном байж болно. Бид «Толинд юу багтаах вэ?» хэсэгт дурдсан бүхий л төрлийн өгөгдөл, түүнчлэн таны санал болгосон бусад төрөл, форматтай өгөгдлийг хүлээн авна. Манай программ ийм өгөгдлийг хараахан авч чаддаггүй бол шаардлагатайг нь хөгжүүлнэ. Тиймээс хугацаа орж магадгүй.

Цахим шуудандаа дараах мэдээллийг бичнэ үү:

- өгөгдлийг хаанаас авсан,
- өгөгдлийг бусдад өгөх эрхтэй гэдгээ (толинд оруулсан өгөгдлийг CC BY 4.0 лицензээр нийтэлнэ; [нөхцөлийг](/terms) үзнэ үү),
- өгөгдлийн аль нэг хэсгийг машин үүсгэсэн эсэх,
- хувь нэмрээ нэрээрээ эсвэл дугаараараа тэмдэглүүлэхийг хүсвэл оролцогчийн дугаараа.

Ингэж нэмсэн үг редактор батлах хүртэл шалгаагүй төлөвтэй байна.

## Үгийн утга

Нэвтэрсэн хэн ч үгэнд шинэ утга нэмэх, байгаа утгыг засах санал гаргаж болно. Бусад саналын адил редактор шийднэ. Нэг редактор шийдэхэд хангалттай.

- Монгол хэлээр, кирилл үсгээр, товч бөгөөд ойлгомжтой бичнэ.
- Өөрийн үгээр бичнэ. Өөр толь, ном, вэб сайтаас хуулахгүй. Машин ашигласан бол үүнийгээ дурдана.
- Үгийг ийм утгаар хэрэглэдгийг хаанаас мэдсэнээ, хаана уншсан, сонссоноо бичнэ.
- Хэрэгтэй бол жишээ нэмнэ. Жишээг өөрөө зохиож болно.

Утга бүр хэнийх болох нь үгийн хуудсанд харагдана. [toli.query.mn](https://toli.query.mn/) сайтаас авсан утгыг зассан ч тэр сайтын нэр хэвээр үлдэж, зассан хүмүүсийг хамт дурдана. Таны өөрөө бичсэн утга таны нэрээр, хүсвэл дугаараар тань харагдана. Энэ хоёр төрлийн утга өөр өөр лицензтэй ([нөхцөлийг](/terms) үзнэ үү).

Утга өөрийн гэсэн төлөвгүй. Редактор үгийг баталсан нь бичлэг нь зөв гэсэн үг болохоос утгыг нь баталсан хэрэг биш. Утгын саналыг хүлээн авсан ч үгийг баталсанд тооцохгүй.

## Үгийг батлах

Редактор үгийг шалгаж, зөв гэж үзсэн бол батална. Нэг эсвэл хоёр редактор баталсан бол *шалгасан*, гурав буюу түүнээс олон редактор баталсан бол *баталгаажсан* төлөвт орно. Редактор бүрийн баталгааг нэг удаа тооцно.

Редакторын баталсан үгийг өөр редактор засахдаа хоёр дахь редакторын зөвшөөрлийг авна. Эрхлэгч дангаараа засаж болно. Засварын улмаас үгийн бичлэг өөрчлөгдвөл өмнөх баталгааг хүчингүйд тооцож, өөрчлөлтийг зөвшөөрсөн редакторуудыг шинэ бичлэгийг баталсанд тооцно. Шинэ нотолгоо гараагүй бол баталсан үгийг дахин хэлэлцэхгүй.

## Нэг дор орсон хэд хэдэн үг

Толинд хэд хэдэн кирилл бичлэгтэй үг бий. Заримдаа энэ нь нэг үгийг кириллээр хоёр янзаар бичдэгээс болдог. Заримдаа монгол бичгээр ижил бичигддэг өөр өөр үг нэг дор орсон байдаг. Ийм үгийг редактор батлаагүй байгаа бол тусгайлан тэмдэглэж, хянах дараалалд оруулна.

Хэд хэдэн бичлэг нь нэг үгийнх бол редактор батална. Өөр өөр үгийнх бол салгана: нэг үг нь хуучин дугаараа хадгалж, нөгөө үг нь шинэ дугаар авна. Хоёр үгийн өөрчлөлтийн түүхэнд уг салгалтыг тэмдэглэнэ. Хуучин холбоосууд хуучин дугаараа хадгалсан үг рүү хөтөлнө.

## Хянагч, редактор болох

Оролцогч дараах шаардлагыг хангасан бол редактор түүнд хянагчийн эрх олгож болно:

- 50-аас доошгүй саналыг нь хүлээн авсан,
- шийдвэрлэгдсэн саналынх нь 90%-иас доошгүйг хүлээн авсан,
- анхны саналаа гаргаснаас хойш 30 хоног өнгөрсөн.

Редактор болохын тулд хянагчаар ажиллаад 180 хоног өнгөрсөн, хууль ёсны нэрээ редактороор шалгуулсан байх шаардлагатай. Редакторын эрхийг хоёр редактор хамтран олгоно. Эрхийн өөрчлөлт бүр өөрчлөлтийн бүртгэлд тэмдэглэгдэнэ. Нэрээрээ харагддаг хүний хуудсанд мөн харагдана.

## Өөрчлөлтийг буцаах

Хэн нэгэн толийн өгөгдлийг гэмтээсэн бол редактор тухайн хүний тодорхой хугацаанд хийсэн бүх өөрчлөлтийг нэг дор буцааж болно. Буцаалт нь өөрөө мөн өөрчлөлт юм: юу ч устахгүй бөгөөд буцаасан өөрчлөлтүүд түүхэнд харагдсан хэвээр байна. Түүнээс хойш өөр хүн зассан үг, утга, эсвэл өөр хүн баталсан үгийг алгасаж, тусад нь шийдвэрлүүлэхээр жагсаана.

## Машинаар үүсгэсэн бичлэг

Хөрвүүлэгч, хиймэл оюун ухаан зэрэг машинаар үүсгэсэн бичлэгийг өөрөө зөв гэж тогтоосон мэт илгээж болохгүй. Санал илгээх маягтад урьдчилан харуулдаг бичлэг ч машины таамаг төдий юм. Энэ нь засвар хийхэд баримжаа болохоос нотолгоо болохгүй. Илгээх бичлэгээ бичгийн баримттай тулгаж шалгана уу. Машин ашигласан бол үүнийгээ дурдана уу.

Машинаар үүсгэсэн бичлэгийг оролцогч өөрийн дүгнэлт мэт илгээсэн бол тухайн саналаас татгалзана. Давтан зөрчвөл хориглож болно.

## Харилцааны дүрэм

Бичлэгийн талаар маргаж болно, харин хүн рүү бүү дайраарай.

- Соёлтой харилцана. Бусдыг доромжлох, дарамтлахыг хориглоно.
- Бусдын хувийн мэдээллийг нийтлэхгүй.
- Зар сурталчилгаа, спам оруулахгүй.
- Нэг хүн нэг бүртгэлтэй байна. Нэмэлт бүртгэлээр дэмжиж, эсэргүүцэхгүй.
- Хянах дарааллыг хайнга гаргасан олон саналаар дүүргэхгүй.

Хянагч дүрэм зөрчсөн сэтгэгдлийг нууна. Редактор хүнийг хориглож болно. Хориглогдсон хүн толинд хувь нэмэр оруулж чадахгүй, өмнө нь оруулсан хувь нэмэр нь өөрчлөлтийн түүхэнд үлдэнэ.

## Саналаас татгалзах үндэслэл

Саналаас татгалзах бүрд дараах үндэслэлийн аль нэгийг заана. Шийдвэр гаргасан хүн хүсвэл тайлбар нэмж болно.

{reasons}
`
	},
	en: {
		title: 'Editorial policy',
		description: 'Who decides how a word is spelled, and how they decide.',
		updated: '2026-12-30',
		body: `This page says what goes into the dictionary, who decides how a word is written, and how they decide. The rules apply to everyone, editors and the owner included.

## What goes in

We want every Mongolian word in the dictionary: old and new, common and rare, from everyday speech and from every trade. A word borrowed from another language goes in once Mongolian uses it.

The dictionary takes:

- **Words**, and a form with endings when its spelling needs an entry of its own.
- **Paired words, phrases, idioms and proverbs.**
- **Names** of people, places, rivers, organizations, holidays, books and the like, however many words they have.
- **Abbreviations**, noted on the entry of what they are short for.

Every entry has its own number. Besides its spelling in bichig, it can hold its Cyrillic spellings, its romanization, its parts of speech and the misspellings people commonly type. What a word means stands beside its entry, in a set of its own (see "Meanings" below).

Made-up sentences, invented names and words that only other languages use stay out. For a name, a source has to show that it is written this way in Mongolian.

## The spelling rules we follow

Bichig is spelled by the latest official rules, [Монгол бичгийн зөв бичих дүрэм](https://nclp.mn/content/329). The Institute of Language and Literature of the Mongolian Academy of Sciences prepared them, and the National Council for Language Policy approved them on 11 February 2026. Cyrillic is spelled by the official rules for Cyrillic.

- If a suggestion goes against the rules, the rules decide.
- If the rules leave a word open, or allow more than one spelling, the evidence decides: how the word is written in print.
- When the rules change, the entries follow. New rules count as new evidence, even for an entry that editors have confirmed.

Most of the dictionary is still unchecked, so some entries may not follow the rules yet. If you find one, suggest a fix.

## Who decides

- **Contributors**: anyone who has signed in. They suggest changes and new words, vote on others' suggestions and comment. They can withdraw their own suggestion while it is open.
- **Reviewers**: can do everything a contributor can, and mark a suggestion *proposed* once they have checked its evidence, which passes it to the editors. They reject spam and duplicates, and hide comments that break the rules.
- **Editors**: accept or reject any suggestion. Edit, confirm, reject or split an entry. Add, change or take out a meaning. Roll back a person's changes. Make a contributor a reviewer. Make an editor, with a second editor. Demote or block someone; if that is an editor, a second editor has to agree. Before any of this, they must have confirmed their passkey within the last 12 hours.
- **The owner**: contributor 1, who runs the site. The owner can do anything alone, and the owner's actions go into the log like everyone else's.

## From a suggestion to a decision

1. You suggest a change or a new word. The suggestion is open and anyone can see it.
2. Others vote and comment. Votes are opinions, not decisions: they help the editors, but the majority does not decide.
3. A reviewer who has checked the evidence marks it proposed, for the editors.
4. An editor accepts it, and the entry changes; accepting it also counts as that editor confirming the entry. Or the editor rejects it, choosing a reason from the list below and adding a note if they wish. The person who suggested it sees both.
5. You can withdraw your suggestion at any time while it is open.

Every step goes into the log. Votes and comments are public, but they are not part of the log's chain.

## Where have you seen it written?

Every suggestion about a spelling answers this question. Be precise enough that someone else could go and check.

- The official spelling rules, a spelling dictionary or a textbook.
- A book, newspaper or magazine printed in bichig: its title, year and page.
- A sign, a document or a letter: say where it is, or link to a photo of it.
- A link, if you read it online.

"This is how I write it" is weak evidence. You may say it, but editors give it little weight. A suggestion that goes against an entry an editor has confirmed needs stronger evidence.

## Sending a list, a file or anything else

The suggestion form takes one entry at a time. Send anything bigger, or in another form, to toli@gege.mn: a word list, a spreadsheet, a database, a scanned book. We accept a wide variety of data: everything listed under "What goes in", and any other kind or format you suggest. If our software cannot take it in yet, we will build what it needs, so it may take a while.

In your email, tell us:

- where the data comes from,
- that you have the right to share it, since what goes into the dictionary is published under CC BY 4.0 (see the [terms](/terms)),
- whether a machine made any of it,
- your contributor number, if you want to be credited.

What we add this way is unchecked until an editor confirms it.

## Meanings

Anyone who has signed in can suggest a new meaning for a word, or a change to one that is there. An editor decides, as with any other suggestion, and one editor is enough.

- Write in Mongolian, in Cyrillic, briefly and plainly.
- Use your own words. Do not copy from another dictionary, a book or a website. Say so if a machine helped.
- Say how you know the word is used this way: where you have read or heard it.
- Add an example if it helps. You may write one yourself.

A word's page shows whose each meaning is. One from [toli.query.mn](https://toli.query.mn/) keeps that credit when it is changed, and the people who changed it are named beside it. One you write yourself carries your name, or your number if you prefer. The two kinds have different licences (see the [terms](/terms)).

Meanings have no status of their own. When an editor confirms an entry, that says its spelling is right, not its meanings; and accepting a meaning does not confirm the entry.

## Confirming an entry

An editor who has checked an entry and found it right confirms it. Confirmed by one or two editors, it is *checked*; by three or more, *verified*. Each editor counts once.

Once an editor has confirmed an entry, another editor can change it only if a second editor agrees. The owner can change it alone. When a change alters how the entry is written, earlier confirmations no longer count, and the editors who agreed to the change are the ones confirming the new spelling. A confirmed entry is not reopened without new evidence.

## Entries that hold several words

Some entries have more than one Cyrillic spelling. Sometimes that is one word written two ways in Cyrillic. Sometimes it is different words that happen to be spelled alike in bichig, put together in one entry. Such entries, while no editor has confirmed them, are marked and wait in the review queue.

An editor confirms the entry if it is one word, and splits it if it holds different words: one word keeps the old number and the other gets a new one. Both histories record the split, and old links lead to the word that kept the number.

## Becoming a reviewer or an editor

An editor may make a contributor a reviewer once they have:

- at least 50 accepted suggestions,
- at least 90% of their decided suggestions accepted,
- 30 days since their first suggestion.

To become an editor, a person needs 180 days as a reviewer and a legal name that an editor has checked. It takes two editors to make an editor. Every change of role goes into the log, and shows on the person's page if they are shown by name.

## Rollback

If someone damages the dictionary, an editor can undo all of that person's changes over a stretch of time at once. A rollback is itself a change: nothing is deleted, and the changes it undid stay visible in the history. An entry or a meaning that someone else has changed since, or an entry someone else has confirmed, is skipped and listed, for a person to decide.

## Spellings made by a machine

Never submit a spelling made by a machine, such as a converter or an AI, as your own judgement. The draft spelling the suggestion form offers is a machine's guess too: a place to start correcting, not evidence. Check what you submit against something written, and say so if a machine helped.

Suggestions that pass a machine's spelling off as the contributor's own are rejected. Doing it again can lead to a block.

## Conduct

Argue with spellings, not with people.

- Be civil. No insults, no harassment.
- Do not post other people's personal details.
- No advertising, no spam.
- One account per person. Do not vote with extra accounts.
- Do not flood the queue with careless suggestions.

Reviewers hide comments that break these rules. Editors can block an account. A blocked person cannot contribute, and what they contributed before stays in the history.

## Reasons for rejecting

Every rejected suggestion carries one of these reasons, and the person who decided may add a note.

{reasons}
`
	}
};
