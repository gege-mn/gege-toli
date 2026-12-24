import { hashFields, type LogEvent } from '#lib/events/event.ts';
import { eventHash, GENESIS } from '#lib/events/hash.ts';

type Get = (path: string, init?: RequestInit) => Promise<Response>;

type Options = {
	signal?: AbortSignal;
	/** Told how far the check has come and how far it goes, as events. */
	onprogress?: (checked: number, last: number) => void;
	get?: Get;
};

/** `data/head.json`, as far as the check reads it. */
interface Head {
	event: number;
	hash: string;
	files: { name: string }[];
}

const AT_ONCE = 500;

async function* linesOf(body: ReadableStream<Uint8Array>): AsyncGenerator<string[]> {
	const reader = body
		.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>)
		.getReader();
	let rest = '';
	try {
		for (let part = await reader.read(); !part.done; part = await reader.read()) {
			const lines = (rest + part.value).split('\n');
			rest = lines.pop() ?? '';
			if (lines.length > 0) yield lines;
		}
		if (rest !== '') yield [rest];
	} finally {
		await reader.cancel().catch(() => {});
	}
}

/**
 * Works out every hash of the log anew from the files the site publishes, and follows the chain
 * from the first event to the one `head.json` names. Gives the number of the first event that
 * does not match, or null when all do, with how many there are. Throws when the files cannot be
 * had whole.
 */
export async function checkLog({ signal, onprogress, get = fetch }: Options = {}): Promise<{
	broken: number | null;
	events: number;
}> {
	const had = async (name: string) => {
		const answer = await get(`/data/${name}`, { signal, cache: 'no-cache' });
		if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
		return answer;
	};
	const head = await (await had('head.json')).json<Head>();
	const files = head.files
		.map((file) => file.name)
		.filter((name) => name.startsWith('events/'))
		.sort();

	let prev = GENESIS;
	let checked = 0;
	let events = 0;
	for (const file of files) {
		const { body } = await had(file);
		if (!body) throw new Error(`${file}: empty`);
		for await (const lines of linesOf(body)) {
			for (let i = 0; i < lines.length; i += AT_ONCE) {
				const some = lines.slice(i, i + AT_ONCE).map((line) => JSON.parse(line) as LogEvent);
				const hashes = await Promise.all(some.map((e) => eventHash(hashFields(e))));
				signal?.throwIfAborted();
				for (const [n, e] of some.entries()) {
					const last = e.id === head.event;
					if (e.prev !== prev || hashes[n] !== e.hash || (last && e.hash !== head.hash))
						return { broken: e.id, events };
					prev = e.hash;
					checked = e.id;
					events++;
				}
				onprogress?.(checked, head.event);
			}
		}
	}
	// The files are published one by one: some may be older than the head that names them.
	if (checked < head.event) throw new Error(`the files end at ${checked}, not ${head.event}`);
	return { broken: null, events };
}
