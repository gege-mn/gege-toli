import { expect, test } from '@playwright/test';
import { settled } from '../testing/settle.ts';

// Kit pieces measured where the pages use them: the link cards fill their row
// with no empty track, and home's selected mark has its tab over the frame's
// middle and air round the spelling inside the frame.

const ACROSS = [
	{ id: 'mn', prefix: '/mn' },
	{ id: 'en', prefix: '/en' }
] as const;

const SLACK = 1;

for (const language of ACROSS) {
	for (const size of [
		{ width: 1280, height: 800 },
		{ width: 1440, height: 900 }
	]) {
		test.describe(`${language.id} ${size.width}×${size.height}`, () => {
			test.use({ viewport: size });

			for (const path of ['/', '/download']) {
				test(`link cards on ${path} fill their row`, async ({ page }) => {
					await page.goto(language.prefix + (path === '/' ? '' : path));
					const rows = await page.evaluate(() =>
						[...document.querySelectorAll('ul.cards.h, .formats ul')].map((list) => {
							const box = list.getBoundingClientRect();
							const cards = [...list.children].map((c) => c.getBoundingClientRect());
							const top = Math.min(...cards.map((c) => c.top));
							const first = cards.filter((c) => Math.abs(c.top - top) < 1);
							return { right: box.right, end: Math.max(...first.map((c) => c.right)) };
						})
					);
					expect(rows.length, 'a list of cards').toBeGreaterThan(0);
					for (const row of rows) {
						expect(row.right - row.end, 'empty room at the end of the row').toBeLessThanOrEqual(
							SLACK
						);
					}
				});
			}

			test('the selected mark centres its tab and keeps the spelling in its frame', async ({
				page
			}) => {
				await page.goto(language.prefix || '/');
				await settled(page);
				const m = await page.locator('figure.selected').evaluate((figure) => {
					const frame = figure.querySelector('.frame')!.getBoundingClientRect();
					const tag = figure.querySelector('.tag')!.getBoundingClientRect();
					const word = figure.querySelector('.frame .mongol')!.getBoundingClientRect();
					const size = parseFloat(
						getComputedStyle(figure.querySelector('.frame .mongol')!).fontSize
					);
					return { frame, tag, word, size };
				});
				const centre = (r: { left: number; right: number }) => (r.left + r.right) / 2;
				expect(
					Math.abs(centre(m.tag) - centre(m.frame)),
					'tab off the frame’s middle'
				).toBeLessThan(SLACK);
				// The word's own box stands with a tenth of an em or more of air inside the
				// frame on either side.
				expect(m.word.left - m.frame.left).toBeGreaterThanOrEqual(m.size * 0.1);
				expect(m.frame.right - m.word.right).toBeGreaterThanOrEqual(m.size * 0.1);
			});
		});
	}
}

for (const language of ACROSS) {
	test(`a byline's dot stands only between its name and its date, ${language.id}`, async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${language.prefix}/w/3230`);
		await settled(page);
		const byline = page.locator('.byline.signed').first();
		const measured = () =>
			byline.evaluate((e) => {
				const rect = (s: string) => e.querySelector(s)!.getBoundingClientRect();
				return { who: rect('.who'), dot: rect('.dot'), when: rect('.when') };
			});
		// Whether the dot is seen: whether the window looks otherwise without it.
		const seen = async () => {
			const shot = () => page.screenshot({ animations: 'disabled', caret: 'hide' });
			const dot = byline.locator('.dot');
			const withDot = await shot();
			await dot.evaluate((e) => (e.style.visibility = 'hidden'));
			const without = await shot();
			await dot.evaluate((e) => (e.style.visibility = ''));
			return !withDot.equals(without);
		};
		await byline.scrollIntoViewIfNeeded();
		await byline.evaluate((e) => e.scrollIntoView({ block: 'center' }));

		const one = await measured();
		expect(Math.abs(one.who.bottom - one.when.bottom), 'on one line').toBeLessThan(4);
		expect(one.dot.left).toBeGreaterThanOrEqual(one.who.right - 1);
		expect(one.dot.right).toBeLessThanOrEqual(one.when.left + 1);
		expect(await seen(), 'the dot between the two').toBe(true);

		await byline.evaluate((e) => {
			e.style.width = `${e.querySelector('.who')!.getBoundingClientRect().width + 20}px`;
		});
		const two = await measured();
		expect(two.when.top, 'the date on a line of its own').toBeGreaterThanOrEqual(
			two.who.bottom - 1
		);
		expect(Math.abs(two.when.left - two.who.left), 'under the name').toBeLessThan(1);
		expect(await seen(), 'the dot at the start of a line').toBe(false);
	});
}
