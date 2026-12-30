import { readFileSync } from 'node:fs';
import { lint } from '@gege-mn/gege-linter';
import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { baseLocale, locales, type Locale } from './locale.ts';
import { bichigMessages, phrase, roman, type TextKey } from './text.ts';

type Messages = Record<string, string>;

const read = (locale: Locale): Messages => {
	const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8')) as Messages;
	delete messages.$schema;
	return messages;
};

const bichig = read(baseLocale);
const keys = Object.keys(roman) as TextKey[];
const across = locales.filter((locale) => locale !== baseLocale);

const SCRIPT = /[\u1800-\u18AF]/;
/** Characters no file may hold as themselves: they are written as `\uXXXX`. */
const INVISIBLE = /[\u180A-\u180F\u200B-\u200F\u202F\u2060-\u206F\uFEFF]/;

/** What search engines read: Cyrillic and Latin in every language, written by hand. */
const isSeo = (key: string) => key.startsWith('seo');

/** The offer of a visitor's own language, made in it, and the name of whom the site credits. */
const HORIZONTAL_ONLY = ['offerText', 'offerSwitch', 'offerDismiss', 'foot_statistics'];
/**
 * What ScriptInput only says aloud (accessible names, which are Cyrillic on
 * the bichig site), and what it shows from the linter and the converter under
 * its Details, whose words are Cyrillic; the rest of its words stand in
 * bichig. And the words of the sign-in mail and the Atom feed, which mail
 * clients and feed readers cannot set vertically: Cyrillic and English only.
 */
const SCRIPT_INPUT_ACROSS = [
	'modeGroup',
	'helperGroup',
	'helperKey',
	'helperMvs',
	'helperFvs',
	'marks',
	'markJoin',
	'markForm',
	'moreKeys',
	'space',
	'erase',
	'error',
	'warning',
	'info',
	'outsideScript',
	'noRomanization',
	'fixRemove',
	'draftUse',
	'sourceReviewed',
	'sourceLikely',
	'sourceGuess',
	'verbForm'
].map((key) => `scriptInput_${key}`);
const ACROSS_PREFIXES = ['mail_', 'feed_'];
const isAcrossOnly = (key: string) =>
	HORIZONTAL_ONLY.includes(key) ||
	SCRIPT_INPUT_ACROSS.includes(key) ||
	ACROSS_PREFIXES.some((prefix) => key.startsWith(prefix));

/** The words a message is given; every other message is given none. */
const PARAMS: Record<string, string[]> = {
	pageNumber: ['page'],
	seo_adminPersonTitle: ['name'],
	seo_adminEntryTitle: ['id'],
	info_updated: ['date'],
	info_dlFirst: ['date'],
	info_dlExported: ['date'],
	info_dlMeanings: ['site'],
	account_termsLicence: ['site', 'set'],
	info_dlMeaningChanges: ['site', 'set', 'own'],
	info_joined: ['date'],
	seoInfoPersonNumbered: ['n'],
	seo_wordTitle: ['cyrillic', 'roman'],
	seo_wordDescription: ['cyrillic', 'roman'],
	seo_historyTitle: ['cyrillic', 'roman'],
	seo_historyDescription: ['cyrillic'],
	seo_logEventTitle: ['n'],
	seo_logEventDescription: ['n'],
	search_suggestCount: ['count'],
	changes_began: ['count'],
	log_checkHint: ['size'],
	log_checkOk: ['count'],
	log_checkBroken: ['n'],
	info_reviewedCount: ['count'],
	info_reviewedOne: ['count'],
	info_importedCount: ['count'],
	search_found: ['count'],
	search_none: ['q'],
	search_nearHint: ['q'],
	search_wordCount: ['count'],
	entry_morePhrases: ['count'],
	entry_moreMeanings: ['count'],
	entry_bearers: ['count'],
	entry_phraseCount: ['count'],
	entry_phraseOne: ['count'],
	entry_saidBy: ['word'],
	seo_named: ['count', 'what'],
	seo_kinds: ['what'],
	places_soums: ['count'],
	places_districts: ['count'],
	spelling_whichHint: ['count'],
	ed_shortHint: ['example'],
	ed_meaningStays: ['site'],
	ed_sameMeanings: ['count'],
	ed_samePhrases: ['count'],
	scriptInput_romanError: ['char', 'position'],
	scriptInput_helperKey: ['key'],
	scriptInput_helperFvs: ['key', 'selector'],
	scriptInput_outsideScript: ['cp'],
	scriptInput_noRomanization: ['cp'],
	scriptInput_fixRemove: ['from'],
	scriptInput_draftUse: ['roman']
};
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);

