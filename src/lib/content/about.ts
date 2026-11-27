import type { Page } from './types.ts';

export const about: Record<'mn-MN' | 'en', Page> = {
	'mn-MN': {
		title: 'Гэгэ толийн тухай',
		description: 'Монгол бичгийн нээлттэй толь: юу багтсан, яаж хайх, яаж хувь нэмэр оруулах.',
		updated: '2026-11-28',
		body: `Гэгэ толь бол монгол бичгийн нээлттэй толь. Одоогоор {words} үгтэй. Үг бүрийн монгол бичиг, кирилл бичлэг, латин галиг, хүмүүсийн түгээмэл алддаг бичлэгийг оруулсан. Утгын тайлбар хараахан алга: толь үгийг яаж бичихийг харуулна, юу гэсэн үг болохыг хэлэхгүй.

## Үгэнд хэр итгэх вэ?

Үг бүр дөрвөн төлвийн нэгтэй.

- **Шийдсэн**: редактор шийдсэн. Өөр нэг редактор зөвшөөрч, шинэ шийдвэр гарвал л өөрчлөгдөнө.
- **Хянасан**: хүн шалгасан, редакторын шийдвэрийг хүлээж байна.
- **Хянаагүй**: хараахан хэн ч шалгаагүй. Ихэнхдээ зөв байдаг ч баталсан бичлэг биш, сайн таамаг гэж л хараарай.
- **Хүчингүй**: буруу гэж шийдсэн бичлэг. Хуучин холбоос ажилласаар байг гэж үлдээсэн, оронд нь орсон үгийг заана.

## Яаж хайх вэ?

Үгээ кирилл, монгол бичиг, латин галигийн аль нэгээр нь бичээд хайна. Кирилл үгийг латин үсгээр бичсэн ч олдоно: *baatar* гэвэл «баатар» гарна. Ө, ү, й үсгийг андуурсан ч гайгүй: яг таарах үг олдохгүй бол ойролцоо бичлэгээр хайна. Түгээмэл алдаатай бичлэгээр хайвал зөв үгийг нь санал болгоно.

Ижил бичигддэг үгс тус тусдаа, өөр өөрийн дугаартай. Ийм бичлэгээр хайвал алийг нь хайж байгааг тань асууна.

## Үг, засвар санал болгох

И-мэйл хаягаараа [нэвтэрнэ](/signin): сайт танд нэвтрэх холбоос илгээнэ, нууц үг хэрэггүй. Анх нэвтрэхдээ нэрээ бичиж, [нөхцөлийг](/terms) зөвшөөрнө. Дараа нь аль ч үгийн хуудаснаас засвар санал болгож, эсвэл [шинэ үг санал болгож](/new) болно.

Үгийг хаана бичсэн байхыг харснаа заавал дурдаарай: ном, сонин, хаягийн самбар, захидал гэх мэт. Санал бүрийг хянагч, редактор уншина. [Саналуудыг](/suggestions) хэн ч харж, дэмжиж эсвэл эсэргүүцэж, сэтгэгдэл бичиж болно. Санал яаж шийдвэр болдгийг [редакцийн бодлогоос](/policy) уншаарай.

## Өөрчлөлт бүр ил

Өөрчлөлт бүрд хийсэн хүний нэрийг, эсвэл тэр хүн хүсвэл дугаарыг нь тэмдэглэж, үгийн түүхэнд үлдээнэ. Нууцаар юу ч өөрчлөхгүй.

Бүх өөрчлөлт нэг [өөрчлөлтийн бүртгэлд](/log) дарааллаараа орно. Өөрчлөлт бүр өмнөхийнхөө хэшийг агуулдаг тул хуучин өөрчлөлтийг засвал түүнээс хойших бүх хэш таарахаа болино. Бүртгэлийг хэн ч татаж аваад, эхний өөрчлөлтөөс нь эхлэн шалгаж болно.

## Татаж авах

[Татаж авах хуудсанд](/download) өнөөдрийн өгөгдөл, сар бүрийн 1-нд авсан хуулбар JSONL, CSV, SQLite хэлбэрээр бий. Өгөгдлийг шөнө бүр GitHub руу хуулдаг: [github.com/gege-mn/gege-toli](https://github.com/gege-mn/gege-toli).

## Лиценз

Толь [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) лицензтэй: нэрийг нь дурдсан л бол хуулж, өөрчилж, арилжааны зорилгоор ч ашиглаж болно. Ингэж дурдана уу:

> Gege Toli contributors, CC BY 4.0, <https://github.com/gege-mn/gege-toli>

Сайтын код ч нээлттэй, MIT лицензтэй, мөн GitHub дээр бий.
`
	},
	en: {
		title: 'About Gege Toli',
		description:
			'An open dictionary of Mongol bichig: what it holds, how to search it, and how to help.',
		updated: '2026-11-28',
		body: `Gege Toli is an open dictionary of Mongol bichig, the traditional Mongolian script. It holds {words} words, each with its spelling in bichig, its Cyrillic spellings, its romanization and the misspellings people commonly type. It has no definitions yet: it tells you how a word is written, not what it means.

## How far to trust a word

Every word has one of four statuses.

- **Ruled**: an editor decided it. It changes only by a newer ruling, with a second editor's agreement.
- **Proposed**: a person checked it, and it is waiting for an editor.
- **Unreviewed**: nobody has checked it yet. It is usually right; treat it as a good guess, not an authority.
- **Rejected**: a spelling ruled wrong. It is kept so that old links still work, and it points to the word that replaced it.

## Searching

Type a word in Cyrillic, in bichig or in romanization. Cyrillic typed in Latin letters works too: *baatar* finds баатар. You need not get ө, ү or й right: if nothing matches exactly, the search tries looser spellings, and a common misspelling leads you to the right word.

Words that are spelled alike are separate entries, each with its own number. When you search for such a spelling, the site asks which one you mean.

## Suggesting a word or a fix

[Sign in](/signin) with your email address: the site sends you a link, and there is no password. The first time, you write your name and accept the [terms](/terms). Then you can suggest a change on any word's page, or [suggest a new word](/new).

Always say where you have seen the word written: a book, a newspaper, a sign, a letter. Reviewers and editors read every suggestion. Anyone can see the [suggestions](/suggestions), vote on them and comment. The [editorial policy](/policy) says how a suggestion becomes a ruling.

## Every change is public

Every change is credited to the person who made it, by name, or by number if they prefer, and stays in the word's history. Nothing is changed quietly.

All changes go into one [log](/log), in order. Each change carries the hash of the one before it, so altering an old change would break every hash after it. Anyone can download the log and check it, starting from the first change.

## Downloads

The [downloads page](/download) has today's data and a snapshot taken on the 1st of every month, as JSONL, CSV and SQLite. Every night the data is also copied to GitHub: [github.com/gege-mn/gege-toli](https://github.com/gege-mn/gege-toli).

## Licence

The dictionary is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): you may copy it, change it and use it for anything, commercial use included, as long as you credit it. Write:

> Gege Toli contributors, CC BY 4.0, <https://github.com/gege-mn/gege-toli>

The site's code is open too, under the MIT licence, also on GitHub.
`
	}
};

