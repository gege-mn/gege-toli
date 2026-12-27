import type { NameGroup, Names } from '../names.ts';
import type { Role } from '../session.ts';
import type { Basis, Kind, Pos, Status } from '../words.ts';
import type { TextLocale } from './types.ts';

export interface Term {
	label: Record<TextLocale, string>;
	/** The label in bichig, as romanization: a draft for the owner to review. */
	roman: string;
	meaning: Record<TextLocale, string>;
}

const term = (mn: string, en: string, roman: string, meaningMn: string, meaningEn: string) => ({
	label: { 'mn-MN': mn, en },
	roman,
	meaning: { 'mn-MN': meaningMn, en: meaningEn }
});

export const STATUS_TERMS: Readonly<Record<Status, Term>> = {
	verified: term(
		'Баталгаажсан',
		'Verified',
		'batulaγaǰiγsan',
		'Гурваас доошгүй редактор шалгаж баталсан.',
		'At least three editors have checked it and confirmed it.'
	),
	checked: term(
		'Шалгасан',
		'Checked',
		'silγaγsan',
		'Нэг эсвэл хоёр редактор шалгаж баталсан.',
		'One or two editors have checked it and confirmed it.'
	),
	unchecked: term(
		'Шалгаагүй',
		'Unchecked',
		'silγaγ-a ügei',
		'Хараахан хэн ч шалгаагүй. Ихэнхдээ зөв ч сайн таамаг л.',
		'Nobody has checked it yet. Usually right, but a good guess, not an authority.'
	),
	rejected: term(
		'Хүчингүй',
		'Rejected',
		'küčün ügei',
		'Редактор буруу гэж хассан бичлэг. Оронд нь орсон үгийг заана.',
		'A spelling an editor found wrong. It points to the word that replaced it.'
	)
};

export const BASIS_TERMS: Readonly<Record<Basis, Term>> = {
	reviewed: term(
		'Нэг бүрчлэн',
		'One by one',
		'nige büričilen',
		'Хүн энэ үгийг дангаар нь шалгасан.',
		'A person checked this word on its own.'
	),
	rule: term(
		'Дүрмээр',
		'By rule',
		'dürim-iyer',
		'Нэг бүрчлэн биш, ерөнхий дүрмээр баталсан.',
		'Confirmed by a general rule rather than one by one.'
	)
};

export const ROLE_TERMS: Readonly<Record<Role, Term>> = {
	contributor: term(
		'Оролцогч',
		'Contributor',
		'orulčaγči',
		'Засвар, шинэ үг санал болгож, дэмжиж, сэтгэгдэл бичнэ.',
		'Suggests changes and new words, votes and comments.'
	),
	reviewer: term(
		'Хянагч',
		'Reviewer',
		'qinaγči',
		'Саналын нотолгоог шалгаж редакторт дэвшүүлнэ. Спам, давхардсан саналаас татгалзана.',
		'Checks the evidence of suggestions and passes them to the editors; rejects spam and duplicates.'
	),
	editor: term(
		'Редактор',
		'Editor',
		'rēdakht1or',
		'Саналыг шийднэ. Үгийг засаж, баталж, салгана.',
		'Decides suggestions; edits, confirms and splits entries.'
	),
	owner: term(
		'Эрхлэгч',
		'Owner',
		'erqileγči',
		'Сайтыг ажиллуулдаг. Ганцаараа юу ч хийж чадна.',
		'Runs the site, and can do anything alone.'
	)
};

export const KIND_TERMS: Readonly<Record<Kind, Term>> = {
	word: term('Үг', 'Word', 'üge', 'Нэг үг: ус, явах, хөх.', 'One word: ус, явах, хөх.'),
	form: term(
		'Үгийн хэлбэр',
		'Inflected form',
		'üge-yin kelberi',
		'Нөхцөл залгасан хэлбэр: усанд, явсан.',
		'A word with an ending of grammar: усанд, явсан.'
	),
	pair: term(
		'Хоршоо үг',
		'Paired word',
		'qorsiy-a üge',
		'Төстэй хоёр үг нийлж нэг утга заана: ах дүү.',
		'Two words of like meaning that stand as one: ах дүү.'
	),
	phrase: term(
		'Холбоо үг',
		'Phrase',
		'qolbuγ-a üge',
		'Хэд хэдэн үг өөрийн утгаараа холбогдоно: төмөр зам.',
		'Words that go together and mean what they say: төмөр зам.'
	),
	idiom: term(
		'Хэлц үг',
		'Idiom',
		'keleče üge',
		'Үг бүрийнхээ утгаас өөр утгатай: гар татах.',
		'Words that together mean something else: гар татах.'
	),
	proverb: term(
		'Зүйр цэцэн үг',
		'Proverb',
		'ǰüir sečen üge',
		'Зүйр үг, цэцэн үг.',
		'A proverb or a saying.'
	),
	name: term(
		'Оноосон нэр',
		'Proper noun',
		'onuγaγsan ner-e',
		'Хүн, газар, гол, байгууллага зэргийн нэр.',
		'The name of a person, a place, a river, an organization.'
	)
};

