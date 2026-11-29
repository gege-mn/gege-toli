import type { Attachment } from 'svelte/attachments';

/**
 * For a `.fields-down` box: when its fields take another column, what is around it
 * is told. Chrome lays the box itself out anew, but may leave the page around it as
 * wide as it was, and the page's end then lies under its last column.
 */
export const reach: Attachment<HTMLElement> = (box) => {
	const fields = () =>
		[...box.children].flatMap((part) =>
			getComputedStyle(part).display === 'contents' ? [...part.children] : [part]
		);
	const tell = () => {
		box.style.minWidth = '';
		if (!getComputedStyle(box).writingMode.startsWith('vertical')) return;
		const { left } = box.getBoundingClientRect();
		const ends = fields().map((part) => part.getBoundingClientRect().right - left);
		box.style.minWidth = `${Math.ceil(Math.max(0, ...ends))}px`;
	};
	const sizes = new ResizeObserver(tell);
	const watch = () => {
		sizes.disconnect();
		for (const part of fields()) sizes.observe(part);
	};
	const parts = new MutationObserver(() => {
		tell();
		watch();
	});
	watch();
	parts.observe(box, { childList: true });
	return () => {
		sizes.disconnect();
		parts.disconnect();
	};
};
