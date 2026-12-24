import { describe, expect, it } from 'vitest';
import { formatEvent, hashFields, type LogEvent } from '#lib/events/event.ts';
import { eventHash, GENESIS } from '#lib/events/hash.ts';
import { checkLog } from './check.ts';

async function chain(length: number): Promise<LogEvent[]> {
	const events: LogEvent[] = [];
	for (let id = 1; id <= length; id++) {
		const event: LogEvent = {
			id,
			at: `2026-12-01T00:00:${String(id % 60).padStart(2, '0')}.000Z`,
			actor: 1,
			type: 'word.edit',
			word: id,
			data: { doc: { bichig: 'ᠨᠡᠷ\u180Eᠡ', roman: 'ner-e' } },
			...(id % 2 ? { reason: 'шалтгаан\nхоёр мөр' } : {}),
			prev: events.at(-1)?.hash ?? GENESIS,
			hash: ''
		};
		event.hash = await eventHash(hashFields(event));
		events.push(event);
	}
	return events;
}

/** The site's files of these events, two a file, handed over a few bytes at a time. */
function site(events: readonly LogEvent[], head: { event: number; hash: string }) {
	const files = new Map<string, string>();
	events.forEach((event, i) => {
		const name = `events/${String(i - (i % 2) + 1).padStart(7, '0')}.jsonl`;
		files.set(name, `${files.get(name) ?? ''}${formatEvent(event)}\n`);
	});
	files.set(
		'head.json',
		JSON.stringify({ ...head, files: ['words/a.jsonl', ...files.keys()].map((name) => ({ name })) })
	);
	const asked: string[] = [];
	const read = (path: string) => {
		const name = path.replace('/data/', '');
		asked.push(name);
		const text = files.get(name);
		if (text === undefined) return new Response(null, { status: 404 });
		const bytes = new TextEncoder().encode(text);
		return new Response(
			new ReadableStream({
				start(controller) {
					for (let i = 0; i < bytes.length; i += 97) controller.enqueue(bytes.slice(i, i + 97));
					controller.close();
				}
			})
		);
	};
	return { get: (path: string) => Promise.resolve(read(path)), asked, files };
}

const headOf = (events: readonly LogEvent[]) => ({
	event: events.at(-1)!.id,
	hash: events.at(-1)!.hash
});

describe('checkLog', () => {
	it('follows the chain through every file of events, and no other', async () => {
		const events = await chain(5);
		const { get, asked } = site(events, headOf(events));
		const seen: [number, number][] = [];
		const onprogress = (checked: number, last: number) => void seen.push([checked, last]);
		expect(await checkLog({ get, onprogress })).toEqual({ broken: null, events: 5 });
		expect(asked).toEqual([
			'head.json',
			'events/0000001.jsonl',
			'events/0000003.jsonl',
			'events/0000005.jsonl'
		]);
		expect(seen.at(-1)).toEqual([5, 5]);
	});

	it('finds the event that was altered, however its own hash was mended', async () => {
		const events = await chain(5);
		const altered = structuredClone(events);
		altered[2].reason = 'өөр';
		expect(await checkLog(site(altered, headOf(events)))).toMatchObject({ broken: 3 });
		altered[2].hash = await eventHash(hashFields(altered[2]));
		expect(await checkLog(site(altered, headOf(events)))).toMatchObject({ broken: 4 });
	});

	it('finds where one was taken out, and a last hash that is not the published one', async () => {
		const events = await chain(5);
		const without = events.filter((e) => e.id !== 2);
		expect(await checkLog(site(without, headOf(events)))).toMatchObject({ broken: 3 });
		const other = { event: 5, hash: GENESIS };
		expect(await checkLog(site(events, other))).toMatchObject({ broken: 5 });
	});

	it('says nothing of a log it could not have whole', async () => {
		const events = await chain(5);
		const older = site(events.slice(0, 4), headOf(events));
		await expect(checkLog(older)).rejects.toThrow('end at 4');
		const { get, files } = site(events, headOf(events));
		files.delete('events/0000003.jsonl');
		await expect(checkLog({ get })).rejects.toThrow('404');
	});

	it('stops when told to', async () => {
		const events = await chain(5);
		const stop = new AbortController();
		const checked = checkLog({
			...site(events, headOf(events)),
			signal: stop.signal,
			onprogress: () => stop.abort()
		});
		await expect(checked).rejects.toThrow();
	});
});