export const POS_TERMS: Readonly<Record<Pos, Term>> = {
	noun: term('Нэр үг', 'Noun', 'ner-e üγe', 'Юмс, үзэгдлийн нэр.', 'Names a thing.'),
	verb: term(
		'Үйл үг',
		'Verb',
		'üile üγe',
		'Үйл хөдлөл, байдлыг заана.',
		'Names an action or a state.'
	),
	adjective: term(
		'Тэмдэг нэр',
		'Adjective',
		'temdeγ ner-e',
		'Юмсын шинж, чанарыг заана.',
		'Describes a thing.'
	),
	adverb: term(
		'Дайвар үг',
		'Adverb',
		'daiburi üγe',
		'Үйлийн шинж, цаг, хэмжээг заана.',
		'Says how, when or how much.'
	),
	pronoun: term(
		'Төлөөний үг',
		'Pronoun',
		'tölüγen-ü üγe',
		'Нэр, тэмдэг, тооны оронд орно.',
		'Stands for a noun, an adjective or a number.'
	),
	numeral: term(
		'Тооны нэр',
		'Numeral',
		'toγan-u ner-e',
		'Тоо, дарааллыг заана.',
		'Names a number or a place in order.'
	),
	postposition: term(
		'Дагавар үг',
		'Postposition',
		'daγaburi üγe',
		'Нэрийн араас орж харьцааг заана.',
		'Follows a noun to show how it relates to the rest.'
	),
	particle: term(
		'Сул үг',
		'Particle',
		'sula üγe',
		'Үг, өгүүлбэрт утгын өнгө нэмнэ.',
		'Adds a shade of meaning to a word or a sentence.'
	),
	conjunction: term(
		'Холбоос үг',
		'Conjunction',
		'qolbuγasu üγe',
		'Үг, өгүүлбэрийг холбоно.',
		'Joins words or clauses.'
	),
	interjection: term(
		'Аялга үг',
		'Interjection',
		'ayalγ-a üγe',
		'Сэтгэлийн хөдлөл, дуудлагыг илэрхийлнэ.',
		'Expresses a feeling or a call.'
	),
	mimetic: term(
		'Дуурайх үг',
		'Mimetic word',
		'daγuriyaqu üge',
		'Дуу чимээ, дүр байдлыг дуурайна: тас, пад.',
		'Imitates a sound or a look: тас, пад.'
	)
};

export const GLOSSARY = {
	status: STATUS_TERMS,
	basis: BASIS_TERMS,
	role: ROLE_TERMS,
	kind: KIND_TERMS,
	pos: POS_TERMS
} as const;

const named = (mn: string, en: string, roman: string) => ({ label: { 'mn-MN': mn, en }, roman });

/** With its English plural, which heads a list of them; Mongolian heads one with the same word. */
const thing = (mn: string, en: string, roman: string, many = `${en}s`) => ({
	...named(mn, en, roman),
	many
});

