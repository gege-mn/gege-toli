<script lang="ts">
	// A word or phrase in Mongolian script, standing in its column in either
	// mode. With a twin (its Cyrillic), screen readers are given the twin and
	// not the script, which few of them voice. A hyphen is drawn as the face's
	// own (U+1806, on the spine of the word), while what a visitor copies is
	// the spelling as stored. Invisible characters go into the page as
	// character references, so no page source holds one as itself.
	import type { ClassValue } from 'svelte/elements';
	import { isRare } from '#lib/shell/faces.ts';
	import { scriptHtml } from './html.ts';

	type Props = {
		text: string;
		/** What a screen reader says instead: the Cyrillic. */
		twin?: string;
		/** The twin's language, when it is not Cyrillic (a spelling's romanization). */
		twinLang?: 'mn-Cyrl' | 'mn-Latn';
		/** A step of the scale, or any CSS length. */
		size?: 'sm' | 'md' | 'lg' | 'xl' | 'display' | (string & {});
		class?: ClassValue;
	};

	let { text, twin, twinLang = 'mn-Cyrl', size = 'md', class: className }: Props = $props();

	const SIZES: Record<string, string> = {
		sm: '1rem',
		md: '1.25rem',
		lg: '1.75rem',
		xl: '2.5rem',
		display: 'clamp(2.5rem, min(7vw, 9vh), 5rem)'
	};

	const parts = $derived(text.split('-').map(scriptHtml));
</script>

<!-- eslint-disable svelte/no-at-html-tags -- each part is escaped by scriptHtml -->
<span
	class={['mongol', 'bichig', isRare(text) && 'rare', className]}
	style:font-size={SIZES[size] ?? size}
	lang="mn-Mong"
	aria-hidden={twin ? 'true' : undefined}
>
	{#each parts as part, i (i)}{#if i > 0}<span class="hyphen">
				<span class="stored">-</span>
			</span>{/if}{@html part}{/each}
</span>{#if twin}<span class="vh" lang={twinLang}>{twin}</span>{/if}

<style>
	.bichig {
		display: inline-block;
		max-height: 100%;
	}

	/* The stored hyphen takes no room; the drawn one stands in its place. */
	.stored {
		font-size: 0;
	}

	.hyphen::before {
		content: '\1806';
	}
</style>
