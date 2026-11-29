import { estimateLength, measureLength } from './length.ts';

/**
 * How long the longest of these spellings runs down its column, in em: guessed
 * from its letters until the face has measured it. Called while a component
 * sets itself up; `length` follows the spellings.
 */
export function fitted(spellings: () => readonly string[]): { readonly length: number } {
	let measured = $state.raw<{ text: string; length: number }>();
	const length = $derived(
		measured?.text === spellings().join(' ')
			? measured.length
			: Math.max(1, ...spellings().map(estimateLength))
	);
	$effect(() => {
		const texts = spellings();
		let live = true;
		void Promise.all(texts.map(measureLength)).then((lengths) => {
			if (live) measured = { text: texts.join(' '), length: Math.max(1, ...lengths) };
		});
		return () => (live = false);
	});
	return {
		get length() {
			return length;
		}
	};
}