/** What a proper name names, as it stands beside the name. */
export const NAME_TERMS: Readonly<Record<Names, Pick<Term, 'label' | 'roman'> & { many: string }>> =
	{
		person: thing('хүний нэр', 'personal name', 'kümün-ü ner-e'),
		clan: thing('овог', 'clan name', 'obuγ'),
		figure: thing('түүхэн хүн', 'historical figure', 'teüqen kümün'),
		country: thing('улс', 'country', 'ulus', 'countries'),
		realm: thing('түүхэн улс', 'historical state', 'teüqen ulus'),
		continent: thing('тив', 'continent', 'tiib'),
		region: thing('нутаг', 'region', 'nutuγ'),
		capital: thing('нийслэл', 'capital', 'neislel'),
		city: thing('хот', 'town', 'qota'),
		province: thing('муж', 'province', 'muǰi'),
		aimag: thing('аймаг', 'aimag', 'aimaγ'),
		district: thing('дүүрэг', 'district', 'deγürγe'),
		soum: thing('сум', 'soum', 'sumu'),
		banner: thing('хошуу', 'banner', 'qosiγu'),
		village: thing('тосгон', 'village', 'tosqun'),
		place: thing('газар', 'place', 'γaǰar'),
		ocean: thing('далай', 'ocean', 'dalai'),
		sea: thing('тэнгис', 'sea', 'tenggis'),
		lake: thing('нуур', 'lake', 'naγur'),
		river: thing('гол', 'river', 'γool'),
		spring: thing('булаг', 'spring', 'bulaγ'),
		water: thing('ус', 'body of water', 'usu', 'bodies of water'),
		mountain: thing('уул', 'mountain', 'aγula'),
		range: thing('нуруу', 'mountain range', 'niruγu'),
		pass: thing('даваа', 'mountain pass', 'dabaγ-a', 'mountain passes'),
		valley: thing('хөндий', 'valley', 'köndei'),
		plain: thing('тал', 'plain', 'tal-a'),
		desert: thing('цөл', 'desert', 'čöl'),
		island: thing('арал', 'island', 'aral'),
		cave: thing('агуй', 'cave', 'aγui'),
		temple: thing('сүм хийд', 'monastery', 'süm-e keid', 'monasteries'),
		monument: thing('дурсгал', 'monument', 'durasqal'),
		park: thing('байгалийн цогцолбор', 'national park', 'baiγali-yin čoγčalaburi'),
		street: thing('гудамж, талбай', 'street or square', 'γudumǰi, talabai', 'streets and squares'),
		body: thing('төрийн байгууллага', 'state body', 'törü-yin baiγululγ-a', 'state bodies'),
		company: thing('компани', 'company', 'khompani', 'companies'),
		party: thing('нам', 'political party', 'nam', 'political parties'),
		school: thing('сургууль', 'school', 'surγaγuli'),
		organization: thing('байгууллага', 'organization', 'baiγululγ-a'),
		nation: thing('үндэстэн, ястан', 'people', 'ündüsüten, yasutan', 'peoples'),
		language: thing('хэл', 'language', 'kele'),
		holiday: thing('баяр', 'holiday', 'bayar'),
		event: thing('үйл явдал', 'event', 'üile yabudal'),
		book: thing('ном', 'book', 'nom'),
		press: thing(
			'сонин, сэтгүүл',
			'newspaper or magazine',
			'sonin, sedkül',
			'newspapers and magazines'
		),
		work: thing('урлагийн бүтээл', 'work of art', 'uraliγ-un bütüγel', 'works of art'),
		award: thing('одон, шагнал', 'award', 'odun, šangnal'),
		planet: thing('гараг', 'planet', 'γaraγ'),
		star: thing('од', 'star', 'odu'),
		constellation: thing('одны орд', 'constellation', 'odun-u ordu'),
		deity: thing('бурхан', 'deity', 'burqan', 'deities'),
		legend: thing('домгийн нэр', 'legendary name', 'domuγ-un ner-e')
	};

/** The groups the proper names stand in, as headings. */
export const GROUP_TERMS: Readonly<Record<NameGroup, Pick<Term, 'label' | 'roman'>>> = {
	people: named('Хүний нэр', 'People', 'kümün-ü ner-e'),
	countries: named('Улс орон', 'Countries', 'ulus orun'),
	places: named('Газар нутаг', 'Places', 'γaǰar nutuγ'),
	waters: named('Гол, нуур, далай', 'Rivers, lakes and seas', 'γool, naγur, dalai'),
	lands: named('Уул, тал, говь', 'Mountains and plains', 'aγula, tal-a, γobi'),
	sites: named('Сүм хийд, дурсгал', 'Monasteries and monuments', 'süm-e keid, durasqal'),
	bodies: named('Байгууллага', 'Organizations', 'baiγululγ-a'),
	nations: named('Үндэстэн, хэл', 'Peoples and languages', 'ündüsüten, kele'),
	culture: named('Түүх, соёл', 'History and culture', 'teüqe, soyul'),
	sky: named('Од, гараг', 'Stars and planets', 'odu, γaraγ'),
	myths: named('Бурхан, домог', 'Deities and legends', 'burqan, domuγ')
};
