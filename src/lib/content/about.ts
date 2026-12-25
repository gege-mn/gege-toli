import type { Page } from './types.ts';

export const about: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Гэгэ толийн тухай',
		description:
			'Монгол бичгийн нээлттэй толь: юу багтсан, хэн хянаж засдаг, юуг нь яаж ашиглаж болох вэ.',
		updated: '2026-12-25',
		body: `Гэгэ толь бол монгол бичгийн нээлттэй толь. Үг, нэрийг монгол бичгээр яаж бичдэгийг кирилл бичлэг, латин галигтай нь харуулна. Кирилл, галиг, монгол бичгээр хайж болно. Одоогоор {words} үг, нэр бий.

## Юу багтсан бэ?

- **Үг**: хүмүүсийн түгээмэл алддаг бичлэгийг нь хамт харуулна. Үгсийн аймаг, олон үгийн утга, жишээ ч бий.
- **Хоршоо, хэлц, зүйр цэцэн үг**: ах дүү, гар татах, явсан нохой яс зууна.
- **Хүний нэр**: 100 мянга гаруй нэр. Ийм нэртэй хэдэн хүн байгааг ч харуулна.
- **Газар, усны нэр**: улс орон, аймаг, сум, хот, гол, нуур, уул.
- **Бусад оноосон нэр**: байгууллага, баяр, ном, од, түүхэн хүн, үйл явдал.
- **Товчлол**: ХХК, НӨАТ гэх мэт түгээмэл товчлол, бүтэн бичлэгтэйгээ.

## Үгэнд хэр итгэх вэ?

Үг бүр дөрвөн төлвийн нэгтэй.

- **Баталгаажсан**: гурваас доошгүй редактор шалгаж баталсан.
- **Шалгасан**: нэг эсвэл хоёр редактор шалгаж баталсан.
- **Шалгаагүй**: хараахан хэн ч шалгаагүй. Ихэнхдээ зөв байдаг ч баталсан бичлэг биш, сайн таамаг гэж л хараарай.
- **Хүчингүй**: редактор буруу гэж хассан бичлэг. Оронд нь орсон үгийг заана.

Редактор баталсан үгийг өөр нэг редактор зөвшөөрсөн үед л өөрчилнө.

## Хэн засаж болох вэ?

Хэн ч засвар, шинэ үг санал болгож болно. И-мэйлээрээ [нэвтрээд](/signin) үгийн хуудаснаас нь засвар, эсвэл [шинэ үг](/new) санал болгоорой. Үгийг хаана бичсэн байхыг харснаа заавал дурдана: ном, сонин, хаягийн самбар гэх мэт.

Санал бүрийг хянагч, редактор уншиж, редактор шийднэ. [Саналуудыг](/suggestions) хэн ч харж, дэмжиж эсвэл эсэргүүцэж, сэтгэгдэл бичиж болно. Яаж шийддэгийг [редакцийн бодлогоос](/policy) уншаарай.

Өөрчлөлт бүр хийсэн хүнийхээ нэр, эсвэл дугаартай [өөрчлөлтийн бүртгэлд](/log) үлдэнэ. Нууцаар юу ч өөрчлөхгүй. Бүртгэлийг хэн ч татаж аваад шалгаж болно.

## Юу нь хэнийх вэ?

- **Толийн өгөгдөл** оролцогчдынх. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) лицензтэй: нэрийг нь дурдсан л бол хуулж, өөрчилж, арилжааны зорилгоор ч ашиглаж болно.
- **Үгийн утга** [toli.query.mn](https://toli.query.mn/) сайтынх. Толийн өгөгдөлд ордоггүй, энд засдаггүй тусдаа багц, [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) лицензтэй: нэрийг нь дурдаж, арилжаанаас өөр зорилгоор, ижил лицензтэйгээр л ашиглана.
- **Ижил нэртэй хүний тоо** [Үндэсний Статистикийн Хорооных](https://www.1212.mn/), мөн CC BY 4.0 лицензтэй.
- **Сайтын код** [GitHub дээр](https://github.com/gege-mn/gege-toli) нээлттэй, MIT лицензтэй.

Толийг дурдахдаа ингэж бичнэ үү:

> Gege Toli contributors, CC BY 4.0, <https://github.com/gege-mn/gege-toli>

Бүх файлыг [татаж авах хуудаснаас](/download) аваарай.
`
	},
	en: {
		title: 'About Gege Toli',
		description:
			'The open dictionary of Mongol bichig: what it holds, who checks and changes it, and how you may use it.',
		updated: '2026-12-25',
		body: `Gege Toli is an open dictionary of Mongol bichig, the traditional Mongolian script. It shows how words and names are written in bichig, beside their Cyrillic spelling and their romanization, and you can search it in any of the three. It now holds {words} words and names.

## What it holds

- **Words**: with the misspellings people commonly type and their parts of speech. Many also have their meanings, with examples.
- **Paired words, idioms and proverbs**: ах дүү, гар татах, явсан нохой яс зууна.
- **Personal names**: over 100,000 of them, with how many people bear each.
- **Places and waters**: countries, aimags, soums, cities, rivers, lakes, mountains.
- **Other proper nouns**: organizations, holidays, books, stars, people and events of history.
- **Abbreviations**: common ones such as ХХК and НӨАТ, with what they are short for.

## How far to trust a word

Every entry has one of four statuses.

- **Verified**: at least three editors checked it and confirmed it.
- **Checked**: one or two editors checked it and confirmed it.
- **Unchecked**: nobody has checked it yet. It is usually right; treat it as a good guess, not an authority.
- **Rejected**: a spelling an editor found wrong. It points to the word that replaced it.

An entry that an editor has confirmed changes only with a second editor's agreement.

## Who may change it

Anyone may suggest a fix or a new word. [Sign in](/signin) with your email address, then suggest a fix on the word's own page, or [a new word](/new). Always say where you have seen it written: a book, a newspaper, a sign.

Reviewers and editors read every suggestion, and an editor decides. Anyone can see the [suggestions](/suggestions), vote on them and comment. The [editorial policy](/policy) says how they are decided.

Every change stays in the [log](/log) with the name of the person who made it, or their number if they prefer. Nothing is changed quietly, and anyone can download the log and check it.

## Whose it is

- **The dictionary's data** is its contributors'. Under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) you may copy it, change it and use it for anything, commercial use included, as long as you credit it.
- **The meanings** are from [toli.query.mn](https://toli.query.mn/). They are a set of their own, not part of the dictionary's data and not edited here, under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/): use them with credit, not commercially, and under the same licence.
- **The counts of people by name** are the [National Statistics Office's](https://www.1212.mn/), also under CC BY 4.0.
- **The site's code** is open [on GitHub](https://github.com/gege-mn/gege-toli), under the MIT licence.

To credit the dictionary, write:

> Gege Toli contributors, CC BY 4.0, <https://github.com/gege-mn/gege-toli>

All the files are on the [downloads page](/download).
`
	}
};
