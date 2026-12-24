/** What is hashed, in order, joined by newlines: the event's fields under their names in the files. */
export const FIELDS = [
	'prev',
	'id',
	'at',
	'actor',
	'type',
	'word',
	'suggestion',
	'subject',
	'data',
	'reason'
] as const;

/** Checks every hash of `data/events` and the head in `data/head.json`; the tests run it. */
export const VERIFY = String.raw`// node verify.mjs, in a copy of the repository
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

let prev = '0'.repeat(64);
for (const file of readdirSync('data/events').sort()) {
  const lines = readFileSync('data/events/' + file, 'utf8').split('\n');
  for (const line of lines.filter(Boolean)) {
    const e = JSON.parse(line);
    const text = [e.prev, e.id, e.at, e.actor, e.type, e.word,
      e.suggestion, e.subject, JSON.stringify(e.data), e.reason]
      .map((v) => (v ?? '').toString()).join('\n');
    const hash = createHash('sha256').update(text).digest('hex');
    if (e.prev !== prev || hash !== e.hash) throw new Error('event ' + e.id);
    prev = hash;
  }
}
const head = JSON.parse(readFileSync('data/head.json', 'utf8'));
console.log(prev === head.hash ? 'ok: ' + head.event + ' events' : 'head differs');`;
