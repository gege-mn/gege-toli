import { expect, test, type Page } from '@playwright/test';
import { seed, type Seeded, type Who } from '../testing/seed.ts';
import { settled } from '../testing/settle.ts';

// What a page's edges and narrow places do to what stands at them: the sideways cue
// to a control, a card to its button, a list to a long word, a dialog to what it opens.

const PHONE = { width: 390, height: 844 };
const SMALL = { width: 320, height: 568 };
const LANDSCAPES = [
	{ width: 844, height: 390 },
	{ width: 667, height: 375 }
];
const LANGUAGES = [
	{ id: 'bichig', prefix: '' },
	{ id: 'mn', prefix: '/mn' },
	{ id: 'en', prefix: '/en' }
];

let seeded: Seeded;
test.beforeAll(async () => {
	seeded = await seed();
});

async function open(page: Page, path: string, baseURL: string, who?: Who) {
	if (who)
		await page
			.context()
			.addCookies([{ name: 'toli-session', value: seeded.tokens[who], url: baseURL }]);
	await page.goto(path);
	await settled(page);
}

test.describe('the sideways cue', () => {
	for (const size of [PHONE, SMALL])
		for (const colorScheme of ['light', 'dark'] as const)
			for (const path of ['/search?q=' + encodeURIComponent('жмхщ')])
				test(`leaves a control under it as it is: ${path} ${size.width} ${colorScheme}`, async ({
					page,
					baseURL
				}) => {
					await page.setViewportSize(size);
					await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
					await open(page, path, baseURL!);
					await expect(page.locator('.cue')).toHaveCSS('opacity', '1');
					const zone = (await page.locator('.cue').boundingBox())!;
					const controls = await page
						.locator('main :is(button, .button, .bar, input, .pill, .chip):visible')
						.evaluateAll((all) =>
							all.map((e) => {
								const r = e.getBoundingClientRect();
								return { x: r.left, y: r.top, width: r.width, height: r.height };
							})
						);
					const under = controls
						.map((c) => ({
							x: Math.max(c.x, zone.x),
							y: c.y,
							width: Math.min(c.x + c.width, zone.x + zone.width) - Math.max(c.x, zone.x),
							height: c.height
						}))
						.filter((c) => c.width >= 1 && c.y >= zone.y && c.y + c.height <= zone.y + zone.height);
					// What to try, or the way to add a word, reaches into the cue on a phone.
					expect(under.length).toBeGreaterThan(0);
					const washed = await page.screenshot();
					await page.locator('.cue').evaluate((cue) => (cue.style.visibility = 'hidden'));
					const bare = await page.screenshot();
					// How far apart the two are at most, of 255: a rounded corner is drawn a little
					// otherwise each time.
					const apart = await page.evaluate(
						async ([shots, clips]) => {
							const [a, b] = await Promise.all(
								shots.map(async (base64) => {
									const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
									const bitmap = await createImageBitmap(new Blob([bytes]));
									const pen = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
									pen.drawImage(bitmap, 0, 0);
									return (x: number, y: number, w: number, h: number) =>
										pen.getImageData(x, y, w, h).data;
								})
							);
							return clips.map((c) => {
								const box = [c.x, c.y, Math.max(1, c.width), c.height].map(Math.floor) as [
									number,
									number,
									number,
									number
								];
								const other = b(...box);
								return Math.max(...a(...box).map((value, i) => Math.abs(value - other[i])));
							});
						},
						[[washed.toString('base64'), bare.toString('base64')], under] as const
					);
					for (const distance of apart) expect(distance).toBeLessThan(16);
				});
});

test.describe('suggestions of long words', () => {
	for (const { id, prefix } of LANGUAGES)
		for (const size of [PHONE, SMALL, ...LANDSCAPES])
			test(`each shows its bichig whole: ${id} ${size.width}x${size.height}`, async ({
				page,
				baseURL
			}) => {
				await page.setViewportSize(size);
				await open(page, prefix || '/', baseURL!);
				const field = page.locator('main').getByRole('combobox');
				await field.click();
				await field.fill('халдваргүй');
				await page.getByRole('option').first().waitFor();
				await settled(page);
				const cut = await page.getByRole('option').evaluateAll((options) =>
					options.flatMap((option) => {
						const word = option.querySelector('.bichig');
						const text = option.querySelector('.cyrillic')?.textContent;
						if (!word) return [`${text} has no bichig`];
						const w = word.getBoundingClientRect();
						const o = option.getBoundingClientRect();
						if (parseFloat(getComputedStyle(word).fontSize) < 11) return [`${text} is too small`];
						return w.top < o.top || w.bottom > o.bottom ? [`${text} is cut`] : [];
					})
				);
				expect(cut).toEqual([]);
				const list = (await page.getByRole('listbox').boundingBox())!;
				expect(list.y + list.height).toBeLessThanOrEqual(size.height);
				if (id !== 'bichig') {
					const rows = await page.getByRole('option').first().boundingBox();
					expect(Math.round(list.height / rows!.height)).toBeGreaterThanOrEqual(2);
				}
			});
});

