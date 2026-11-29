import type { Page } from '@playwright/test';

// `document.fonts.ready` is already resolved where no face has begun to load
// yet, and a page on a slow machine is hydrated after its load event: either
// may still move what is measured, by a few pixels or by a whole column.

/**
 * Waits until a page is hydrated, its faces are in and its layout has stood
 * still, so that what is measured stays where it was measured.
 */
export async function settled(page: Page): Promise<void> {
	// SvelteKit adds it once the page is mounted.
	await page.locator('#svelte-announcer').waitFor({ state: 'attached' });
	await page.evaluate(async () => {
		const STILL = 250;
		const layout = () => {
			const canvas = document.querySelector('.canvas') ?? document.documentElement;
			const last = document.querySelector('footer')?.getBoundingClientRect();
			return [
				document.fonts.status,
				document.querySelectorAll('body *').length,
				canvas.scrollWidth,
				canvas.scrollHeight,
				canvas.scrollLeft,
				canvas.scrollTop,
				last?.left,
				last?.top
			].join(' ');
		};
		const frame = () => new Promise((done) => requestAnimationFrame(done));
		let was = '';
		let since = performance.now();
		while (document.fonts.status !== 'loaded' || performance.now() - since < STILL) {
			await frame();
			const now = layout();
			if (now !== was) since = performance.now();
			was = now;
		}
	});
}
