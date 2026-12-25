import type { Role } from '../session.ts';
import type { Basis, Kind, Names, Pos, Status } from '../words.ts';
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
		'nige bürčilen',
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
	stem: term(
		'Үндэс',
		'Stem',
		'ündüsü',
		'Нөхцөл, дагавар залгаагүй үг.',
		'The word itself, with no ending.'
	),
	form: term(
		'Хэлбэр',
		'Form',
		'qelberi',
		'Нөхцөл, дагавар залгасан хэлбэр.',
		'An inflected or suffixed form.'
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

/** What a proper name names, as it stands beside the name. */
export const NAME_TERMS: Readonly<Record<Names, Pick<Term, 'label' | 'roman'>>> = {
	person: named('хүний нэр', 'personal name', 'kümün-ü ner-e'),
	country: named('улс', 'country', 'ulus'),
	capital: named('нийслэл', 'capital', 'neislel'),
	city: named('хот', 'town', 'qota'),
	aimag: named('аймаг', 'aimag', 'aimaγ'),
	district: named('дүүрэг', 'district', 'deγürγe'),
	soum: named('сум', 'soum', 'sumu'),
	region: named('нутаг', 'region', 'nutuγ'),
	mountain: named('уул', 'mountain', 'aγula'),
	river: named('гол', 'river', 'γool'),
	lake: named('нуур', 'lake', 'naγur'),
	place: named('газар', 'place', 'γaǰar'),
	body: named('байгууллага', 'organization', 'baiγululγ-a')
};
