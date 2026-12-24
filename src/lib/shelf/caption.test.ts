import { expect, test } from 'vitest';
import { captionNeeds } from './caption.ts';

test('a short caption needs no more than its two halves', () => {
	expect(captionNeeds('ном')).toBeLessThan(2.5);
	expect(captionNeeds('Бат-Эрдэнэ')).toBeLessThan(4.25);
	expect(captionNeeds('уул овоо')).toBeLessThan(captionNeeds('уулархаг'));
});

test('a long one asks for a wider column, by its letters', () => {
	expect(captionNeeds('Бат-Эрдэнэбаатар')).toBeGreaterThan(4.25);
	expect(captionNeeds('Бат-Эрдэнэбаатар')).toBeLessThan(6);
	expect(captionNeeds('Шшшшшш')).toBeGreaterThan(captionNeeds('Ггггггг'));
});
