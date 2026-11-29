import type { Page } from '@playwright/test';

// A letter's edge on a hairline is nothing to see.
export const SLACK = 2.5;

export type Box = { left: number; top: number; right: number; bottom: number };

/** What is wrong with the page's ink, said in words; nothing when every word is in its place. */
export const problems = async (page: Page) => (await inked(page, {})).problems;

/**
 * What is wrong with the page's ink, and where the ink of some of its parts
 * stands, each part the first that matches its selector; null where it has none.
 */
export function inked<K extends string>(
	page: Page,
	parts: Record<K, string>
): Promise<{ problems: string[]; ink: Record<K, Box | null> }> {
	return page.evaluate(
		({ SLACK, parts }) => {
			type Box = { left: number; top: number; right: number; bottom: number };
			type Ink = {
				what: string;
				node: Node;
				element: Element;
				icon: boolean;
				layer: Element;
				scroller: Element | null;
				full: Box;
				seen: Box;
			};
			const label = (e: Element) =>
				e.tagName.toLowerCase() +
				(typeof e.className === 'string' && e.className
					? '.' +
						e.className
							.trim()
							.split(/\s+/)
							.filter((c) => !c.startsWith('svelte-') && !c.startsWith('s-'))
							.join('.')
					: '');
			const at = (b: Box) => `[${[b.left, b.top, b.right, b.bottom].map(Math.round).join(', ')}]`;
			const over = (a: Box, b: Box) =>
				Math.min(
					Math.min(a.right, b.right) - Math.max(a.left, b.left),
					Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
				);
			const styles = new Map<Element, CSSStyleDeclaration>();
			const style = (e: Element) => {
				let s = styles.get(e);
				if (!s) styles.set(e, (s = getComputedStyle(e)));
				return s;
			};

			// How far a run's letters reach over and under its baseline, and the
			// face's own ascent and descent, which place that baseline in its line.
			const canvas = document.createElement('canvas').getContext('2d')!;
			const metrics = new Map<string, TextMetrics>();
			const measure = (text: string, e: Element) => {
				const s = style(e);
				const script = /[\u{1800}-\u{18AF}]/u.test(text);
				const family = script
					? "'Noto Sans Mongolian'"
					: s.fontFamily.includes('monospace')
						? s.fontFamily
						: 'Commissioner';
				const font = `${s.fontStyle} ${script ? 400 : s.fontWeight} ${s.fontSize} ${family}`;
				const key = font + text;
				let m = metrics.get(key);
				if (!m) {
					canvas.font = font;
					metrics.set(key, (m = canvas.measureText(text)));
				}
				return m;
			};

			const transparent = (colour: string) =>
				colour === 'transparent' || /^(rgba|color|oklab|lab)\(.*[,/] ?0\)$/.test(colour);
			const drawn = (s: CSSStyleDeclaration) =>
				!transparent(s.backgroundColor) ||
				s.backgroundImage !== 'none' ||
				s.boxShadow !== 'none' ||
				(['Top', 'Right', 'Bottom', 'Left'] as const).some(
					(side) =>
						parseFloat(s[`border${side}Width`]) > 0 &&
						s[`border${side}Style`] !== 'none' &&
						!transparent(s[`border${side}Color`])
				);
			const isCanvas = (e: Element) => e.matches('.canvas');

			const found: string[] = [];
			const inks: Ink[] = [];

			/** Walks out from a piece of ink: in each box it is in, cut by none, seen where it shows. */
			function place(what: string, node: Node, start: Element, ink: Box, icon: boolean) {
				const layer =
					start.closest('main, footer.end, footer')?.closest('main, footer.end, .canvas, footer') ??
					start.closest('header, nav, .rail, dialog, [popover]') ??
					document.body;
				const seen = { ...ink };
				const full = { ...ink };
				let scroller: Element | null = null;
				let floating = false;
				let contained = true;
				let gone = false;
				for (let e: Element | null = start; e && e !== document.body; e = e.parentElement) {
					const s = style(e);
					if (s.display === 'contents') continue;
					if (floating) {
						if (s.position === 'static' && s.transform === 'none') continue;
						floating = false;
					}
					const r = e.getBoundingClientRect();
					const inline = s.display === 'inline';
					const page = e.matches('main, .shell, .body, .canvas, footer');
					if (!inline && !page && !gone) {
						const box = {
							left: r.left + parseFloat(s.borderLeftWidth),
							top: r.top + parseFloat(s.borderTopWidth),
							right: r.right - parseFloat(s.borderRightWidth),
							bottom: r.bottom - parseFloat(s.borderBottomWidth)
						};
						const out = Math.max(
							box.left - seen.left,
							box.top - seen.top,
							seen.right - box.right,
							seen.bottom - box.bottom
						);
						const clips = (v: string) => v !== 'visible';
						const scrolls = (v: string) => v === 'auto' || v === 'scroll';
						const ellipsis = s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none';
						if (
							contained &&
							!icon &&
							out > SLACK &&
							!ellipsis &&
							!scrolls(s.overflowX) &&
							!scrolls(s.overflowY) &&
							(drawn(s) || e.matches('li, tr, button, summary'))
						) {
							found.push(
								`${what} ${at(seen)} leaves ${label(e)} ${at(box)} by ${Math.round(out)}px`
							);
							contained = false;
						}
						if (clips(s.overflowX) || clips(s.overflowY)) {
							const cutX = Math.max(box.left - seen.left, seen.right - box.right);
							const cutY = Math.max(box.top - seen.top, seen.bottom - box.bottom);
							const hides = (v: string) => v === 'hidden' || v === 'clip';
							if (
								contained &&
								!icon &&
								!ellipsis &&
								((hides(s.overflowX) && cutX > SLACK) || (hides(s.overflowY) && cutY > SLACK))
							) {
								found.push(`${what} ${at(seen)} is cut by ${label(e)} ${at(box)}`);
								contained = false;
							}
							const cut = (b: Box) => {
								if (clips(s.overflowX)) {
									b.left = Math.max(b.left, box.left);
									b.right = Math.min(b.right, box.right);
								}
								if (clips(s.overflowY)) {
									b.top = Math.max(b.top, box.top);
									b.bottom = Math.min(b.bottom, box.bottom);
								}
							};
							cut(seen);
							// What a box scrolls away is still there beside its neighbours in it.
							if (!scroller && !scrolls(s.overflowX) && !scrolls(s.overflowY)) cut(full);
							if (seen.right <= seen.left || seen.bottom <= seen.top) gone = true;
							if (scrolls(s.overflowX) || scrolls(s.overflowY)) scroller ??= e;
						}
					}
					if (s.position === 'absolute' || s.position === 'fixed') {
						floating = true;
						contained = false;
					}
					if (isCanvas(e)) {
						// The page scrolls sideways here; down it only in a short window.
						if (s.overflowY === 'hidden' && contained && seen.bottom > r.bottom + SLACK)
							found.push(
								`${what} ${at(seen)} runs past the canvas, cut at ${Math.round(r.bottom)}`
							);
						break;
					}
				}
				inks.push({
					what,
					node,
					element: start,
					icon,
					layer,
					scroller,
					full,
					seen: gone ? { left: 0, top: 0, right: 0, bottom: 0 } : seen
				});
			}

			/** Kept for screen readers alone, clipped to a point. */
			const spoken = (e: Element) => {
				for (let a: Element | null = e; a && a !== document.body; a = a.parentElement)
					if (style(a).clipPath === 'inset(50%)') return true;
				return false;
			};
			const visible = (e: Element) =>
				e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
				!e.closest('script, style, noscript, template, select, textarea, .skip') &&
				!spoken(e);

			const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
			const range = document.createRange();
			while (walker.nextNode()) {
				const node = walker.currentNode;
				const parent = node.parentElement;
				const text = node.textContent ?? '';
				if (!parent || !text.trim() || !visible(parent)) continue;
				const s = style(parent);
				if (parseFloat(s.fontSize) === 0) continue;
				const vertical = s.writingMode.startsWith('vertical');
				for (const run of text.matchAll(/[\u{1800}-\u{18AF}]+|[^\u{1800}-\u{18AF}]+/gu)) {
					if (!run[0].trim()) continue;
					range.setStart(node, run.index);
					range.setEnd(node, run.index + run[0].length);
					const m = measure(run[0].trim(), parent);
					const up = m.actualBoundingBoxAscent;
					const down = m.actualBoundingBoxDescent;
					const shift = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
					for (const r of range.getClientRects()) {
						if (r.width < 1 || r.height < 1) continue;
						const baseline = vertical
							? (r.left + r.right) / 2 - shift
							: (r.top + r.bottom) / 2 + shift;
						place(
							`"${run[0].trim().slice(0, 24)}" in ${label(parent)}`,
							node,
							parent,
							vertical
								? { left: baseline - down, top: r.top, right: baseline + up, bottom: r.bottom }
								: { left: r.left, top: baseline - up, right: r.right, bottom: baseline + down },
							false
						);
					}
				}
			}
			for (const svg of document.querySelectorAll('svg')) {
				const r = svg.getBoundingClientRect();
				if (!visible(svg) || r.width < 8 || r.height < 8 || r.width > 64) continue;
				// Air round the drawing inside its own square.
				const air = r.width / 8;
				place(
					`icon in ${label(svg.parentElement!)}`,
					svg,
					svg.parentElement!,
					{ left: r.left + air, top: r.top + air, right: r.right - air, bottom: r.bottom - air },
					true
				);
				// Alone in a round ground of its own, an icon stands in its middle.
				const ground = svg.parentElement!;
				const g = ground.getBoundingClientRect();
				if (
					ground.childElementCount === 1 &&
					!ground.textContent?.trim() &&
					Math.abs(g.width - g.height) < 1 &&
					parseFloat(style(ground).borderTopLeftRadius) > 0 &&
					drawn(style(ground))
				) {
					const dx = (r.left + r.right) / 2 - (g.left + g.right) / 2;
					const dy = (r.top + r.bottom) / 2 - (g.top + g.bottom) / 2;
					if (Math.max(Math.abs(dx), Math.abs(dy)) > SLACK)
						found.push(
							`the icon of ${label(ground)} ${at(g)} is off its middle by ${Math.round(dx)}, ${Math.round(dy)}px`
						);
				}
			}

			for (const [i, a] of inks.entries()) {
				for (let j = i + 1; j < inks.length; j++) {
					const b = inks[j];
					if (a.node === b.node || a.layer !== b.layer || (a.icon && b.icon)) continue;
					const same = a.scroller === b.scroller;
					const by = same ? over(a.full, b.full) : over(a.seen, b.seen);
					if (by > SLACK)
						found.push(
							`${a.what} ${at(a.full)} lies over ${b.what} ${at(b.full)} by ${Math.round(by)}px`
						);
				}
			}

			const across = document.documentElement.dataset.mode !== 'vertical';
			if (across) {
				for (const ink of inks) {
					if (ink.icon || ink.layer.matches('header, nav, .rail')) continue;
					if (ink.seen.right > innerWidth + SLACK || ink.seen.left < -SLACK)
						found.push(`${ink.what} ${at(ink.seen)} runs off the window`);
				}
			}
			const ink = {} as Record<K, Box | null>;
			for (const [name, selector] of Object.entries(parts as Record<K, string>) as [K, string][]) {
				const part = document.querySelector(selector);
				const boxes = part
					? inks.filter((i) => !i.icon && part.contains(i.element)).map((i) => i.full)
					: [];
				ink[name] = boxes.length
					? {
							left: Math.min(...boxes.map((b) => b.left)),
							top: Math.min(...boxes.map((b) => b.top)),
							right: Math.max(...boxes.map((b) => b.right)),
							bottom: Math.max(...boxes.map((b) => b.bottom))
						}
					: null;
			}
			return { problems: [...new Set(found)], ink };
		},
		{ SLACK, parts }
	);
}