describe('the bichig messages (mn-Mong)', () => {
	it('are what text.ts writes, code point for code point', () => {
		for (const [key, value] of Object.entries(bichigMessages)) {
			expect(bichig[key], `${key}: run \`pnpm run messages\``).toBe(value);
		}
		const extra = Object.keys(bichig).filter((key) => !(key in bichigMessages));
		expect(extra.filter((key) => !isSeo(key))).toEqual([]);
	});

	it('come out of Paraglide as they went in', () => {
		const say = m as unknown as Record<string, (inputs?: object, options?: object) => string>;
		const itself = (key: string) =>
			Object.fromEntries((PARAMS[key] ?? []).map((name) => [name, `{${name}}`]));
		for (const key of keys) {
			expect(say[key](itself(key), { locale: baseLocale }), key).toBe(bichigMessages[key]);
		}
		expect(m.pageNumber({ page: 12 }, { locale: baseLocale })).toBe(`${phrase('qaγudasu')} 12`);
	});

	it('are written with no invisible character as itself, in text.ts or the JSON', () => {
		for (const file of ['messages/mn-Mong.json', 'src/lib/shell/text.ts']) {
			expect(readFileSync(file, 'utf8'), file).not.toMatch(INVISIBLE);
		}
		// The JSON keeps them, as escapes: MVS here.
		expect(readFileSync('messages/mn-Mong.json', 'utf8')).toContain('\\u180E');
	});

	it('are written in the script, and the SEO ones in Cyrillic', () => {
		for (const key of keys) expect(SCRIPT.test(bichig[key]), key).toBe(true);
		for (const key of Object.keys(bichig).filter(isSeo)) {
			expect(SCRIPT.test(bichig[key]), key).toBe(false);
			expect(bichig[key], key).toMatch(/[А-Яа-яӨөҮү]/);
		}
	});

	it('pass the linter with no findings', () => {
		// редактор and доор keep their second o, as the dictionary writes them (entries 53232 and
		// 43444), and дугаар is a word of its own, as in регистрийн дугаар (108343), not the ending
		// it is asked about.
		const known = (text: string) =>
			text
				.replaceAll(phrase('rēdakht1or'), phrase('rēdakht1ur'))
				.replaceAll(phrase('door-a'), phrase('dour-a'))
				.replaceAll(` ${phrase('d1uγar')}`, ` ${phrase('toγ-a')}`);
		for (const key of keys) expect(lint(known(bichigMessages[key])), key).toEqual([]);
	});

	it('set -тай/-тэй apart by MVS, but in the words written whole', () => {
		// хэрэгтэй is written whole (entry 20956) and холбоотой is written so (22221); the others are
		// not a stem with it.
		const whole = ['qereγtei', 'qolbuγatai', 'tabatai', 'töstei'].map(phrase);
		for (const key of keys) {
			for (const [word] of bichigMessages[key].matchAll(/[\u180B-\u180F\u1820-\u1842]+/g)) {
				if (whole.includes(word)) continue;
				expect(word, key).not.toMatch(/(?<!\u180E)\u1832[\u1820\u1821]\u1822(?:$|\u180E)/);
			}
		}
	});

	it('use MVS as the connector, never NNBSP', () => {
		expect(bichigMessages.siteDescription).toContain('\u180E');
		for (const value of Object.values(bichig)) expect(value).not.toContain('\u202F');
	});

	it('end whole sentences with the Mongolian full stop, and keep numbers in Latin digits', () => {
		expect(bichigMessages.notFoundHint.endsWith('\u1803')).toBe(true);
		expect(phrase('ner-e,').endsWith('\u1802')).toBe(true);
		expect(phrase('12 čaγ')).toMatch(/^12 /);
		for (const value of Object.values(bichigMessages)) expect(value).not.toMatch(/[\u1810-\u1819]/);
		expect(phrase('{page} CC')).toBe('{page} CC');
	});

	it('ask with the fullwidth question mark, which the bichig font has', () => {
		expect(phrase('ali üge we?').endsWith('\uFF1F')).toBe(true);
		for (const value of Object.values(bichigMessages)) expect(value).not.toContain('?');
	});

	it('keep Latin names as written', () => {
		expect(phrase('GitHub deger-e').startsWith('GitHub ')).toBe(true);
		expect(phrase('SQLite gzip JSONL')).toBe('SQLite gzip JSONL');
		expect(bichigMessages.info_dlBrowse.startsWith('GitHub ')).toBe(true);
		for (const value of Object.values(roman)) expect(value).not.toContain('gitqab');
	});

	it('spell the site name as gege toli', () => {
		expect([...bichigMessages.siteName].map((c) => c.codePointAt(0))).toEqual([
			0x182d, 0x1821, 0x182d, 0x1821, 0x20, 0x1832, 0x1823, 0x182f, 0x1822
		]);
	});
});

describe.each(across)('the %s messages', (locale) => {
	const messages = read(locale);

	it('say everything the bichig site says, and the offer', () => {
		const across = Object.keys(messages).filter(isAcrossOnly);
		expect(across).toEqual(expect.arrayContaining(HORIZONTAL_ONLY));
		expect(Object.keys(messages).sort()).toEqual([...Object.keys(bichig), ...across].sort());
	});

	it('hold no Mongolian script and no invisible character', () => {
		for (const [key, value] of Object.entries(messages)) {
			expect(SCRIPT.test(value), key).toBe(false);
			expect(value, key).not.toMatch(INVISIBLE);
			expect(value.trim(), key).not.toBe('');
		}
	});

	it('use only the words each message is given', () => {
		for (const [key, value] of Object.entries(messages)) {
			expect(placeholders(value).sort(), key).toEqual([...(PARAMS[key] ?? [])].sort());
		}
	});
});

describe('the Cyrillic messages', () => {
	it('write ө and ү, never their Latin or Russian look-alikes', () => {
		for (const [key, value] of Object.entries(read('mn-MN'))) {
			expect(value, key).not.toMatch(/[ӧӱÖöÜü]/);
		}
	});
});

describe('the base messages', () => {
	it('use only the words each message is given', () => {
		for (const [key, value] of Object.entries(bichig)) {
			expect(placeholders(value).sort(), key).toEqual([...(PARAMS[key] ?? [])].sort());
		}
	});
});