test.describe('the keyboard', () => {
	for (const { id, prefix } of LANGUAGES)
		test(`names its layouts in the page's language: ${id}`, async ({ page, baseURL }) => {
			await page.setViewportSize(PHONE);
			await open(page, prefix || '/', baseURL!);
			await page.locator('main form.search .keys').click();
			const input = page.locator('dialog .script-input');
			await input.locator('.modes .mode').nth(1).click();
			const names = await input
				.locator(id === 'bichig' ? '.layout .mode' : '.layout option')
				.evaluateAll((all) =>
					all.map((e) => (e.querySelector('[aria-hidden]') ?? e).textContent?.trim() ?? '')
				);
			expect(names).toHaveLength(4);
			const own = {
				bichig: /^[\p{Script=Mongolian}\p{Mn}\s]+$/u,
				mn: /^[Ѐ-ӿ\s]+$/,
				en: /^[A-Za-z\s]+$/
			};
			for (const name of names) expect(name).toMatch(own[id as keyof typeof own]);
		});

	for (const size of [PHONE, SMALL])
		test(`opens its details down the dialog, and only down: bichig ${size.width}`, async ({
			page,
			baseURL
		}) => {
			await page.setViewportSize(size);
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await open(page, '/', baseURL!);
			await page.locator('main form.search .keys').click();
			const body = page.locator('dialog .body');
			await body.locator('input.roman').fill('mongγul');
			await body.locator('.more-info > summary').click();
			await settled(page);
			const box = await body.evaluate((e) => [e.scrollWidth, e.clientWidth]);
			expect(box[0]).toBeLessThanOrEqual(box[1]);
			await expect(body.locator('.card')).toBeInViewport({ ratio: 1 });
			await expect(body.locator('.more-info > summary')).toBeInViewport({ ratio: 1 });
		});

	test('shows the whole letter it offers: mn 844x390', async ({ page, baseURL }) => {
		await page.setViewportSize(LANDSCAPES[0]);
		await open(page, '/mn', baseURL!);
		await page.locator('main form.search .keys').click();
		const card = page.locator('dialog .card');
		await card.waitFor();
		await settled(page);
		const c = (await card.boundingBox())!;
		const b = (await page.locator('dialog .body').boundingBox())!;
		expect(c.y + c.height).toBeLessThanOrEqual(b.y + b.height);
	});
});

test.describe('the hint of the search field', () => {
	for (const { id, prefix } of LANGUAGES)
		for (const width of [320, 360, 390])
			test(`is whole: ${id} ${width}`, async ({ page, baseURL }) => {
				await page.setViewportSize({ width, height: 568 });
				await open(page, prefix || '/', baseURL!);
				const over = await page.locator('main input[type="search"]').evaluate((e) => {
					const input = e as HTMLInputElement;
					const style = getComputedStyle(input);
					const pen = document.createElement('canvas').getContext('2d')!;
					pen.font = `${style.fontSize} ${style.fontFamily}`;
					const along = style.writingMode.startsWith('vertical')
						? input.clientHeight
						: input.clientWidth;
					return (
						pen.measureText(input.placeholder).width -
						(along - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd))
					);
				});
				expect(over).toBeLessThanOrEqual(0);
			});
});

test.describe('small rooms', () => {
	for (const { id, prefix } of LANGUAGES)
		test(`the passkey gate holds its button: ${id}`, async ({ page, baseURL }) => {
			await page.setViewportSize(SMALL);
			await open(page, `${prefix}/admin`, baseURL!, 'keyless');
			const gate = (await page.locator('.gate').boundingBox())!;
			const button = (await page.locator('.gate .button').boundingBox())!;
			expect(button.x).toBeGreaterThanOrEqual(gate.x);
			expect(button.x + button.width).toBeLessThanOrEqual(gate.x + gate.width - 8);
		});

	test('a split fits a phone on its side', async ({ page, baseURL }) => {
		await page.setViewportSize(LANDSCAPES[0]);
		await open(page, '/w/24581/split', baseURL!, 'editor');
		const canvas = await page.locator('.canvas').evaluate((e) => [e.scrollHeight, e.clientHeight]);
		expect(canvas[0]).toBeLessThanOrEqual(canvas[1]);
		const inside = await page
			.locator('.both .card')
			.evaluateAll((all) => all.every((e) => e.scrollWidth <= e.clientWidth));
		expect(inside).toBe(true);
	});
});
