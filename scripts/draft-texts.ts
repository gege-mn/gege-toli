// Drafts the bichig of the site's own texts (about, the editorial policy, the
// terms, privacy) from their Cyrillic, with @gege-mn/gege-converter, and
// writes src/lib/content/bichig.ts.
//
//   pnpm run draft:texts
//
// A draft for the owner to read: the converter's best reading of every word, and the
// words it reads wrong as `MENDED` below writes them. The Markdown is kept as it is
// (headings, lists, links, Latin names, numbers); only the words between are
// converted, and the sentence marks become the script's own. Words that are Cyrillic
// by nature (an abbreviation) stay Cyrillic. Each page records a hash of the Cyrillic
// it was drafted from: `content.spec.ts` fails once that Cyrillic changes, so the
// draft is made again rather than left to drift.

import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { convert } from '@gege-mn/gege-converter';
import { applyFixes, lint } from '@gege-mn/gege-linter';
import { toScript } from '@gege-mn/mongol-bichig';
import { bichigSource, BICHIG_PAGES, KEEP_CYRILLIC } from '../src/lib/content/source.ts';

const wellFormed = (s: string) => lint(s).every((d) => d.severity !== 'error');

const SCRIPT = /[ᠠ-᢯]/;

/** The sentence marks after a bichig word, as the interface's `phrase()` writes them. */
function marks(text: string): string {
	return text
		.replace(/([ᠠ-᢯\u180E*»)`])([.,?:])(?=[\s*)]|$)/gu, (_, before: string, mark: string) => {
			const to: Record<string, string> = { '.': '᠃', ',': '᠂', '?': '？', ':': '᠄' };
			return before + to[mark];
		})
		.replace(/«/g, '《')
		.replace(/»/g, '》');
}

/** Converts the words of a run of plain text, leaving what is not Cyrillic as it is. */
function words(text: string, keep: readonly string[]): string {
	if (!/[Ѐ-ӿ]/.test(text)) return text;
	const parts: string[] = [];
	let rest = text;
	while (rest) {
		const hit = keep
			.map((k) => ({ k, at: rest.indexOf(k) }))
			.filter((h) => h.at >= 0)
			.sort((a, b) => a.at - b.at)[0];
		if (!hit) {
			parts.push(convertRun(rest));
			break;
		}
		parts.push(convertRun(rest.slice(0, hit.at)), hit.k);
		rest = rest.slice(hit.at + hit.k.length);
	}
	return parts.join('');
}

// The words of these texts the converter only guesses at, or reads as another word: as the
// dictionary spells them, a checked spelling first, or else its stem with the ending. вэ is written
// bui and хэрэгтэй whole (entry 20956), as the owner decided; -тай/-тэй otherwise stands apart by
// MVS, as in the interface (src/lib/shell/text.ts).
const MENDED: Readonly<Record<string, string>> = {
	аас: 'ača',
	авбал: 'abubal',
	аваарай: 'abuγarai',
	ажиллуулдаг: 'aǰillaγuldaγ',
	алдаа: 'aldaγ-a',
	алдаатай: 'aldaγ-a-tai',
	багтсан: 'baγtaγsan',
	байршуулдаг: 'bairisiγuldaγ',
	баталбал: 'batulabal',
	баталгаажсан: 'batulaγaǰiγsan',
	баталж: 'batulaǰu',
	батална: 'batulan-a',
	баталсан: 'batulaγsan',
	батлаагүй: 'batulaγ-a ügei',
	бичдэгийг: 'bičideg-i',
	бичигддэг: 'bičigdedeg',
	бичлээ: 'bičil-e',
	бичлэгтэйгээ: 'bičilge-tei-ben',
	бичсэнийг: 'bičigsen-i',
	бичсэнээр: 'bičigsen-iyer',
	бичээгүй: 'bičige ügei',
	бичээрэй: 'bičigerei',
	бодлогыг: 'bodulγ-a-yi',
	болгоорой: 'bolγaγarai',
	больж: 'boliǰu',
	больсон: 'boliγsan',
	бусдынх: 'busud-un-ki',
	вэ: 'bui',
	гараагүй: 'γaruγ-a ügei',
	гарч: 'γarču',
	давхардсан: 'dabqurdaγsan',
	дугаартайгаа: 'd1uγar-tai-ban',
	дурдаагүй: 'duraduγ-a ügei',
	дурдаж: 'duradču',
	дүү: 'degüü',
	дээрх: 'deger-e-ki',
	ёсоор: 'yosuγar',
	жагсаана: 'ǰiγsaγan-a',
	заавал: 'ǰabal',
	заримдаа: 'ǰarimdaγan',
	зөвшөөрөөгүй: 'ǰöbsiyerege ügei',
	зөвшөөрсөнд: 'ǰöbsiyeregsen-dü',
	зөвшөөрч: 'ǰöbsiyereǰü',
	зууна: 'ǰaγun-a',
	'и-мэйл': 'imeil',
	'и-мэйлээ': 'imeil-iyen',
	'и-мэйлээр': 'imeil-iyer',
	'и-мэйлээрээ': 'imeil-iyer-iyen',
	ингэж: 'inggiǰü',
	ихэнхдээ: 'yekengki-degen',
	латин: 'latin',
	латинаар: 'latin-iyar',
	лицензтэйгээ: 'licēn1z-tei-ben',
	лицензтэйгээр: 'licēn1z-tei-ber',
	маргаарай: 'marγuγarai',
	маягтыг: 'mayiγtu-yi',
	нэвтэрмэгц: 'nebteremegče',
	нэвтэрнэ: 'nebteren-e',
	нэвтэрсэн: 'nebteregsen',
	нэвтэрч: 'nebtereǰü',
	нэрсийн: 'neres-ün',
	олсон: 'oluγsan',
	ордог: 'orodaγ',
	ордоггүй: 'orodaγ ügei',
	оролцвол: 'orulčabal',
	оролцогчдынх: 'orulčaγčid-un-ki',
	орсон: 'oroγsan',
	орчихсон: 'oručiqaγsan',
	очоод: 'očiγad',
	өгсөн: 'öggügsen',
	өмнөхтэйгөө: 'emüneki-tei-ben',
	өөрийнх: 'öber-ün-ki',
	өөрт: 'öber-tü',
	өөрчилж: 'ögerečileǰü',
	өөрчилнө: 'ögerečilen-e',
	өөрчилснийг: 'ögerečilegsen-i',
	өөрчлөгдвөл: 'ögerečilegdebel',
	регистрийн: 'rēgist1ēr-ün',
	редакцийн: 'rēdakhci-yin',
	редакторт: 'rēdakht1or-tu',
	редактортой: 'rēdakht1or-tai',
	редакторууд: 'rēdakht1or-ud',
	редакторын: 'rēdakht1or-un',
	сайтынх: 'saitu-yin-ki',
	салгасныг: 'salγaγsan-i',
	саналынх: 'sanal-un-ki',
	сервер: 'sērwēr',
	скрипт: 'skript1',
	солигдвол: 'soliγdabal',
	солигдсон: 'soliγdaγsan',
	сольж: 'soliǰu',
	сольсон: 'soliγsan',
	сонгож: 'songγoǰu',
	сонгосон: 'songγoγsan',
	тайлбарт: 'tailburi-du',
	тавигдана: 'talbiγdan-a',
	тавьж: 'talbiǰu',
	томоохон: 'tomuqan',
	тооцогдоно: 'toγačaγdan-a',
	тулд: 'tulada',
	тусалсан: 'tusalaγsan',
	тэгвэл: 'tegebel',
	тэдгээр: 'tedeger',
	тэдгээрийг: 'tedeger-i',
	төгөлдөр: 'tegülder',
	'түүхэн хүн': 'teüken kümün',
	түүхэнд: 'teüken-dü',
	уншаарай: 'ungsiγarai',
	үйлчилнэ: 'üilečilen-e',
	хаяг: 'qayiγ',
	хаягийг: 'qayiγ-i',
	хаягийн: 'qayiγ-un',
	хаалтанд: 'qaγaltan-du',
	хадгалагдана: 'qadaγalaγdan-a',
	хадгалдгийг: 'qadaγaladaγ-i',
	хадгалсаар: 'qadaγalaγsaγar',
	хассан: 'qasuγsan',
	халхалж: 'qalqalaǰu',
	хамгаалаарай: 'qamaγalaγarai',
	хараарай: 'qaraγarai',
	харснаа: 'qaraγsan-iyan',
	холбогдож: 'qolbuγdaǰu',
	хорооных: 'qoriyan-u-ki',
	хоёулангийнх: 'qoyaγulan-u-ki',
	хөтөлнө: 'kötülün-e',
	хувийг: 'qubi-yi',
	хувийн: 'qubi-yin',
	хувилбарт: 'qubilburi-du',
	хуулбарт: 'qaγulburi-du',
	хуулийн: 'qauli-yin',
	хүчин: 'küčün',
	хүчингүй: 'küčün ügei',
	хүчинтэй: 'küčün-tei',
	хэдийн: 'kedüin',
	хэллэг: 'kelelge',
	хэлний: 'kelen-ü',
	хэлээрэй: 'kelegerei',
	хэнийх: 'ken-ü-ki',
	хэнийхийг: 'ken-ü-ki-yi',
	хэрэгтэй: 'keregtei',
	хянаагүй: 'qinaγ-a ügei',
	чадах: 'čidaqu',
	чадна: 'čidan-a',
	шалгаарай: 'silγaγarai',
	шийддэгийг: 'siiddeg-i',
	шийддгийг: 'siiddeg-i',
	шийдмэгц: 'siidümegče',
	шийдэж: 'siidčü',
	шийдээгүй: 'siidüge ügei',
	шинэчлэгдэж: 'sinečilegdeǰü',
	шинэчлэгдэнэ: 'sinečilegden-e',
	шинэчилнэ: 'sinečilen-e',
	шифрлэсэн: 'šifrlegsen',
	ын: 'un',
	эсвэл: 'esebel',
	ээс: 'eče'
};

const OPTIONS = { stylisticSuffixes: 'joined', validate: wellFormed } as const;
const LETTER = '\\u1820-\\u18AA\\u180B-\\u180D\\u180F';

/** What the converter makes of each word above, whole, with what it should be; the longest first. */
const MENDS = Object.entries(MENDED)
	.map(([cyrillic, roman]) => ({
		from: convert(cyrillic, OPTIONS),
		to: roman.split(' ').map(toScript).join(' ')
	}))
	.sort((a, b) => b.from.length - a.from.length)
	.map(({ from, to }) => ({
		from: new RegExp(`(?<![${LETTER}\\u180E])${from}(?![${LETTER}])`, 'gu'),
		to
	}));

function convertRun(text: string): string {
	if (!/[Ѐ-ӿ]/.test(text)) return text;
	const script = MENDS.reduce(
		(out, { from, to }) => out.replace(from, () => to),
		convert(text, OPTIONS)
	);
	return applyFixes(script, lint(script));
}

// What must not pass through the converter: link targets, autolinks, bare
// addresses, placeholders and code.
const OPAQUE = /(\]\([^)]*\)|<https?:[^>]+>|https?:\/\/\S+|\{\w+\}|`[^`]*`)/g;

function line(text: string, keep: readonly string[]): string {
	const prefix = /^(#{1,6} |\s*[-*] |\s*\d+\. |> )?/.exec(text)?.[0] ?? '';
	const body = text.slice(prefix.length);
	return (
		prefix +
		marks(
			body
				.split(OPAQUE)
				.map((part, i) => (i % 2 === 1 ? part : words(part, keep)))
				.join('')
		)
	);
}

export const sourceHash = (text: string) =>
	createHash('sha256').update(text).digest('hex').slice(0, 16);

const escape = (text: string) =>
	text
		.replace(/\\/g, '\\\\')
		.replace(/`/g, '\\`')
		.replace(/\$\{/g, '\\${')
		.replace(
			/[\u180A-\u180F\u200B-\u200D\u202F]/g,
			(c) => `\\u${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`
		);

const entries = BICHIG_PAGES.map((name) => {
	const source = bichigSource(name);
	const keep = KEEP_CYRILLIC[name] ?? [];
	const body = source
		.split('\n')
		.map((l) => line(l, keep))
		.join('\n');
	const left = body.split('\n').filter((l) => /[Ѐ-ӿ]/.test(l) && !keep.some((k) => l.includes(k)));
	if (left.length) console.warn(`${name}: Cyrillic left in\n  ${left.join('\n  ')}`);
	if (!SCRIPT.test(body)) throw new Error(`${name}: nothing was converted`);
	return `\t${name}: {\n\t\tfrom: '${sourceHash(source)}',\n\t\tbody: \`${escape(body)}\`\n\t}`;
});

const out = `// The bichig of the site's own texts, drafted from their Cyrillic by
// \`pnpm run draft:texts\` (scripts/draft-texts.ts) with the house converter
// and the words mended there. NOT YET REVIEWED: the owner reads it before it is
// called right. \`from\` is a hash of the Cyrillic it was drafted from; when that
// changes, the test fails and the draft is made again. A word is mended in the
// script's table, never here, where the next draft would lose it.

export const BICHIG: Readonly<Record<string, { from: string; body: string }>> = {
${entries.join(',\n')}
};
`;

writeFileSync(join(import.meta.dirname, '../src/lib/content/bichig.ts'), out);
console.log(`wrote src/lib/content/bichig.ts (${BICHIG_PAGES.join(', ')})`);
