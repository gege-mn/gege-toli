import { spawn, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { toScript } from '@gege-mn/mongol-bichig';
import { expect, test, type Locator, type Page, type Request } from '@playwright/test';
import { settled } from '../testing/settle.ts';

// Every form of the site, sent: what came of it is in the window and focused, the
// first wrong field where it was refused; done, the form is empty or gone; and a
// second press at once sends nothing more. In all three languages, on a phone and
// on a desktop.
//
// What is sent here changes words and people for good, so it is sent to a server of
// this file's own, on a copy of the local database that is thrown away after.

const SIZES = [
	{ width: 390, height: 844 },
	{ width: 1440, height: 900 }
];
const LANGUAGES = [
	{ id: 'bichig', prefix: '' },
	{ id: 'mn', prefix: '/mn' },
	{ id: 'en', prefix: '/en' }
];

const STATE = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
let dir = '';
let server: ChildProcess | undefined;
let site = '';
let db: DatabaseSync;

const freePort = () =>
	new Promise<number>((resolve, reject) => {
		const probe = createServer();
		probe.once('error', reject);
		probe.listen(0, () => {
			const { port } = probe.address() as { port: number };
			probe.close(() => resolve(port));
		});
	});

test.describe.configure({ mode: 'parallel', timeout: 60_000 });

test.beforeAll(async () => {
	test.setTimeout(120_000);
	const file = readdirSync(STATE).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
	if (!file) throw new Error('no local database: run pnpm run db:reset');
	dir = mkdtempSync(join(tmpdir(), 'toli-submit-'));
	const into = join(dir, 'v3/d1/miniflare-D1DatabaseObject');
	mkdirSync(into, { recursive: true });
	const source = new DatabaseSync(join(STATE, file));
	source.exec('PRAGMA busy_timeout = 20000');
	source.prepare('VACUUM INTO ?').run(join(into, file));
	source.close();

	const port = await freePort();
	site = `http://localhost:${port}`;
	server = spawn(
		'pnpm',
		[
			...['wrangler', 'dev', '--port', String(port), '--inspector-port', String(await freePort())],
			'--infer-origin-from-routes=false',
			...['--persist-to', dir, '--var', `ORIGIN:${site}`]
		],
		{ stdio: ['ignore', 'pipe', 'pipe'], detached: true }
	);
	let said = '';
	for (const out of [server.stdout, server.stderr]) out!.on('data', (text) => (said += text));
	await expect
		.poll(
			() =>
				fetch(`${site}/en/about`).then(
					(r) => r.status,
					() => 0
				),
			{ timeout: 90_000 }
		)
		.toBe(200)
		.catch((e: Error) => {
			throw new Error(`${e.message}\n${said}`);
		});
	db = new DatabaseSync(join(into, file));
	db.exec('PRAGMA busy_timeout = 20000');
});

test.afterAll(() => {
	db?.close();
	if (server?.pid && server.exitCode === null) process.kill(-server.pid);
	if (dir) rmSync(dir, { recursive: true, force: true });
});

// ---------- people, words and suggestions of a test's own ----------

const NAME = JSON.stringify({
	bichig: { given: 'ᠲᠡᠰᠲ', family: 'ᠪᠣᠷᠵᠢᠭᠢᠨ' },
	cyrillic: { given: 'Тест', family: 'Боржигин' },
	latin: { given: 'Test', family: 'Borjigin' }
});

type Role = 'contributor' | 'reviewer' | 'editor';
type Person = { id: number; token: string };

function person(role: Role, { setUp = true, fresh = role === 'editor' } = {}): Person {
	const now = new Date().toISOString();
	const { lastInsertRowid } = db
		.prepare(
			`INSERT INTO users (email, role, name, display, terms_at, created_at)
			 VALUES (?, ?, ?, 'named', ?, ?)`
		)
		.run(
			`${randomBytes(8).toString('hex')}@example.test`,
			role,
			setUp ? NAME : null,
			setUp ? now : null,
			now
		);
	const id = Number(lastInsertRowid);
	const token = randomBytes(32).toString('base64url');
	db.prepare(
		`INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at, passkey_at)
		 VALUES (?, ?, ?, ?, ?, ?)`
	).run(
		createHash('sha256').update(token).digest('hex'),
		id,
		now,
		new Date(Date.now() + 86_400_000).toISOString(),
		now,
		fresh ? now : null
	);
	return { id, token };
}

function passkey(of: Person) {
	const now = new Date().toISOString();
	db.prepare(
		`INSERT INTO passkeys (id, user_id, public_key, counter, name, created_at)
		 VALUES (?, ?, 'AAAA', 0, 'Phone', ?)`
	).run(randomBytes(16).toString('base64url'), of.id, now);
}

type Row = { id: number; doc: string; version: number };
const used = new Set<number>();

/** A word nothing else here has changed, with this many Cyrillic spellings. */
function word(spellings = 1, status = 'unchecked'): Row {
	const rows = db
		.prepare(
			`SELECT id, doc, version FROM words
			 WHERE json_extract(doc, '$.status') = ? AND json_array_length(doc, '$.cyrillic') = ?
			   AND json_extract(doc, '$.kind') = 'word'
			 ORDER BY id LIMIT 400`
		)
		.all(status, spellings) as Row[];
	const row = rows.find((r) => !used.has(r.id))!;
	used.add(row.id);
	return row;
}

function suggestion(
	by: Person,
	{ state = 'open', decidedBy }: { state?: string; decidedBy?: Person } = {}
) {
	const row = word();
	const proposal = JSON.parse(row.doc) as Record<string, unknown> & { cyrillic: string[] };
	for (const key of ['id', 'status', 'reviews']) delete proposal[key];
	proposal.cyrillic = [...proposal.cyrillic, 'туршилт'];
	const now = new Date().toISOString();
	const { lastInsertRowid } = db
		.prepare(
			`INSERT INTO suggestions (word_id, kind, actor, base_version, proposal, evidence, comment,
			   state, decided_by, decided_at, verdict, created_at, updated_at)
			 VALUES (?, 'edit', ?, ?, ?, 'Толь бичиг', NULL, ?, ?, ?, ?, ?, ?)`
		)
		.run(
			row.id,
			by.id,
			row.version,
			JSON.stringify(proposal),
			state,
			decidedBy?.id ?? null,
			decidedBy ? now : null,
			decidedBy ? 'checked' : null,
			now,
			now
		);
	return Number(lastInsertRowid);
}

function comment(on: number, by: Person) {
	const now = new Date().toISOString();
	const { lastInsertRowid } = db
		.prepare('INSERT INTO comments (suggestion_id, actor, body, created_at) VALUES (?, ?, ?, ?)')
		.run(on, by.id, 'Би ингэж бичнэ.', now);
	return Number(lastInsertRowid);
}

/** The words somebody has confirmed. */
const confirmedBy = (who: Person) =>
	(
		db.prepare('SELECT word_id AS id FROM reviews WHERE actor = ?').all(who.id) as { id: number }[]
	).map(({ id }) => id);

// ---------- sending ----------

/** Presses twice at once, and expects it sent once; `/new` also checks as one types. */
async function press(page: Page, button: Locator): Promise<void> {
	let posts = 0;
	const count = (request: Request) => {
		if (request.method() !== 'POST' || request.url().endsWith('?/check')) return;
		if (request.isNavigationRequest() || request.headers()['x-sveltekit-action']) posts++;
	};
	page.on('request', count);
	await button.scrollIntoViewIfNeeded();
	const answered = page.waitForResponse(
		(r) => r.request().method() === 'POST' && !r.url().endsWith('?/check')
	);
	// Two presses in one go, as a finger that bounces makes them.
	await button.evaluate((b: HTMLElement) => {
		b.click();
		b.click();
	});
	await answered;
	await page.waitForLoadState();
	await settled(page);
	page.off('request', count);
	expect(posts, 'how many times it was sent').toBe(1);
}

/** Presses where the page itself is to refuse, sending nothing. */
async function refused(button: Locator): Promise<void> {
	await button.scrollIntoViewIfNeeded();
	await button.click();
}

/** Opens the fold that something waits under, as a person does. */
const unfold = (page: Page, what: string) =>
	page.locator(`main details:not([open]):has(${what}) > summary`).click();

/** The element is in the window with nothing over it, and focus is in it. */
async function lands(page: Page, on: Locator): Promise<void> {
	await expect(on.first()).toBeVisible();
	await expect
		.poll(
			() =>
				on.first().evaluate((element) => {
					const r = element.getBoundingClientRect();
					const canvas = document.querySelector('.canvas');
					const margin = canvas ? parseFloat(getComputedStyle(canvas).scrollPaddingLeft) : 0;
					const rail = document.querySelector('.rail')?.getBoundingClientRect().right ?? 0;
					const found: string[] = [];
					if (!element.contains(document.activeElement))
						found.push(`focus is on ${document.activeElement?.outerHTML.slice(0, 200)}`);
					// What is larger than the window is seen from its start, clear of the rail.
					const whole = r.width < innerWidth - margin && r.height < innerHeight * 0.75;
					const inside =
						r.left >= rail - 1 &&
						r.top >= -1 &&
						(whole
							? r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
							: r.left < innerWidth / 2 && r.top < innerHeight / 2);
					if (!inside)
						found.push(
							`at ${[r.left, r.top, r.right, r.bottom].map(Math.round).join(',')} in ${innerWidth}x${innerHeight}`
						);
					else
						for (const [x, y] of [
							[r.left + 6, r.top + 6],
							...(whole ? [[r.right - 6, r.bottom - 6]] : [])
						]) {
							const top = document.elementFromPoint(x, y);
							if (!top || !(element.contains(top) || top.contains(element)))
								found.push(`under ${top?.outerHTML.slice(0, 80)}`);
						}
					return found.join('; ');
				}),
			{ timeout: 5000 }
		)
		.toBe('');
}

const success = (page: Page) => page.locator('main .notice.success');
const error = (page: Page) => page.locator('main .notice.error');

type Ctx = {
	page: Page;
	open: (path: string, as?: Person) => Promise<void>;
};

async function typeBichig(page: Page, roman: string, nth = 0) {
	const input = page.locator('main .script-input input.roman').nth(nth);
	await input.fill(roman);
	await input.blur();
}

const FORMS: { id: string; run: (c: Ctx) => Promise<void> }[] = [
	{
		id: 'a new entry, refused empty, then sent',
		run: async ({ page, open }) => {
			await open('/new', person('contributor'));
			const send = page.locator('main form:has([name="evidence"]) button[type="submit"]').last();
			await press(page, send);
			await lands(page, page.locator('main input[name="cyrillic"]').first());
			// All that is wrong is said at once, so one refusal is enough.
			expect(await page.locator('main [id$="-error"]').count()).toBeGreaterThan(1);
			await expect(page.locator('main [id$="-error"]').first()).toBeInViewport({ ratio: 0.9 });
			await page.locator('main input[name="cyrillic"]').first().fill('туршилтхан');
			await typeBichig(page, 'mongγuluγčinar');
			const evidence = page.locator('main textarea[name="evidence"]');
			await evidence.fill('Толь бичиг');
			const kind = page.locator('main select[name="kind"]');
			if (await kind.count()) await kind.selectOption('word');
			else
				await page
					.locator('main input[name="kind"]')
					.first()
					.evaluate((e: HTMLElement) => e.click());
			await press(page, send);
			await expect(page).toHaveURL(/\/suggestions\/\d+\?done=/);
			await lands(page, success(page));
		}
	},
	{
		id: 'an edit, refused unchanged, then sent',
		run: async ({ page, open }) => {
			await open(`/w/${word().id}/suggest`, person('contributor'));
			await page.locator('main textarea[name="evidence"]').fill('Толь бичиг');
			const send = page.locator('main form:has([name="evidence"]) button[type="submit"]').last();
			await press(page, send);
			await lands(page, error(page));
			await page.locator('main input[name="cyrillic"]').first().fill('туршилтхан');
			await press(page, send);
			await expect(page).toHaveURL(/\/suggestions\/\d+\?done=/);
			await lands(page, success(page));
		}
	},
	{
		id: 'a split, refused, then done',
		run: async ({ page, open }) => {
			await open(`/w/${word(2).id}/split`, person('editor'));
			const form = page.locator('main form[action="?/split"]');
			await form.locator('textarea[name="reason"]').fill('Хоёр үг');
			await form.locator('input[name="confirm"]').evaluate((e: HTMLElement) => e.click());
			const go = form.locator('button[type="submit"]').last();
			await press(page, go);
			await lands(page, form.locator('.field:has(input[name="move"])').first());
			await form
				.locator('input[name="move"]')
				.last()
				.evaluate((e: HTMLElement) => e.click());
			await press(page, go);
			await expect(page).toHaveURL(/done=split/);
			await lands(page, success(page));
			await expect(form).toHaveCount(0);
		}
	},
	{
		id: 'an entry confirmed on its page, and no other brought up after it',
		run: async ({ page, open }) => {
			const me = person('editor');
			const { id } = word();
			await open(`/w/${id}`, me);
			const form = page.locator('main form[action$="/confirm"]');
			await press(page, form.locator('button[type="submit"]'));
			await expect(page).toHaveURL(new RegExp(`/w/${id}$`));
			await lands(page, page.locator('main #trust'));
			await expect(form).toHaveCount(0);
			await expect(page.locator('main a[href*="/review"]')).toHaveCount(0);
			// Nothing there takes another press.
			await page.keyboard.press('Enter');
			await settled(page);
			await expect(page).toHaveURL(new RegExp(`/w/${id}$`));
			expect(confirmedBy(me)).toEqual([id]);
		}
	},
	{
		id: 'an entry of the queue confirmed, the next only once it is asked for, and one put right',
		run: async ({ page, open }) => {
			const me = person('editor');
			const from = word();
			await open(`/review?tab=unchecked&at=${from.id}`, me);
			const shown = page.locator('main .quick h2');
			/** Another word stands there at once, and the page is at it once it is answered. */
			const next = async (go: () => Promise<void>) => {
				const [was, at] = [await shown.innerText(), page.url()];
				await go();
				await expect(shown).not.toHaveText(was);
				await expect(page).not.toHaveURL(at);
				await settled(page);
				await expect(shown).toBeInViewport({ ratio: 1 });
			};
			// However often it is pressed, it is said of the word that stands there, which stays.
			const first = await shown.innerText();
			await press(page, page.locator('main .quick form button'));
			await page.keyboard.press('Enter');
			await page.keyboard.press('Enter');
			await expect(page.locator('main .quick .settled')).toBeInViewport({ ratio: 1 });
			await expect(page.locator('main .quick form')).toHaveCount(0);
			await settled(page);
			await expect(shown).toHaveText(first);
			expect(confirmedBy(me)).toEqual([from.id]);
			// The next one comes when it is asked for, and waits for a press of its own.
			await next(() => page.keyboard.press('ArrowRight'));
			await expect(page.locator('main .quick form')).toHaveCount(1);
			expect(confirmedBy(me)).toHaveLength(1);
			await page.keyboard.press('Enter');
			await expect.poll(() => confirmedBy(me).length).toBe(2);
			await settled(page);
			await next(() => page.keyboard.press('ArrowRight'));
			expect(confirmedBy(me)).toHaveLength(2);

			await page.keyboard.press('Delete');
			await expect(page).toHaveURL(/\/admin\/entry\/\d+\?redirectTo=/);
			await settled(page);
			const edit = page.locator('main form[action^="?/edit"]');
			// Right of any kind of entry the queue comes to: a pair is several words, a form is one.
			await edit.locator('[name="cyrillic"]').first().fill('туршилт-үг');
			await edit.locator('[name="reason"]').fill('Засвар');
			await press(page, edit.locator('button[type="submit"]').last());
			await expect(page).toHaveURL(/\/review\?tab=unchecked&at=\d+/);
			await expect(page.locator('main .quick')).toContainText('туршилт-үг');
			expect(confirmedBy(me)).toHaveLength(2);
		}
	},
	{
		id: 'an entry confirmed in another tab meanwhile: refused, it stays, and no other comes up',
		run: async ({ page, open }) => {
			const me = person('editor');
			const form = page.locator('main form[action$="/confirm"]');
			const elsewhere = async () => {
				const other = await page.context().newPage();
				await other.goto(page.url());
				await settled(other);
				await press(other, other.locator('main form[action$="/confirm"] button[type="submit"]'));
				await other.close();
			};
			const { id } = word();
			await open(`/w/${id}`, me);
			await elsewhere();
			await press(page, form.locator('button[type="submit"]'));
			await expect(error(page)).toBeInViewport({ ratio: 1 });
			await expect(form).toHaveCount(0);

			const from = word();
			await open(`/review?tab=unchecked&at=${from.id}`, me);
			const shown = await page.locator('main .quick h2').innerText();
			await elsewhere();
			await press(page, form.locator('button[type="submit"]'));
			await expect(page.locator('main .quick .notice.error')).toBeInViewport({ ratio: 1 });
			await expect(page.locator('main .quick .settled')).toBeInViewport({ ratio: 1 });
			await expect(form).toHaveCount(0);
			await page.keyboard.press('Enter');
			await settled(page);
			await expect(page.locator('main .quick h2')).toHaveText(shown);
			expect(confirmedBy(me).toSorted((a, b) => a - b)).toEqual(
				[id, from.id].toSorted((a, b) => a - b)
			);
		}
	},
	{
		id: 'accepting, refused unticked, then done',
		run: async ({ page, open }) => {
			await open(`/suggestions/${suggestion(person('contributor'))}`, person('editor'));
			const decide = page.locator('main form[action$="/accept"]');
			const accept = decide.locator('button[type="submit"]');
			await refused(accept);
			await lands(page, decide.locator('.checkbox:has(input[name="confirm"])'));
			await decide.locator('input[name="confirm"]').evaluate((e: HTMLElement) => e.click());
			await press(page, accept);
			await expect(page).toHaveURL(/done=accepted/);
			await lands(page, success(page));
			await expect(decide).toHaveCount(0);
		}
	},
	{
		id: 'rejecting, refused without a reason, then done',
		run: async ({ page, open }) => {
			await open(`/suggestions/${suggestion(person('contributor'))}`, person('editor'));
			const decide = page.locator('main form[action$="/reject"]');
			await unfold(page, 'form[action$="/reject"]');
			const reject = decide.locator('button[type="submit"]');
			await press(page, reject);
			await lands(page, decide.locator('.field:has([name="code"])'));
			await expect(decide.locator('[id$="-error"]')).toHaveCount(2);
			await decide.locator('input[name="confirm"]').evaluate((e: HTMLElement) => e.click());
			const code = decide.locator('select[name="code"]');
			if (await code.count()) await code.selectOption({ index: 1 });
			else
				await decide
					.locator('input[name="code"]')
					.nth(1)
					.evaluate((e: HTMLElement) => e.click());
			await press(page, reject);
			await expect(page).toHaveURL(/done=rejected/);
			await lands(page, success(page));
			await expect(decide).toHaveCount(0);
		}
	},
	{
		id: 'proposing and withdrawing one’s own',
		run: async ({ page, open }) => {
			const author = person('contributor');
			const n = suggestion(author);
			await open(`/suggestions/${n}`, author);
			const withdraw = page.locator('main form[action$="/withdraw"]');
			await unfold(page, 'form[action$="/withdraw"]');
			await refused(withdraw.locator('button[type="submit"]'));
			await lands(page, withdraw.locator('.checkbox'));
			await withdraw.locator('input[name="confirm"]').evaluate((e: HTMLElement) => e.click());
			await press(page, withdraw.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=withdrawn/);
			await lands(page, success(page));
			await expect(withdraw).toHaveCount(0);

			await open(`/suggestions/${suggestion(person('contributor'))}`, person('reviewer'));
			const decide = page.locator('main form[action$="/propose"]');
			await decide.locator('input[name="confirm"]').evaluate((e: HTMLElement) => e.click());
			await press(page, decide.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=proposed/);
			await lands(page, success(page));
		}
	},
	{
		id: 'agreeing to another editor’s acceptance',
		run: async ({ page, open }) => {
			const first = person('editor');
			const n = suggestion(person('contributor'), { state: 'pending', decidedBy: first });
			await open(`/suggestions/${n}`, person('editor'));
			const decide = page.locator('main form[action$="/agree"]');
			await decide.locator('input[name="confirm"]').evaluate((e: HTMLElement) => e.click());
			await press(page, decide.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=accepted/);
			await lands(page, success(page));
		}
	},
	{
		id: 'a comment and a vote',
		run: async ({ page, open }) => {
			const n = suggestion(person('contributor'));
			comment(n, person('contributor'));
			await open(`/suggestions/${n}`, person('contributor'));
			const form = page.locator('main form[action$="/comment"]');
			await refused(form.locator('button[type="submit"]'));
			await lands(page, form.locator('.field'));
			await form.locator('textarea').fill('Энэ зөв.');
			await press(page, form.locator('button[type="submit"]'));
			await lands(page, page.locator('main .thread > li').last());
			await expect(page.locator('main .thread > li')).toHaveCount(2);
			await expect(form.locator('textarea')).toHaveValue('');

			const vote = page.locator('main form[action$="/vote"] button').first();
			await press(page, vote);
			await expect(vote).toHaveAttribute('aria-pressed', 'true');
			await lands(page, vote);
		}
	},
	{
		id: 'hiding a comment, and showing it again',
		run: async ({ page, open }) => {
			const n = suggestion(person('contributor'));
			for (let i = 0; i < 3; i++) comment(n, person('contributor'));
			await open(`/suggestions/${n}`, person('reviewer'));
			const item = page.locator('main .thread > li').nth(1);
			await item.locator('summary').click();
			await refused(item.locator('button[type="submit"]'));
			await lands(page, item.locator('.field'));
			await item.locator('input[name="reason"]').fill('Зар');
			await press(page, item.locator('button[type="submit"]'));
			await expect(item.locator('input[name="hidden"]')).toHaveValue('0');
			await lands(page, item);
			await press(page, item.locator('button[type="submit"]'));
			await expect(item.locator('input[name="hidden"]')).toHaveValue('1');
			await lands(page, item);
		}
	},
	{
		id: 'the name and how it is shown',
		run: async ({ page, open }) => {
			await open('/account', person('contributor'));
			await unfold(page, 'form[action="?/name"]');
			const edit = page.locator('main form[action="?/name"]');
			const family = edit.locator('input[name="cyrillic.family"]');
			const bichig = (part: string) => edit.locator(`input[name="bichig.${part}"]`);
			await family.fill('');
			await press(page, edit.locator('button[type="submit"]').last());
			await lands(page, edit.locator('.field:has([aria-invalid="true"])'));
			await family.fill('Боржигид');
			// The bichig stored with the old spelling gives way, after a refusal too.
			await expect(bichig('family')).toHaveValue(/^(?!ᠪᠣᠷᠵᠢᠭᠢᠨ$)./);
			await press(page, edit.locator('button[type="submit"]').last());
			await lands(page, success(page));
			await expect(edit).toBeHidden();

			await unfold(page, 'form[action="?/name"]');
			const latin = (part: string) => edit.locator(`input[name="latin.${part}"]`);
			await edit.locator('input[name="cyrillic.father"]').fill('Дорж');
			await expect(bichig('father')).toHaveValue(/./);
			await press(page, edit.locator('button[type="submit"]').last());
			await lands(page, edit.locator('.field:has(input[name="latin.father"])'));
			await latin('father').fill('Dorj');
			// A part is taken out by emptying its Cyrillic: its bichig goes with it, and its Latin is
			// left to be emptied.
			await family.fill('');
			await expect(bichig('family')).toHaveValue('');
			await expect(family).not.toHaveAttribute('aria-invalid', 'true');
			await expect(latin('family')).toHaveAttribute('aria-invalid', 'true');
			await latin('family').fill('');
			await expect(edit.locator('[aria-invalid="true"]')).toHaveCount(0);
			await press(page, edit.locator('button[type="submit"]').last());
			await lands(page, success(page));

			const display = page.locator('main form[action="?/display"]');
			await display
				.locator('input[name="display"]')
				.last()
				.evaluate((e: HTMLElement) => e.click());
			await press(page, display.locator('button[type="submit"]'));
			await lands(page, success(page));
			await expect(display.locator('input[name="display"]').last()).toBeChecked();
		}
	},
	{
		id: 'a checked name, changed with proof once another editor accepts it',
		run: async ({ page, open }) => {
			const me = person('editor');
			const name = {
				bichig: { given: toScript('batu'), father: toScript('dorji') },
				cyrillic: { given: 'Бат', father: 'Дорж' }
			};
			db.prepare('UPDATE users SET name = ? WHERE id = ?').run(JSON.stringify(name), me.id);
			await open('/account', me);
			const edit = page.locator('main form[action="?/name"]');
			const send = edit.locator('button[type="submit"]').last();
			const back = page.locator('main form[action="?/withdrawName"]');
			const document = edit.locator('input[name="proof"]');
			const field = edit.locator('.field:has(input[name="proof"])');
			const pdf = { name: 'id.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') };
			const rename = async () => {
				await unfold(page, 'form[action="?/name"]');
				// The bichig was the dictionary's for the old name, so it is that of the new one now.
				await edit.locator('input[name="cyrillic.given"]').fill('Болд');
				await expect(edit.locator('input[name="bichig.given"]')).toHaveValue(toScript('bolud'));
			};
			await rename();
			// Checked while the page was open, which asks for the document once it knows.
			db.prepare("UPDATE users SET verified = '{}' WHERE id = ?").run(me.id);
			await press(page, send);
			await lands(page, field);
			await refused(send);
			await lands(page, field);
			await document.setInputFiles({ ...pdf, name: 'id.txt', mimeType: 'text/plain' });
			await refused(send);
			await lands(page, field);
			// Named as a picture and not one: only the server can tell, and only of that file.
			await document.setInputFiles({
				...pdf,
				name: 'id.png',
				mimeType: 'image/png',
				buffer: Buffer.from('?')
			});
			await expect(document).not.toHaveAttribute('aria-invalid');
			await press(page, send);
			await lands(page, field);
			await expect(document).toHaveAttribute('aria-invalid', 'true');
			await document.setInputFiles(pdf);
			await expect(document).not.toHaveAttribute('aria-invalid');
			await press(page, send);
			await lands(page, success(page));
			await expect(edit).toHaveCount(0);

			await press(page, back.locator('button[type="submit"]'));
			await lands(page, success(page));
			await expect(back).toHaveCount(0);
			await rename();
			await document.setInputFiles(pdf);
			await press(page, send);
			await expect(back).toHaveCount(1);

			await open(`/admin/people/${me.id}`, person('editor'));
			await page.locator('main a[href$="?do=acceptName"]').click();
			const confirm = page.locator('main .confirm');
			await lands(page, confirm);
			await press(page, confirm.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=name-changed/);
			await lands(page, success(page));
			const now = db.prepare('SELECT name FROM users WHERE id = ?').get(me.id) as { name: string };
			expect(JSON.parse(now.name)).toEqual({
				bichig: { ...name.bichig, given: toScript('bolud') },
				cyrillic: { ...name.cyrillic, given: 'Болд' }
			});
		}
	},
	{
		id: 'a passkey renamed and removed',
		run: async ({ page, open }) => {
			const me = person('contributor', { fresh: true });
			passkey(me);
			passkey(me);
			await open('/account', me);
			const keys = page.locator('main li:has(form[action="?/rename"])');
			const key = keys.first();
			await key.locator('details:has(form[action="?/rename"]) > summary').click();
			await key.locator('input[name="name"]').fill('Утас');
			await press(page, key.locator('form[action="?/rename"] button[type="submit"]'));
			await lands(page, success(page));
			await expect(key.locator('details[open]')).toHaveCount(0);
			await key.locator('details:has(form[action="?/remove"]) > summary').click();
			await press(page, key.locator('form[action="?/remove"] button[type="submit"]'));
			await lands(page, success(page));
			await expect(keys).toHaveCount(1);
		}
	},
	{
		id: 'a passkey added',
		run: async ({ page, open }) => {
			const cdp = await page.context().newCDPSession(page);
			await cdp.send('WebAuthn.enable');
			await cdp.send('WebAuthn.addVirtualAuthenticator', {
				options: {
					protocol: 'ctap2',
					transport: 'internal',
					hasResidentKey: true,
					hasUserVerification: true,
					isUserVerified: true,
					automaticPresenceSimulation: true
				}
			});
			await open('/account', person('contributor', { fresh: true }));
			await unfold(page, 'input[name="passkey-name"]');
			await page.locator('main form:has(input[name="passkey-name"]) button[type="submit"]').click();
			await expect(page.locator('main li:has(form[action="?/rename"])')).toHaveCount(1);
			await settled(page);
			await lands(page, success(page));
		}
	},
	{
		id: 'deleting the account',
		run: async ({ page, open }) => {
			await open('/account', person('contributor'));
			await unfold(page, 'form[action="?/delete"]');
			const leave = page.locator('main form[action="?/delete"]');
			await press(page, leave.locator('button[type="submit"]'));
			await lands(page, leave.locator('.checkbox'));
			await leave.locator('input[name="sure"]').evaluate((e: HTMLElement) => e.click());
			await press(page, leave.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/\/signin\?deleted/);
			await lands(page, success(page));
		}
	},
	{
		id: 'setting up',
		run: async ({ page, open }) => {
			await open('/account/setup', person('contributor', { setUp: false }));
			const form = page.locator('main form.setup');
			const save = form.locator('button[type="submit"]').last();
			const bichig = (part: string) => form.locator(`input[name="bichig.${part}"]`);
			await press(page, save);
			await lands(page, form.locator('.field:has(input[name="cyrillic.given"])'));
			// One types the Cyrillic, and the dictionary has the bichig, so nothing is wrong any more.
			await form.locator('input[name="cyrillic.given"]').fill('Бат');
			await expect(bichig('given')).toHaveValue(toScript('batu'));
			// As a phone may leave it, which the server gives back mended.
			await form.locator('input[name="cyrillic.father"]').fill('дорж ');
			await expect(bichig('father')).toHaveValue(/./);
			await expect(form.locator('.name :is([data-wrong], [aria-invalid="true"])')).toHaveCount(0);
			// Refused for the terms alone, the name stays as it stood.
			await press(page, save);
			await lands(page, form.locator('.checkbox:has(input[name="terms"])'));
			await page.waitForTimeout(600);
			await expect(bichig('given')).toHaveValue(toScript('batu'));
			await expect(bichig('father')).toHaveValue(/./);
			await form.locator('input[name="terms"]').evaluate((e: HTMLElement) => e.click());
			await press(page, save);
			await expect(page).not.toHaveURL(/setup/);
			// Home, whose heading is there for those who listen.
			await expect(page.locator('main h1').first()).toBeFocused();
		}
	},
	{
		id: 'setting up faster than the dictionary answers',
		run: async ({ page, open }) => {
			await open('/account/setup', person('contributor', { setUp: false }));
			const form = page.locator('main form.setup');
			const save = form.locator('button[type="submit"]').last();
			let answer = () => {};
			const slow = new Promise<void>((resolve) => (answer = resolve));
			await page.route('**/api/suggest?*', async (route) => {
				await slow;
				await route.continue().catch(() => {});
			});
			await form.locator('input[name="cyrillic.given"]').fill('Бат');
			await form.locator('input[name="cyrillic.father"]').fill('Дорж');
			await form.locator('input[name="terms"]').evaluate((e: HTMLElement) => e.click());
			await press(page, save);
			// Nobody is taken in under a spelling they have not seen.
			await lands(page, form.locator('.stands[data-wrong] .word').first());
			answer();
			await expect(form.locator('input[name="bichig.given"]')).toHaveValue(toScript('batu'));
			await expect(form.locator('.stands[data-wrong]')).toHaveCount(0);
			// Another name in its place is not sent with the bichig of the one before it.
			await page.unroute('**/api/suggest?*');
			let late = () => {};
			const later = new Promise<void>((resolve) => (late = resolve));
			await page.route('**/api/suggest?*', async (route) => {
				await later;
				await route.continue().catch(() => {});
			});
			await form.locator('input[name="cyrillic.given"]').fill('Болд');
			await press(page, save);
			await lands(page, form.locator('.stands[data-wrong] .word').first());
			late();
			await expect(form.locator('input[name="bichig.given"]')).toHaveValue(toScript('bolud'));
			await expect(form.locator('.stands[data-wrong]')).toHaveCount(0);
			await press(page, save);
			await expect(page).not.toHaveURL(/setup/);
		}
	},
	{
		id: 'a name written in bichig by hand, which stays',
		run: async ({ page, open }) => {
			await open('/account/setup', person('contributor', { setUp: false }));
			const form = page.locator('main form.setup');
			const given = form.locator('input[name="bichig.given"]');
			await form.locator('.stands .word').first().click();
			const roman = page.locator('dialog[open] .script-input input.roman');
			await roman.fill('test');
			await roman.press('Enter');
			await expect(page.locator('dialog[open]')).toHaveCount(0);
			await expect(given).toHaveValue(toScript('test'));
			// What is typed after asks the dictionary, and changes nothing one wrote.
			const asked = page.waitForResponse((r) => r.url().includes('/api/suggest'));
			await form.locator('input[name="cyrillic.given"]').fill('Бат');
			await asked;
			await expect(form.locator('.others button').first()).toBeVisible();
			await expect(given).toHaveValue(toScript('test'));
		}
	},
	{
		id: 'sign in, refused',
		run: async ({ page, open }) => {
			await open('/signin');
			const form = page.locator('main form');
			await page.locator('input[name="email"]').fill('бат');
			await refused(form.locator('button[type="submit"]'));
			await lands(page, page.locator('main .field:has(input[name="email"])'));
		}
	},
	{
		id: 'blocking a person and changing a role',
		run: async ({ page, open }) => {
			const who = person('contributor');
			const me = person('editor');
			await open(`/admin/people/${who.id}`, me);
			await page.locator('main a[href$="?do=block"]').click();
			const confirm = page.locator('main .confirm');
			await lands(page, confirm);
			await refused(confirm.locator('button[type="submit"]'));
			await lands(page, confirm.locator('.field'));
			await confirm.locator('textarea').fill('Зар');
			await press(page, confirm.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=blocked/);
			await lands(page, success(page));
			await expect(confirm).toHaveCount(0);

			const reader = person('contributor');
			await open(`/admin/people/${reader.id}`, me);
			await page.locator('main a[href$="?do=verify"]').click();
			await lands(page, confirm);
			await press(page, confirm.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=verified/);
			await lands(page, success(page));

			const reviewer = person('reviewer');
			await open(`/admin/people/${reviewer.id}`, me);
			await page.locator('main a[href$="?do=demote"]').click();
			await lands(page, confirm);
			await confirm.locator('textarea').fill('Өөрөө хүссэн');
			await press(page, confirm.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=demoted/);
			await lands(page, success(page));
		}
	},
	{
		id: 'an entry edited and rejected by an editor',
		run: async ({ page, open }) => {
			await open(`/admin/entry/${word().id}`, person('editor'));
			const edit = page.locator('main form[action="?/edit"]');
			const save = edit.locator('button[type="submit"]').last();
			await edit.locator('[name="cyrillic"]').first().fill('туршилт');
			await press(page, save);
			await lands(page, edit.locator('.field:has([name="reason"])'));
			await edit.locator('[name="reason"]').fill('Засвар');
			await press(page, save);
			await expect(page).toHaveURL(/done=/);
			await lands(page, success(page));
			await expect(edit.locator('[name="reason"]')).toHaveValue('');

			const confirm = page.locator('main form[action="?/confirm"]');
			await press(page, confirm.locator('button[type="submit"]'));
			await lands(page, success(page));
			await expect(confirm).toHaveCount(0);

			await open(`/admin/entry/${word().id}`, person('editor'));
			await unfold(page, 'form[action="?/reject"]');
			const reject = page.locator('main form[action="?/reject"]');
			await reject.locator('textarea').fill('Буруу');
			await press(page, reject.locator('button[type="submit"]'));
			await lands(page, success(page));
		}
	},
	{
		id: 'an entry changed by another editor meanwhile, and one that needs a second',
		run: async ({ page, open }) => {
			const one = word();
			const mine = `/admin/entry/${one.id}`;
			await open(mine, person('editor'));
			const edit = page.locator('main form[action="?/edit"]');
			const save = edit.locator('button[type="submit"]').last();
			const first = edit.locator('[name="cyrillic"]').first();
			await first.fill('туршилт-үг');
			await edit.locator('[name="reason"]').fill('Засвар');
			db.prepare('UPDATE words SET version = version + 1 WHERE id = ?').run(one.id);
			await press(page, save);
			await expect(page.locator('main [data-result="error"]').first()).toBeVisible();
			// What was typed is still there, and goes when it is sent once more.
			await expect(first).toHaveValue('туршилт-үг');
			await expect(edit.locator('[name="reason"]')).toHaveValue('Засвар');
			await press(page, save);
			await expect(page).toHaveURL(/done=applied/);

			await press(page, page.locator('main form[action="?/confirm"] button[type="submit"]'));
			await lands(page, success(page));

			// Another editor's change to it waits for a second; the form is then as the entry stands.
			await open(mine, person('editor'));
			await first.fill('туршилт-үгс');
			await edit.locator('[name="reason"]').fill('Засвар');
			await press(page, save);
			await expect(page).toHaveURL(/done=pending/);
			await lands(page, success(page));
			await expect(first).toHaveValue('туршилт-үг');
			await expect(edit.locator('[name="reason"]')).toHaveValue('');
		}
	},
	{
		id: 'a rollback run',
		run: async ({ page, open }) => {
			const author = person('editor');
			await open(`/admin/entry/${word().id}`, author);
			const edit = page.locator('main form[action="?/edit"]');
			await edit.locator('[name="cyrillic"]').first().fill('туршилт');
			await edit.locator('[name="reason"]').fill('Засвар');
			await press(page, edit.locator('button[type="submit"]').last());
			await lands(page, success(page));

			await open('/admin/rollback', person('editor'));
			const ask = page.locator('main form.ask');
			await ask.locator('[name="of"]').fill(String(author.id));
			await ask.locator('[name="from"]').fill('2026-01-01T00:00');
			await ask.locator('[name="to"]').fill('2099-01-01T00:00');
			await ask.locator('button[type="submit"]').click();
			await expect(page).toHaveURL(/of=/);
			await lands(page, page.locator('#plan-title'));
			const run = page.locator('main .confirm form');
			await refused(run.locator('button[type="submit"]'));
			await lands(page, run.locator('.field:has([name="reason"])'));
			await run.locator('[name="reason"]').fill('Туршилт');
			await press(page, run.locator('button[type="submit"]'));
			await expect(page).toHaveURL(/done=/);
			await lands(page, success(page));
			await expect(run).toHaveCount(0);
		}
	}
];

for (const language of LANGUAGES)
	for (const size of SIZES)
		test.describe(`${language.id} ${size.width}x${size.height}`, () => {
			test.use({ viewport: size, contextOptions: { reducedMotion: 'reduce' } });
			for (const form of FORMS)
				test(form.id, async ({ page, context }) => {
					await form.run({
						page,
						open: async (path, as) => {
							if (as)
								await context.addCookies([
									{
										name: 'toli-session',
										value: as.token,
										url: site,
										httpOnly: true,
										sameSite: 'Lax'
									}
								]);
							await page.goto(site + language.prefix + path);
							await settled(page);
						}
					});
				});
		});
