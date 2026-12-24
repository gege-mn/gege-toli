<script lang="ts">
	// The keys ScriptInput is written with. For romanization, the letters and marks a Latin keyboard
	// lacks. For bichig a whole keyboard: each letter where the layout has it on a real one, its
	// Latin letter under it. What is seldom typed is behind one key. Pressing any of them leaves the
	// focus where it is, in the word being written.
	import type { KeyLayout } from '@gege-mn/typepad';
	import { keyboardOf, type Key } from '../bichig/keyboard';
	import type { ScriptInputLabels } from '../bichig/labels';
	import { ROMAN_KEYS, toScript, type RomanKey } from '../bichig/roman';

	type Props = {
		/** The bichig layout to draw; without it, the keys are those of the romanization. */
		layout?: KeyLayout;
		labels: ScriptInputLabels;
		onpress: (text: string, event: MouseEvent) => void;
		/** The letter before is to go: the drawn keyboard's own key for it. */
		onerase?: (event: Event) => void;
	};

	let { layout, labels, onpress, onerase }: Props = $props();

	const id = $props.id();
	const isMark = (key: RomanKey) => /^[-\d]$/.test(key);
	const LETTERS = ROMAN_KEYS.filter((key) => !isMark(key));
	const MARKS = ROMAN_KEYS.filter(isMark);
	const FORMS = MARKS.filter((key) => key !== '-');
	const board = $derived(layout && keyboardOf(layout));
	let more = $state(false);

	const HELD_AFTER = 450;
	const HELD_EVERY = 90;
	let held: ReturnType<typeof setTimeout> | undefined;
	let repeated = false;
	function hold(event: Event) {
		repeated = false;
		const again = () => {
			repeated = true;
			onerase?.(event);
			held = setTimeout(again, HELD_EVERY);
		};
		held = setTimeout(again, HELD_AFTER);
	}
	const release = () => clearTimeout(held);
	$effect(() => release);
</script>

