// Writes the bichig into messages/mn-Mong.json, the base locale's messages,
// then compiles Paraglide (also: pnpm run messages, run by dev, build and
// check).
//
// The bichig is written as romanization in src/lib/shell/text.ts and turned
// into script there; this copies the result into the file Paraglide reads.
// The file's other keys, the titles and descriptions for search engines
// (`seo...`, Cyrillic and Latin), are written by hand and kept as they are.
// Invisible characters are written as \uXXXX, so the file can be read and
// diffed.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compile } from '@inlang/paraglide-js';
import { bichigMessages } from '../src/lib/shell/text.ts';
import { PARAGLIDE } from './paraglide.js';

const root = join(import.meta.dirname, '..');
const FILE = join(root, 'messages/mn-Mong.json');
const SCHEMA = 'https://inlang.com/schema/inlang-message-format';
const INVISIBLE = /[\u180A-\u180F\u200B-\u200F\u202F\u2060-\u206F\uFEFF]/g;

const old = existsSync(FILE)
	? (JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, string>)
	: {};
const kept = Object.fromEntries(
	Object.entries(old).filter(([key]) => key !== '$schema' && !(key in bichigMessages))
);
const messages = { $schema: SCHEMA, ...bichigMessages, ...kept };

const text =
	JSON.stringify(messages, null, '\t').replace(
		INVISIBLE,
		(char) => '\\u' + char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
	) + '\n';

if (!existsSync(FILE) || readFileSync(FILE, 'utf8') !== text) {
	writeFileSync(FILE, text);
	console.log('messages/mn-Mong.json written');
}

// Compiled here too (Vite compiles them again as it starts), so that
// svelte-check and the tests find src/lib/paraglide in a fresh checkout.
process.chdir(root);
await compile(PARAGLIDE);