/**
 * The vertical mode's short "about", sentence by sentence: the Cyrillic it was
 * drafted from, and its romanization, a draft for the owner to review.
 */
export const aboutBichig: readonly { cyrillic: string; roman: string }[] = [
	{
		cyrillic: 'Гэгэ толь бол монгол бичгийн нээлттэй толь.',
		roman: 'γeγe toli bol mongγul bičiγ-ün neγeγeltetei toli.'
	},
	{
		cyrillic:
			'Тавин мянга гаруй үгийн монгол бичиг, кирилл бичлэг энд бий, утгын тайлбар хараахан алга.',
		roman:
			'tabin mingγan γarui üγe-yin mongγul bičiγ, khirill bičilγe ende bui, udq-a-yin tailburi qaraqan alaγ-a.'
	},
	{
		cyrillic: 'Хэн ч үг хайж, засвар санал болгож болно.',
		roman: 'qen-čü üγe qaiǰu, ǰasaburi sanal bolγaǰu bolun-a.'
	},
	{
		cyrillic: 'Өөрчлөлт бүрийг хэн хийснийг нь тэмдэглэж, нийтэд ил үлдээнэ.',
		roman: 'öγerečilelte büri-yi qen qiγsen-i ni temdeγleǰü, neite-dü ile üledeγen-e.'
	},
	{
		cyrillic: 'Толийг хэн ч татаж аваад, нэрийг нь дурдаж чөлөөтэй ашиглаж болно.',
		roman: 'toli-yi qen-čü tataǰu abuγad, ner-e-yi ni durdaǰi čilüγetei asiγlaǰu bolun-a.'
	}
];
