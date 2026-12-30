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
	ажиллаад: 'aǰillaγad',
	ажиллуулдаг: 'aǰillaγuldaγ',
	алдаа: 'aldaγ-a',
	алдаатай: 'aldaγ-a-tai',
	алинаар: 'alin-iyar',
	ашиглуулна: 'asiγlaγulun-a',
	багтдаг: 'baγtadaγ',
	байршуулдаг: 'bairisiγuldaγ',
	баримтална: 'barimtalan-a',
	баримтлан: 'barimtalan',
	баталгаагүйгээр: 'batulaγ-a ügei-ber',
	баталгаажсан: 'batulaγaǰiγsan',
	батална: 'batulan-a',
	баталсан: 'batulaγsan',
	батлаагүй: 'batulaγ-a ügei',
	бичдэгийг: 'bičideg-i',
	бичдэгээс: 'bičideg-eče',
	бичигддэг: 'bičigdedeg',
	бичлэгт: 'bičilge-dü',
	бичсэнийг: 'bičigsen-i',
	бичсэнээр: 'bičigsen-iyer',
	бичээрэй: 'bičigerei',
	бодлогыг: 'bodulγ-a-yi',
	бодлогын: 'bodulγ-a-yin',
	бүртгэгдсэн: 'büridkegdegsen',
	бүтсэн: 'bütügsen',
	вэ: 'bui',
	гараагүй: 'γaruγ-a ügei',
	гаргаснаас: 'γarγaγsan-ača',
	гэлтгүй: 'gelte ügei',
	гэмтээсэн: 'gemtügegsen',
	д: 'tu',
	давтан: 'dabtan',
	давхардсан: 'dabqurdaγsan',
	дайраарай: 'daγariγarai',
	дамжуулан: 'damǰiγulun',
	доошгүйг: 'doγuγsi ügei-yi',
	дурдаагүй: 'duraduγ-a ügei',
	дурдаж: 'duradču',
	дүү: 'degüü',
	дээд: 'degedü',
	дээрх: 'deger-e-ki',
	жагсаана: 'ǰiγsaγan-a',
	заавал: 'ǰabal',
	заагаагүй: 'ǰiγaγ-a ügei',
	заримдаа: 'ǰarimdaγan',
	зорьж: 'ǰoriǰu',
	зөвшөөрөөгүй: 'ǰöbsiyerege ügei',
	зөвшөөрсөнд: 'ǰöbsiyeregsen-dü',
	зөрчвөл: 'ǰöričebel',
	зөрчилдвөл: 'ǰöričeldübel',
	зууна: 'ǰaγun-a',
	иас: 'ača',
	ийг: 'i',
	ийн: 'ün',
	ийнх: 'ün-ki',
	ингэж: 'inggiǰü',
	ихэнхдээ: 'yekengki-degen',
	латин: 'latin',
	манай: 'man-u',
	маягтыг: 'mayiγtu-yi',
	мөрдөн: 'mörden',
	мэдсэнээ: 'medegsen-iyen',
	ний: 'ü',
	нийтэлнэ: 'neitelen-e',
	нийцээгүй: 'neičege ügei',
	'нь ч': 'ni-ču',
	нэвтэрдэг: 'nebteredeg',
	нэвтэрмэгц: 'nebteremegče',
	нэвтэрнэ: 'nebteren-e',
	нэвтэрсэн: 'nebteregsen',
	нэвтэрч: 'nebtereǰü',
	нэгийг: 'nige-yi',
	нэгтэй: 'nige-tei',
	нэгэнт: 'nigente',
	нэрсийн: 'neres-ün',
	ойлгомжтой: 'oilaγamǰi-tai',
	олбол: 'olbal',
	олсон: 'oluγsan',
	орвол: 'orubal',
	орлосон: 'orulaγsan',
	оролцогчдыг: 'orulčaγčid-i',
	оролцогчдын: 'orulčaγčid-un',
	оролцогчдынх: 'orulčaγčid-un-ki',
	орсон: 'oroγsan',
	өгсөн: 'öggügsen',
	өөрийгөө: 'öber-i-ben',
	өөрт: 'öber-tü',
	өөрчилж: 'ögerečileǰü',
	өөрчилсөн: 'ögerečilegsen',
	өөрчлөгдвөл: 'ögerečilegdebel',
	регистрийн: 'rēgist1ēr-ün',
	редактороор: 'rēdakht1or-iyar',
	редактортой: 'rēdakht1or-tai',
	редакторууд: 'rēdakht1or-ud',
	редакторуудад: 'rēdakht1or-ud-tu',
	редакторуудыг: 'rēdakht1or-ud-i',
	редакторын: 'rēdakht1or-un',
	редакцийн: 'rēdakhci-yin',
	самбарт: 'sambar-a-du',
	саналынх: 'sanal-un-ki',
	сар: 'sar-a',
	серверт: 'sērwēr-tü',
	серверүүд: 'sērwēr-üd',
	сканердсан: 'skhanērdaγsan',
	скриптийг: 'skript1-i',
	сольж: 'soliǰu',
	сонгож: 'songγoǰu',
	сонгосон: 'songγoγsan',
	сонссоноо: 'sonusuγsan-iyan',
	тайлбарт: 'tailburi-du',
	талаарх: 'talaγarki',
	таных: 'tan-u-ki',
	товчилсон: 'tobčilaγsan',
	томоохон: 'tomuqan',
	төдийлөн: 'tedüilen',
	тулд: 'tulada',
	тусгайлан: 'tusqailan',
	'тус болох': 'tusa bolqu',
	түүхэнд: 'teüken-dü',
	'түүхэн хүн': 'teüken kümün',
	тэгвэл: 'tegebel',
	тэдгээрийг: 'tedeger-i',
	тэдгээрийн: 'tedeger-ün',
	үгийнх: 'üge-yin-ki',
	үгийнхээ: 'üge-yin-iyen',
	үеийнхээ: 'üy-e-yin-iyen',
	үйлчилнэ: 'üilečilen-e',
	үүнийгээ: 'egün-i-ben',
	форматтай: 'format-tai',
	фреймд: 'frēim-dü',
	хаалтад: 'qaγalta-du',
	хаанаас: 'qamiγ-a-ača',
	хадгалагдаж: 'qadaγalaγdaǰu',
	хадгалагдана: 'qadaγalaγdan-a',
	хадгалдгийг: 'qadaγaladaγ-i',
	халхалж: 'qalqalaǰu',
	хамгаалаарай: 'qamaγalaγarai',
	харснаа: 'qaraγsan-iyan',
	хассан: 'qasuγsan',
	хаяг: 'qayiγ',
	хаягаа: 'qayiγ-iyan',
	хаягийг: 'qayiγ-i',
	хийгдэх: 'kigdekü',
	хоёуланг: 'qoyaγulan-i',
	хориглогдсон: 'qoriγlaγdaγsan',
	хориглосныг: 'qoriγlaγsan-i',
	хөтөлнө: 'kötülün-e',
	хувийн: 'qubi-yin',
	хувилбарт: 'qubilburi-du',
	хуулиар: 'qauli-bar',
	хүнийхтэй: 'kümün-ü-ki-tei',
	хүснэгт: 'küsünügtü',
	хүссэнийг: 'küsegsen-i',
	хүчингүй: 'küčün ügei',
	хүчингүйд: 'küčün ügei-dü',
	хүчинтэй: 'küčün-tei',
	хэдийн: 'kedüin',
	хэлбэрийнх: 'kelberi-yin-ki',
	хэлний: 'kelen-ü',
	хэлнээс: 'kelen-eče',
	хэнийх: 'ken-ü-ki',
	хэрэглэдгийг: 'keregledeg-i',
	хэрэгтэй: 'keregtei',
	царайны: 'čirai-yin',
	чадах: 'čidaqu',
	чаддаггүй: 'čidadaγ ügei',
	чадна: 'čidan-a',
	шаардагдана: 'šaγardaγdan-a',
	шаардлагатайг: 'šaγardalγ-a-tai-yi',
	шийдвэрлэгдсэн: 'siidbürilegdegsen',
	шийдвэрлэмэгц: 'siidbürilemegče',
	шийдвэрлээгүй: 'siidbürilege ügei',
	шинэчилж: 'sinečileǰü',
	шинэчилнэ: 'sinečilen-e',
	шинэчлэгдэнэ: 'sinečilegden-e',
	шифрлэсэн: 'šifrlegsen',
	шуудангийн: 'siudan-u',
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

/** An ending after a number takes no hyphen (the official rules of 2026, 3.1.6). */
const afterNumbers = (script: string) =>
	script.replace(/(\d)-(?=[ᠠ-ᢪ])/gu, '$1\u180E').replace(/%-(?=[ᠠ-ᢪ])/gu, '% ');

function convertRun(text: string): string {
	if (!/[Ѐ-ӿ]/.test(text)) return text;
	const mended = MENDS.reduce(
		(out, { from, to }) => out.replace(from, () => to),
		convert(text, OPTIONS)
	);
	const script = afterNumbers(mended);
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
