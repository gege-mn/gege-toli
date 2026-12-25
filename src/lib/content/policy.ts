import type { Page } from './types.ts';

export const policy: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Редакцийн бодлого',
		description: 'Үгийн бичлэгийг хэн, яаж шийддэг вэ?',
		updated: '2026-12-25',
		body: `Үгийн бичлэгийг хэн, яаж шийддгийг энд бичлээ. Дүрэм бүх хүнд, тэр дундаа редактор, эрхлэгчид адилхан үйлчилнэ.

## Толинд юу ордог вэ?

Толинд үг бүр өөрийн дугаартай орно. Одоогоор зөвхөн монгол үг. Нөхцөл залгасан хэлбэрийн бичлэгийг онцлон заах шаардлагатай бол тусад нь оруулж болно.

Хоршоо үг, тогтсон холбоо үг, хэлц үг, зүйр цэцэн үг ч толинд орно. Зохиосон өгүүлбэр, өөр хэлний үг орохгүй.

Хүн, газар, ус, байгууллага, баяр, ном зэргийн оноосон нэр олон үгтэй байсан ч орно. Зохиомол нэр орохгүй. Монголоор ингэж бичдэгийг эх сурвалж харуулах хэрэгтэй. Түгээмэл товчлолыг бүтэн бичлэг дээр нь тэмдэглэнэ.

## Хэн шийддэг вэ?

- **Оролцогч**: нэвтэрсэн хэн бүхэн. Засвар, шинэ үг санал болгоно. Бусдын саналыг дэмжиж эсвэл эсэргүүцэж, сэтгэгдэл бичнэ. Нээлттэй байгаа саналаа буцааж авч болно.
- **Хянагч**: оролцогчийн хийдэг бүхнээс гадна нотолгоог нь шалгасан саналыг редакторт дэвшүүлнэ. Спам, давхардсан саналаас татгалзаж, дүрэм зөрчсөн сэтгэгдлийг нууна.
- **Редактор**: аль ч саналыг хүлээн авч эсвэл татгалзана. Үгийг засаж, баталж, хүчингүй болгож, салгана. Хэн нэгний өөрчлөлтийг буцаана. Оролцогчийг хянагч болгоно. Өөр нэг редактортой хамт шинэ редактор томилно. Эрх бууруулж, хориглоно. Ийм үйлдэл хийхийн өмнө сүүлийн 12 цагийн дотор нэвтрэх түлхүүрээрээ (passkey) баталгаажуулсан байна.
- **Эрхлэгч**: сайтыг ажиллуулдаг 1 дугаартай оролцогч. Ганцаараа юу ч хийж чадна, гэхдээ үйлдэл нь бусдынх шиг бүртгэлд орно.

## Санал яаж шийдвэр болдог вэ?

1. Засвар эсвэл шинэ үг санал болгоно. Санал нээлттэй, хэн ч харна.
2. Бусад нь дэмжиж, эсэргүүцэж, сэтгэгдэл бичнэ. Энэ бол санал бодол, шийдвэр биш: редакторт тус болох ч олонх нь шийддэггүй.
3. Нотолгоог нь шалгасан хянагч саналыг редакторт дэвшүүлнэ.
4. Редактор саналыг хүлээн авбал үг өөрчлөгдөж, тэр редактор үгийг баталсанд тооцогдоно. Татгалзвал шалтгааныг нь доорх жагсаалтаас сонгож, хүсвэл тайлбар бичнэ. Санал гаргасан хүн хоёуланг нь харна.
5. Нээлттэй байгаа саналаа хүссэн үедээ буцааж авна.

Алхам бүр өөрчлөлтийн бүртгэлд орно. Дэмжлэг, сэтгэгдэл нийтэд ил ч бүртгэлийн гинжинд ордоггүй.

## Хаана бичсэнийг харсан бэ?

Санал бүр энэ асуултад хариулна. Өөр хүн очоод шалгаж болохоор тодорхой бичээрэй.

- Монгол бичгээр хэвлэсэн ном, сонин, сэтгүүл: нэр, он, хуудас.
- Хаягийн самбар, баримт бичиг, захидлын зураг.
- Сурах бичиг, зөв бичих дүрмийн ном.
- Онлайнаар уншсан бол холбоос.

«Би ингэж бичдэг» гэдэг нь сул нотолгоо. Үүнийг бичиж болно, гэхдээ редактор бага жин өгнө. Редактор баталсан үгтэй зөрчилдөх санал илүү хүчтэй нотолгоо шаардана.

## Үгийг батлах

Редактор үгийг шалгаж үзээд зөв бол батална. Нэг, хоёр редактор баталсан үг «Шалгасан», гурав баталбал «Баталгаажсан» болно. Редактор бүрийг нэг л удаа тоолно.

Редактор баталсан үгийг өөр нэг редактор зөвшөөрсөн үед л өөрчилнө. Үүнийг ганцаараа хийж чадах нь зөвхөн эрхлэгч. Бичлэг нь өөрчлөгдвөл өмнө нь баталсан нь хүчингүй болж, өөрчлөлтийг зөвшөөрсөн редакторууд шинэ бичлэгийг баталсанд тооцогдоно. Шинэ нотолгоо гараагүй бол баталсан үгийг дахин хэлэлцэхгүй.

## Нэг дор орсон хэд хэдэн үг

Зарим үг хэд хэдэн кирилл бичлэгтэй. Заримдаа энэ нь нэг үгийг кириллээр хоёр янз бичдэг хэрэг. Заримдаа монгол бичгээр адилхан бичигддэг өөр өөр үг нэг дор орчихсон байдаг. Хэн ч батлаагүй ийм үгийг тэмдэглээд хянах дараалалд оруулна.

Редактор түүнийг салгана: нэг үг хуучин дугаараа хадгалж, нөгөө нь шинэ дугаар авна. Хоёулангийнх нь түүхэнд салгасныг тэмдэглэнэ. Хуучин холбоос дугаараа хадгалсан үг рүү хөтөлнө.

## Хянагч, редактор болох

Оролцогч дараах гурвыг хангавал редактор түүнийг хянагч болгож болно:

- 50-аас доошгүй саналыг нь хүлээн авсан,
- шийдвэр гарсан саналынх нь 90-ээс доошгүй хувийг хүлээн авсан,
- анхны саналаас нь хойш 30 хоног өнгөрсөн.

Редактор болохын тулд 180 хоног хянагчаар ажилласан, хууль ёсны нэрийг нь редактор шалгасан байна. Шинэ редакторыг хоёр редактор томилно. Эрхийн өөрчлөлт бүр бүртгэлд орж, тухайн хүний хуудсанд харагдана.

## Буцаах

Хэн нэгэн толийг эвдвэл редактор тэр хүний тодорхой хугацаанд хийсэн бүх өөрчлөлтийг нэг дор буцаана. Буцаалт өөрөө нэг өөрчлөлт: юу ч устахгүй, буцаасан өөрчлөлт түүхэнд хэвээр харагдана. Дараа нь өөр хүн засварласан үгийг алгасаж, тусад нь жагсаана. Түүнийг хүн өөрөө шийднэ.

## Машины бичлэг

Хөрвүүлэгч, хиймэл оюун гэх мэт машины гаргасан бичлэгийг өөрийн дүгнэлт мэт санал болгож болохгүй. Санал бичих хуудсан дээрх бэлэн бичлэг ч машины таамаг: засах эхлэл болохоос нотолгоо биш. Илгээх бичлэгээ бичмэл эхтэй тулгаж шалгана. Машин тусалсан бол хэлээрэй.

Машины бичлэгийг өөрийнх мэт илгээсэн саналаас татгалзана. Давтвал хориглож болно.

## Харилцаа

Хүнтэй биш, бичлэгтэй маргаарай.

- Эелдэг байна. Доромжлохгүй, дарамтлахгүй.
- Бусдын хувийн мэдээллийг бичихгүй.
- Зар сурталчилгаа, спам тавихгүй.
- Нэг хүн нэг бүртгэлтэй. Нэмэлт бүртгэлээр дэмжлэг өгөхгүй.
- Дарааллыг утгагүй олон саналаар дүүргэхгүй.

Дүрэм зөрчсөн сэтгэгдлийг хянагч нууна. Редактор хориглож болно. Хориглосон хүн санал гаргаж чадахгүй, өмнө нь хийсэн зүйл нь түүхэнд үлдэнэ.

## Татгалзах шалтгаан

Татгалзсан санал бүр доорх шалтгааны нэгтэй. Шийдсэн хүн тайлбар нэмж болно.

{reasons}
`
	},
	en: {
		title: 'Editorial policy',
		description: 'Who decides how a word is spelled, and how they decide.',
		updated: '2026-12-25',
		body: `This page says who decides how a word is written, and how. The rules apply to everyone, editors and the owner included.

## What goes in

Every word in the dictionary has its own number. For now the words are all Mongolian. A form with endings can be an entry of its own when its spelling needs one.

Paired words, set phrases, idioms and proverbs go in too. Sentences of one’s own making and words of other languages do not.

The proper names of people, places, waters, organizations, feasts, books and the like go in, however many words they are. An invented name does not, and a source has to show that Mongolian writes it so. A common abbreviation is noted on the entry of what it is short for.

## Who decides

- **Contributors**: anyone who has signed in. They suggest changes and new words, vote on others' suggestions and comment. They can withdraw their own suggestion while it is open.
- **Reviewers**: can do everything a contributor can, and mark a suggestion *proposed* once they have checked its evidence, which passes it to the editors. They reject spam and duplicates, and hide comments that break the rules.
- **Editors**: accept or reject any suggestion. Edit, confirm, reject or split an entry. Roll back a person's changes. Make a contributor a reviewer. Make an editor, with a second editor. Demote and block. Before any of this, they must have confirmed their passkey within the last 12 hours.
- **The owner**: contributor 1, who runs the site. The owner can do anything alone, and the owner's actions go into the log like everyone else's.

## From a suggestion to a decision

1. You suggest a change or a new word. The suggestion is open and anyone can see it.
2. Others vote and comment. Votes are opinions, not decisions: they help the editors, but the majority does not decide.
3. A reviewer who has checked the evidence marks it proposed, for the editors.
4. An editor accepts it, and the entry changes; accepting it also counts as that editor confirming the entry. Or the editor rejects it, choosing a reason from the list below and adding words if they wish. The person who suggested it sees both.
5. You can withdraw your suggestion at any time while it is open.

Every step goes into the log. Votes and comments are public, but they are not part of the log's chain.

## Where have you seen it written?

Every suggestion answers this question. Be precise enough that someone else could go and check.

- A book, newspaper or magazine printed in bichig: its title, year and page.
- A photo of a sign, a document or a letter.
- A textbook or a book of spelling rules.
- A link, if you read it online.

"This is how I write it" is weak evidence. You may say it, but editors give it little weight. A suggestion that goes against an entry an editor has confirmed needs stronger evidence.

## Confirming an entry

An editor who has checked an entry and found it right confirms it. Confirmed by one or two editors, it is *checked*; by three, *verified*. Each editor counts once.

Once an editor has confirmed an entry, it changes only when a second editor agrees. Only the owner can change it alone. When a change alters how the entry is written, earlier confirmations no longer count, and the editors who agreed to the change are the ones confirming the new spelling. A confirmed entry is not reopened without new evidence.

## Entries that hold several words

Some entries have more than one Cyrillic spelling. Sometimes that is one word written two ways in Cyrillic. Sometimes it is different words that happen to be spelled alike in bichig, put together in one entry. Such entries, while no editor has confirmed them, are marked and wait in the review queue.

An editor splits them: one word keeps the old number and the other gets a new one. Both histories record the split, and old links lead to the word that kept the number.

## Becoming a reviewer or an editor

An editor may make a contributor a reviewer once they have:

- at least 50 accepted suggestions,
- at least 90% of their decided suggestions accepted,
- 30 days since their first suggestion.

To become an editor, a person needs 180 days as a reviewer and a legal name that an editor has checked. It takes two editors to make an editor. Every change of role goes into the log and shows on the person's page.

## Rollback

If someone damages the dictionary, an editor can undo all of that person's changes over a stretch of time at once. A rollback is itself a change: nothing is deleted, and the changes it undid stay visible in the history. An entry that someone else has changed since is skipped and listed, for a person to decide.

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

Every rejected suggestion carries one of these reasons, and the person who decided may add their own words.

{reasons}
`
	}
};
