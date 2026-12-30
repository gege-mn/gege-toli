import type { Page } from './types.ts';

export const about: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Гэгэ толийн тухай',
		description:
			'Монгол бичгийн нээлттэй толинд юу багтдаг, хэн хянаж засварладаг, хэрхэн ашиглаж болох тухай.',
		updated: '2026-12-30',
		body: `Гэгэ толь бол монгол бичгийн нээлттэй толь юм. Үг, нэрийг монгол бичгээр хэрхэн бичдэгийг кирилл бичлэг, латин галигийн хамт харуулдаг. Эдгээр гурван хэлбэрийн алинаар нь ч хайж болно. Одоогоор толинд {words} үг, нэр бүртгэгдсэн байна.

## Толинд юу багтдаг вэ?

- **Үг**: хүмүүсийн бичихдээ түгээмэл гаргадаг алдаатай хувилбар, үгсийн аймгийн хамт. Олон үг утгын тайлбар, жишээтэй.
- **Хоршоо үг, холбоо үг, хэлц үг, зүйр цэцэн үг**: ах дүү, төмөр зам, гар татах, явсан нохой яс зууна.
- **Хүний нэр**: 100,000 гаруй нэр, тухайн нэртэй хүний тооны хамт.
- **Газар усны нэр**: улс, аймаг, сум, хот, гол, нуур, уулын нэр.
- **Бусад оноосон нэр**: байгууллага, баяр, ном, од, түүхэн хүн, үйл явдлын нэр.
- **Товчилсон үг**: ХХК, НӨАТ зэрэг түгээмэл товчлол, тэдгээрийн дэлгэрэнгүй нэрийн хамт.

## Үгийн бичлэг хэр найдвартай вэ?

Үг бүр дараах дөрвөн төлөвийн аль нэгтэй байна.

- **Баталгаажсан**: гурваас доошгүй редактор шалгаж, зөв гэж баталсан.
- **Шалгасан**: нэг эсвэл хоёр редактор шалгаж, зөв гэж баталсан.
- **Шалгаагүй**: хэн ч шалгаагүй байгаа. Ихэнхдээ зөв байдаг ч баталсан бичлэг биш тул сайн таамаг гэж үзнэ үү.
- **Хүчингүй**: редактор буруу гэж тогтоосон бичлэг. Түүнийг орлосон үг байвал холбоосыг нь өгнө.

Редакторын баталсан үгийг өөр редактор засахдаа заавал хоёр дахь редакторын зөвшөөрлийг авна.

## Хэн засварлаж болох вэ?

Хэн ч үг засах, шинээр үг нэмэх санал гаргаж болно. Цахим шуудангийн хаягаараа [нэвтэрч](/signin), тухайн үгийн хуудаснаас засварын санал, эсвэл [шинэ үгийн санал](/new) илгээнэ үү. Тухайн бичлэгийг хаана харснаа, тухайлбал ямар ном, сонин, хаяг самбарт байсныг заавал бичээрэй. Үгийн утга нэмэх, засах санал ч үгийн хуудаснаас илгээж болно. Бүтэн жагсаалт, файл байгаа бол toli@gege.mn хаягаар илгээнэ үү.

Хянагч, редакторууд санал бүрийг уншиж, редактор шийдвэр гаргана. Хэн ч [саналуудыг](/suggestions) үзэж, дэмжиж эсвэл эсэргүүцэж, сэтгэгдэл бичиж болно. Саналыг хэрхэн шийдвэрлэхийг [редакцийн бодлогод](/policy) заасан.

Засвар бүр [өөрчлөлтийн бүртгэлд](/log) засвар хийсэн хүний нэрээр, эсвэл тухайн хүний хүсэлтээр оролцогчийн дугаараар үлдэнэ. Нууцаар юу ч өөрчлөхгүй. Хэн ч бүртгэлийг татаж авч, шалгаж болно.

## Юу нь хэнийх вэ?

- **Толийн өгөгдөл** нь оролцогчдынх. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) лицензийн дагуу оролцогчдыг дурдсан нөхцөлд өгөгдлийг хуулбарлах, өөрчлөх, арилжааны болон бусад ямар ч зорилгоор ашиглах боломжтой.
- **Үгийн утга** нь толийн өгөгдлөөс тусдаа багц бөгөөд утга бүр хэнийх болох нь үгийн хуудсанд харагдана. [toli.query.mn](https://toli.query.mn/) сайтаас авсан утга, түүнд манай оролцогчдын оруулсан засвар [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) лицензтэй: нэрийг нь дурдаж, арилжааны бус зорилгоор, ижил лицензийн нөхцөлөөр ашиглана. Оролцогчдын өөрсдөө бичсэн утга CC BY 4.0 лицензтэй.
- **Нэр тус бүрээр гаргасан хүний тоо** нь [Үндэсний статистикийн хорооны](https://www.1212.mn/) мэдээлэл бөгөөд мөн CC BY 4.0 лицензтэй.
- **Сайтын код** [GitHub-д](https://github.com/gege-mn/gege-toli) MIT лицензээр нээлттэй байрладаг.

Толийг ашиглахдаа доорх мөрийг бичнэ үү:

> Gege Toli contributors, CC BY 4.0, <https://github.com/gege-mn/gege-toli>

Бүх файлыг [татаж авах хуудаснаас](/download) авна уу.
`
	},
	en: {
		title: 'About Gege Toli',
		description:
			'The open dictionary of Mongol bichig: what it holds, who checks and changes it, and how you may use it.',
		updated: '2026-12-30',
		body: `Gege Toli is an open dictionary of Mongol bichig, the traditional Mongolian script. It shows how words and names are written in bichig, beside their Cyrillic spelling and their romanization, and you can search it in any of the three. It now holds {words} words and names.

## What it holds

- **Words**: with the misspellings people commonly type and their parts of speech. Many also have their meanings, with examples.
- **Paired words, phrases, idioms and proverbs**: ах дүү, төмөр зам, гар татах, явсан нохой яс зууна.
- **Personal names**: over 100,000 of them, with how many people bear each.
- **Places**: countries, aimags, soums, cities, rivers, lakes, mountains.
- **Other proper nouns**: organizations, holidays, books, stars, historical people and events.
- **Abbreviations**: common ones such as ХХК and НӨАТ, with what they are short for.

## How far to trust a word

Every entry has one of four statuses.

- **Verified**: at least three editors checked it and confirmed it.
- **Checked**: one or two editors checked it and confirmed it.
- **Unchecked**: nobody has checked it yet. It is usually right; treat it as a good guess, not an authority.
- **Rejected**: a spelling an editor found wrong. It points to the word that replaced it, if there is one.

Once an editor has confirmed an entry, another editor can change it only if a second editor agrees.

## Who may change it

Anyone may suggest a fix or a new word. [Sign in](/signin) with your email address, then suggest a fix on the word's own page, or [a new word](/new). Always say where you have seen it written: a book, a newspaper, a sign. You can suggest a meaning, or a fix to one, on the word's page too. If you have a whole list or a file, send it to toli@gege.mn.

Reviewers and editors read every suggestion, and an editor decides. Anyone can see the [suggestions](/suggestions), vote on them and comment. The [editorial policy](/policy) says how they are decided.

Every change stays in the [log](/log) with the name of the person who made it, or their number if they prefer. Nothing is changed quietly, and anyone can download the log and check it.

## Whose it is

- **The dictionary's data** belongs to its contributors. Under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) you may copy it, change it and use it for anything, commercial use included, as long as you credit it.
- **The meanings** are a set of their own, apart from the dictionary's data, and a word's page shows whose each one is. Those from [toli.query.mn](https://toli.query.mn/), with the changes our contributors have made to them, are under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/): use them with credit, not commercially, and under the same licence. Those our contributors wrote themselves are under CC BY 4.0.
- **The counts of people by name** are the [National Statistics Office's](https://www.1212.mn/), also under CC BY 4.0.
- **The site's code** is open [on GitHub](https://github.com/gege-mn/gege-toli), under the MIT licence.

To credit the dictionary, write:

> Gege Toli contributors, CC BY 4.0, <https://github.com/gege-mn/gege-toli>

All the files are on the [downloads page](/download).
`
	}
};