{#snippet letter(key: Key, typed: boolean, indented = false)}
	<!-- A letter the real keyboard types itself is no stop for its Tab. -->
	<button
		type="button"
		class={['key', 'letter', indented && 'indented']}
		tabindex={typed ? -1 : undefined}
		aria-label={labels.helperKey(key.roman as RomanKey)}
		onclick={(e) => onpress(key.text, e)}
	>
		<span class="mongol" lang="mn-Mong" aria-hidden="true">{key.text}</span>
		<small aria-hidden="true">
			{key.roman}{#if key.chord}<kbd>{key.chord}</kbd>{/if}
		</small>
	</button>
{/snippet}

{#snippet sign(key: RomanKey, className?: string)}
	<button
		type="button"
		class={['key', 'sign', className]}
		aria-label={labels.helperKey(key)}
		onclick={(e) => onpress(board ? toScript(key) : key, e)}
	>
		{key}
		{#if isMark(key)}
			<small aria-hidden="true">{key === '-' ? labels.markJoin : labels.markForm}</small>
		{/if}
	</button>
{/snippet}

{#snippet opener(label: string, className?: string)}
	<button
		type="button"
		class={['key', 'sign', className]}
		aria-label={label}
		aria-expanded={more}
		aria-controls="{id}-more"
		onclick={() => (more = !more)}
	>
		···
	</button>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class={board ? 'board' : 'letters'}
	role="group"
	aria-label={board ? labels.modeKeyboard : labels.helperGroup}
	onmousedown={(e) => e.preventDefault()}
>
	{#if board}
		{#each board.rows as row, r (r)}
			{#if r === 2}{@render opener(labels.moreKeys, 'side')}{/if}
			{#each row as key, i (i)}{@render letter(key, true, r === 1 && i === 0)}{/each}
			{#if r === 2}
				<button
					type="button"
					class="key side"
					aria-label={labels.erase}
					onclick={(e) => repeated || onerase?.(e)}
					onpointerdown={hold}
					onpointerup={release}
					onpointerleave={release}
					onpointercancel={release}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						<path d="M9 5.5h10.5A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5H9L3 12Z" />
						<path d="m11.5 9.5 5 5m0-5-5 5" />
					</svg>
				</button>
			{/if}
		{/each}
		{#each board.native as key (key.text)}{@render letter(key, !!key.chord)}{/each}
		{@render sign('-', 'side')}
		<button
			type="button"
			class="key space"
			style:grid-column-start={board.native.length * 2 + 4}
			tabindex="-1"
			aria-label={labels.space}
			onclick={(e) => onpress(' ', e)}
		></button>
		<div id="{id}-more" class="more" hidden={!more}>
			{#each board.foreign as key (key.text)}{@render letter(key, !!key.chord)}{/each}
			{#each FORMS as key (key)}{@render sign(key)}{/each}
		</div>
	{:else}
		{#each LETTERS as key (key)}{@render sign(key)}{/each}
		{@render opener(labels.marks)}
		<div id="{id}-more" class="more" hidden={!more}>
			{#each MARKS as key (key)}{@render sign(key)}{/each}
		</div>
	{/if}
</div>

<style>
	.key {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 0.125rem;
		min-width: 0;
		height: 2.75rem;
		padding: 0;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-size: 1.1875rem;
		line-height: 1;
		cursor: pointer;
		/* Two quick presses are two letters, not a zoom, and a long one selects nothing. */
		touch-action: manipulation;
		user-select: none;
		-webkit-touch-callout: none;
	}

	/* The Latin letters of a row on one line, however tall the letters over them. */
	.letter {
		grid-template-rows: minmax(0, 1fr) auto;
		align-content: stretch;
		align-items: center;
		padding-bottom: 0.25rem;
	}

	/* By the letter's stem in the middle of the key, not by its line. */
	.letter .mongol {
		--leading: 1;
		translate: calc(-1 * var(--vui-spine)) 0;
		font-size: 1.5rem;
	}

	small {
		color: var(--color-dim);
		font-size: 0.75rem;
	}

	/* What types it on a real keyboard, for whoever has one. */
	kbd {
		display: none;
		margin-left: 0.25rem;
		font: inherit;
		font-size: 0.625rem;
		opacity: 0.8;
	}

	svg {
		width: 1.375rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@media (hover: hover) and (pointer: fine) {
		kbd {
			display: inline;
		}

		.key:hover {
			border-color: var(--color-acc);
			color: var(--color-acc);
		}
	}

	.key:active,
	.key[aria-expanded='true'] {
		border-color: var(--color-acc);
		color: var(--color-acc);
	}

	.key:focus-visible {
		border-radius: var(--radius-sm);
		outline-offset: 1px;
	}

	.letters,
	.letters .more {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}

	.letters .key {
		min-width: 2.75rem;
	}

	.letters .more {
		width: 100%;
	}

	.letters .more .key {
		padding-inline: 0.5rem;
	}

	/* Twenty tracks, two to a key, so that the second row can begin half a key in. */
	.board,
	.board .more {
		display: grid;
		grid-template-columns: repeat(20, minmax(0, 1fr));
		gap: 0.375rem 0.25rem;
	}

	.board .more {
		grid-column: 1 / -1;
	}

	.board .key {
		grid-column: span 2;
		height: 3rem;
	}

	.board .indented {
		grid-column: 2 / span 2;
	}

	.board .side {
		grid-column: span 3;
	}

	.board .space {
		grid-column-end: -1;
	}

	.more[hidden] {
		display: none !important;
	}

	/* As wide as a phone, each a finger's width, with no room for a caption. */
	@media (width < 40rem) {
		.letters {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			column-gap: 0.25rem;
		}

		.letters > .key {
			min-width: 0;
		}

		.letters .more {
			grid-column: 1 / -1;
		}

		.board .more .sign small {
			display: none;
		}
	}
</style>
