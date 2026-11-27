import { analyze, type Provenance } from '@gege-mn/gege-converter';
import { lint } from '@gege-mn/gege-linter';
import { romanize } from './roman';

export type DraftCandidate = {
	script: string;
	roman: string;
	provenance: Provenance;
	/** Share among this word's candidates, 0–1. */
	confidence: number;
	gloss?: string;
	/** The word carries a verb ending, which the converter handles only in part. */
	verbForm: boolean;
};

const TRUST: Provenance[] = ['lexicon', 'harvested', 'toli', 'guess'];
const worst = (a: Provenance, b: Provenance) => (TRUST.indexOf(a) > TRUST.indexOf(b) ? a : b);
const wellFormed = (s: string) => lint(s).every((d) => d.severity !== 'error');

/**
 * Bichig drafts for a Cyrillic word, best first, for a person to confirm or
 * correct. The converter may split one Cyrillic word into two (мэдэхгүй) or
 * join two; then the draft is its one best reading of the whole, spaces and
 * all, and the caller's checks say what is wrong with it.
 */
export function draftFromCyrillic(cyrillic: string, max = 5): DraftCandidate[] {
	const text = cyrillic.trim();
	if (text === '') return [];
	const tokens = analyze(text, { maxCandidates: max, validate: wellFormed });
	const words = tokens.filter((t) => t.token.kind === 'word' && t.candidates.length > 0);
	if (words.length === 0) return [];

	const make = (script: string, rest: Omit<DraftCandidate, 'script' | 'roman'>) => ({
		script,
		roman: romanize(script) ?? '',
		...rest
	});

	if (tokens.length === 1 && words.length === 1) {
		const [word] = words;
		return word.candidates.map((c) =>
			make(c.script, {
				provenance: c.provenance,
				confidence: c.confidence,
				gloss: c.gloss,
				verbForm: word.verbForm !== undefined
			})
		);
	}

	let script = '';
	let provenance: Provenance = 'lexicon';
	let confidence = 1;
	let verbForm = false;
	for (const t of tokens) {
		const best = t.candidates[0];
		if (!best) {
			script += t.token.text;
			continue;
		}
		script += best.script;
		provenance = worst(provenance, best.provenance);
		confidence *= best.confidence;
		verbForm ||= t.verbForm !== undefined;
	}
	return [make(script, { provenance, confidence, verbForm })];
}
