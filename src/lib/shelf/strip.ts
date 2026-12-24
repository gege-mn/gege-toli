import type { Attachment } from 'svelte/attachments';

/** How near an end, in px, more is asked for. */
const NEAR = 1200;
/** A wheel's turn that began elsewhere goes on scrolling what it began on. */
const SAME_TURN = 250;
/** What a pull of the mouse may move and still be a press. */
const SLIP = 4;
const FRICTION = 0.94;

/**
 * A strip that scrolls sideways, for every hand: a wheel over it moves it along, a mouse pulls
 * it, and touch and trackpads scroll it as the browser does. `near` is told when an end comes
 * close.
 */
export const strip =
	(near: (side: 'before' | 'after') => void): Attachment<HTMLElement> =>
	(box) => {
		let elsewhere = 0;
		const outside = (event: WheelEvent) => {
			if (!(event.target instanceof Node) || !box.contains(event.target))
				elsewhere = event.timeStamp;
		};
		const wheel = (event: WheelEvent) => {
			if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
			if (event.timeStamp - elsewhere < SAME_TURN) {
				elsewhere = event.timeStamp;
				return;
			}
			event.preventDefault();
			box.scrollLeft += event.deltaY * (event.deltaMode === 0 ? 1 : 24);
		};

		const ends = () => {
			if (box.scrollLeft < NEAR) near('before');
			if (box.scrollWidth - box.clientWidth - box.scrollLeft < NEAR) near('after');
		};

		let pulled: { id: number; from: number; at: number; time: number; speed: number } | undefined;
		let moved = false;
		let frame = 0;
		const down = (event: PointerEvent) => {
			cancelAnimationFrame(frame);
			moved = false;
			if (event.pointerType !== 'mouse' || event.button !== 0) return;
			pulled = {
				id: event.pointerId,
				from: event.clientX,
				at: event.clientX,
				time: event.timeStamp,
				speed: 0
			};
		};
		const move = (event: PointerEvent) => {
			if (!pulled || event.pointerId !== pulled.id) return;
			if (!moved) {
				if (Math.abs(event.clientX - pulled.from) < SLIP) return;
				moved = true;
				box.setPointerCapture(pulled.id);
			}
			const by = pulled.at - event.clientX;
			const took = Math.max(1, event.timeStamp - pulled.time);
			pulled = { ...pulled, at: event.clientX, time: event.timeStamp, speed: (by / took) * 16 };
			box.scrollLeft += by;
		};
		const up = () => {
			let speed = moved && pulled ? pulled.speed : 0;
			pulled = undefined;
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
			const glide = () => {
				if (Math.abs(speed) < 0.5) return;
				box.scrollLeft += speed;
				speed *= FRICTION;
				frame = requestAnimationFrame(glide);
			};
			glide();
		};
		// A pull ends in a click on whatever it ends over.
		const click = (event: MouseEvent) => {
			if (!moved) return;
			event.preventDefault();
			event.stopPropagation();
			moved = false;
		};
		const drag = (event: DragEvent) => event.preventDefault();

		window.addEventListener('wheel', outside, { capture: true, passive: true });
		box.addEventListener('wheel', wheel, { passive: false });
		box.addEventListener('scroll', ends, { passive: true });
		box.addEventListener('pointerdown', down);
		box.addEventListener('pointermove', move);
		box.addEventListener('pointerup', up);
		box.addEventListener('pointercancel', up);
		box.addEventListener('click', click, { capture: true });
		box.addEventListener('dragstart', drag);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('wheel', outside, { capture: true });
			box.removeEventListener('wheel', wheel);
			box.removeEventListener('scroll', ends);
			box.removeEventListener('pointerdown', down);
			box.removeEventListener('pointermove', move);
			box.removeEventListener('pointerup', up);
			box.removeEventListener('pointercancel', up);
			box.removeEventListener('click', click, { capture: true });
			box.removeEventListener('dragstart', drag);
		};
	};
