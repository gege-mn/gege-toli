// Drafts the bichig of the site's own texts (about, the editorial policy, the
// terms, privacy) from their Cyrillic, with @gege-mn/gege-converter, and
// writes src/lib/content/bichig.ts.
//
//   pnpm run draft:texts
//
// A draft for the owner to read, as titem's legal pages were (its commit
// 310e5e7): the converter's best reading of every word, mended only
// mechanically. The Markdown is kept as it is (headings, lists, links, Latin
// names, numbers); only the words between are converted, and the sentence
// marks become the script's own. Words that are Cyrillic by nature (a
// Cyrillic example of what to type) stay Cyrillic. Each page records a hash of
// the Cyrillic it was drafted from: `content.spec.ts` fails once that Cyrillic
// changes, so the draft is made again rather than left to drift.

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
		.replace(/([ᠠ-᢯\u180E*»)])([.,?:])(?=[\s*)]|$)/gu, (_, before: string, mark: string) => {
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

// -тай/-тэй stands apart by MVS, as in the interface (src/lib/shell/text.ts). The converter sets
// it so itself but in these words, which its dictionary has whole.
const APART = [
	['aldatai', 'aldaγ-a-tai'],
	['duγartai-ban', 'd1uγar-tai-ban'],
	['ličenǰtei-ben', 'licēn1z-tei-ben'],
	['qüčintei', 'küčün-tei'],
	['ömnüqtei-ben', 'emüneki-tei-ben']
].map(([from, to]) => [toScript(from), toScript(to)] as const);

// Ruled whole (entry 20956), where the converter sets the ending apart.
const RULED = [['qereγ-tei', 'qereγtei']].map(
	([from, to]) => [toScript(from), toScript(to)] as const
);

function convertRun(text: string): string {
	if (!/[Ѐ-ӿ]/.test(text)) return text;
	const script = convert(text, { stylisticSuffixes: 'joined', validate: wellFormed });
	const apart = [...APART, ...RULED].reduce((out, [from, to]) => out.replaceAll(from, to), script);
	return applyFixes(apart, lint(apart));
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
// and mended only mechanically. NOT YET REVIEWED: the owner reads it before it
// is called right. \`from\` is a hash of the Cyrillic it was drafted from; when
// that changes, the test fails and the draft is made again. Edit by hand only
// to mend a word the owner has read, and say so in the commit.

export const BICHIG: Readonly<Record<string, { from: string; body: string }>> = {
${entries.join(',\n')}
};
`;

writeFileSync(join(import.meta.dirname, '../src/lib/content/bichig.ts'), out);
console.log(`wrote src/lib/content/bichig.ts (${BICHIG_PAGES.join(', ')})`);
