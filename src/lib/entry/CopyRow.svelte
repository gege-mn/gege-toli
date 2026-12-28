<script lang="ts">
	// One thing about a word to take along: what it is, the thing itself, and the way to copy it.
	import { isVertical } from '#lib/shell/locale.ts';
	import Copy from '#lib/ui/Copy.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Props = {
		label: Label;
		text: string;
		lang: string;
		/** What it copies, for screen readers. */
		what?: Label;
	};

	let { label, text, lang, what = label }: Props = $props();

	const vertical = isVertical();
</script>

<div class={['copies', vertical ? 'v' : 'h']}>
	<span class="label"><Text of={label} /></span>
	<span class="text" {lang}>{text}</span>
	<Copy {text} {what} />
</div>

<style>
	.copies {
		display: grid;
		grid-template-columns: 9.375rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.25rem 1rem;
		min-height: 3.5rem;
		padding-block: 0.75rem;
		border-top: 1px solid var(--color-hairline);
	}

	.label {
		color: var(--color-dim);
	}

	.text {
		font-size: 1.0625rem;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.copies :global(.copy) {
		justify-items: end;
		align-content: center;
		min-height: 2.75rem;
	}

	.v {
		grid-template-columns: 4.5rem minmax(0, 1fr) auto;
	}

	.v :global(.mongol) {
		--leading: 1.3;
		font-size: 1.1875rem;
	}

	@media (width < 48rem) {
		.h {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		.h .label {
			grid-column: 1;
			font-size: 0.9375rem;
			line-height: 1.4;
		}

		.h .text {
			grid-column: 1;
			font-size: 1.0625rem;
		}

		.h :global(.copy) {
			grid-row: 1 / span 2;
			grid-column: 2;
		}

		.v {
			grid-template-columns: 2.75rem minmax(0, 1fr) auto;
		}
	}
</style>
