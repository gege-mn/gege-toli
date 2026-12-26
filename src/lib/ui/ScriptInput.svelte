<script lang="ts">
	// A field for one bichig spelling. The word stands large in its column and is written right
	// there on a bichig keyboard, drawn under it for whoever has none, or beside it in romanization;
	// each shows what the other writes. One line says whether it is right, with the fix. With `draft`
	// it can be written from Cyrillic too, which comes first, since most know no romanization; it is
	// then not `valid` until it is confirmed. What few need is under "Details".
	import type { Locale } from '@gege-mn/gege-linter';
	import { LAYOUTS, layoutById, normalizePaste } from '@gege-mn/typepad';
	import { attachKeyboard } from '@gege-mn/typepad/dom';
	import { onMount, tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Fold from '#lib/ui/Fold.svelte';
	import { lacking } from '#lib/shell/faces.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import { codePoints, describe } from '../bichig/codepoints';
	import type { DraftCandidate } from '../bichig/draft';
	import { applyFixes, findings, hasError, type Finding } from '../bichig/findings';
	import { DEFAULT_LABELS, type PlainLabel, type ScriptInputLabels } from '../bichig/labels';
	import { insertAt, parseRoman, romanize } from '../bichig/roman';
	import { moveCaret } from './caret.ts';
	import Icon from './Icon.svelte';
	import { columnsOf, type Columns } from './length.ts';
	import ScriptDetails from './ScriptDetails.svelte';
	import ScriptDraft from './ScriptDraft.svelte';
	import ScriptKeys from './ScriptKeys.svelte';
	import Segments from './Segments.svelte';
	import Select from './Select.svelte';
	import Text from './Text.svelte';
	import { spoken, type Label, type Words } from './words.ts';

	type Mode = 'roman' | 'keyboard';

	type Props = {
		value?: string;
		/** Read only: something is written, nothing is wrong with it, and no draft waits. */
		valid?: boolean;
		/**
		 * The romanization of `value`: as typed, or as given at first, else as its letters read;
		 * '' when it has none.
		 */
		roman?: string;
		mode?: Mode;
		/** A typepad layout, or 'system' for the bichig keyboard the person has. */
		layoutId?: string;
		/** The page's own Cyrillic, from which the draft is made; without it the draft has a field. */
		cyrillic?: string;
		draft?: boolean;
		/** The name `value` posts under. */
		name?: string;
		/** The name the romanization posts under, which the server reads without JavaScript. */
		romanName?: string;
		/** Why what stands in it was refused; it goes once something else is written. */
		error?: Label;
		lintLocale?: Locale;
		disabled?: boolean;
		labels?: Partial<ScriptInputLabels>;
		/** The level of the headings under Details, one under the heading the field is under. */
		level?: 2 | 3 | 4 | 5;
		/** What stands there, faint, while nothing is typed. */
		example?: string;
		/** The word larger, where the form around it is about the word. */
		large?: boolean;
		/** What Enter does, where it is not to send the form around the field. */
		onenter?: () => void;
	};

	let {
		value = $bindable(''),
		valid = $bindable(false),
		roman = $bindable(''),
		mode = $bindable('roman'),
		layoutId = $bindable('standard'),
		cyrillic,
		draft = true,
		name,
		romanName,
		error,
		lintLocale = 'en',
		disabled = false,
		labels = {},
		level = 3,
		example = 'mongγul bičig',
		large = false,
		onenter
	}: Props = $props();

	const id = $props.id();
	const vertical = isVertical();

	const L = $derived({ ...DEFAULT_LABELS, ...labels });
	/** Words as the kit takes them: bichig with the Cyrillic that is read for it. */
	const pair = (text: string, twin?: string): Words => (vertical && twin ? { text, twin } : text);
	const w = (key: PlainLabel) => pair(L[key], labels.twin?.[key]);

	const choices = $derived([
		...LAYOUTS.filter((l) => l.script === 'uigar').map((l) => ({
			value: l.id,
			label: pair(L.layoutName(l.id, l.name), labels.twin?.layoutName?.(l.id, l.name))
		})),
		{ value: 'system', label: w('layoutSystem') }
	]);
	const layout = $derived(layoutId === 'system' ? null : layoutById(layoutId));
	const ways = $derived([
		{ value: 'roman' as const, label: w('modeRoman') },
		{ value: 'keyboard' as const, label: w('modeKeyboard') }
	]);

	/** One space between words and none around them, as a spelling is stored. */
	const tidy = (script: string) => script.replace(/[ \t\r\n]+/g, ' ').replace(/^ | $/g, '');

	// What was last typed, in the word itself or as romanization with the script it gave. A field
	// shows it as long as it says `value`: a space at the end stays in sight while the next word is
	// typed. When `value` changes from elsewhere, both show that instead.
	let written = $state('');
	let typed = $state(untrack(() => ({ text: roman, script: roman === '' ? '' : value })));
	const canonical = $derived(romanize(value));
	const wordText = $derived(tidy(written) === value ? written : value);
	const read = $derived(typed.script === value ? parseRoman(typed.text) : null);
	const romanText = $derived(
		read && (read.ok || mode === 'roman') ? typed.text : (canonical ?? '')
	);
	const romanError = $derived(mode === 'roman' && read && !read.ok ? read : null);

	const exampleScript = $derived.by(() => {
		const read = parseRoman(example);
		return read.ok ? read.script : '';
	});
	/** In as many columns as let it be largest, in a box some three times as tall as it is wide. */
	const set = $derived.by(() => {
		const size = ({ lines, length }: Columns) => Math.min(3 / length, 1 / lines.length);
		return [1, 2, 3]
			.map((most) => columnsOf(value || exampleScript, most))
			.reduce((best, next) => (size(next) > size(best) ? next : best));
	});

	const list = $derived(findings(value, lintLocale));
	const fixable = $derived(list.filter((f) => f.fix !== undefined));

	/** The draft from Cyrillic that waits to be confirmed. */
	let drafted = $state.raw<DraftCandidate | null>(null);
	const ok = $derived(value !== '' && !romanError && !drafted && !hasError(list));

	$effect.pre(() => {
		valid = ok;
		roman = read?.ok ? typed.text.trim() : (canonical ?? '');
	});

	let enhanced = $state(false);
	let wordEl = $state<HTMLTextAreaElement>();
	let romanEl = $state<HTMLInputElement>();
	const focusField = () => (mode === 'keyboard' ? wordEl : romanEl)?.focus();

	onMount(() => {
		enhanced = true;
		// A dialog is opened to be typed into, and cannot tell which of the two is meant.
		if (wordEl?.closest('dialog')) focusField();
	});

	/** Into the field of the way just chosen, unless the arrow keys are still choosing. */
	async function begin(_: Mode, event: Event & { currentTarget: HTMLInputElement }) {
		if (event.currentTarget.matches(':focus-visible')) return;
		await tick();
		focusField();
	}

	function setRoman(text: string) {
		const read = parseRoman(text);
		if (read.ok) value = tidy(read.script);
		typed = { text, script: value };
		drafted = null;
	}

	function setScript(text: string) {
		written = text.replace(/[\t\r\n]+/g, ' ');
		value = tidy(written);
		drafted = null;
	}

	async function pressRoman(key: string) {
		const el = romanEl;
		if (!el) return;
		const { selectionStart, selectionEnd } = el;
		const end = romanText.length;
		const r = insertAt(romanText, selectionStart ?? end, selectionEnd ?? end, key);
		setRoman(r.text);
		await tick();
		el.setSelectionRange(r.caret, r.caret);
	}

	async function putScript(el: HTMLTextAreaElement, from: number, to: number, text: string) {
		const r = insertAt(el.value, from, to, text);
		setScript(r.text);
		await tick();
		el.setSelectionRange(r.caret, r.caret);
	}

	/**
	 * Has the browser itself type into the word, which keeps its caret and its undo, unless the
	 * press came from a keyboard or a switch: the focus then stays on the key.
	 */
	function edit(event: Event, command: 'insertText' | 'delete', text = '') {
		const el = wordEl;
		if (!el) return;
		if (event instanceof UIEvent && event.detail > 0 && document.activeElement !== el) {
			el.focus({ preventScroll: true });
			el.setSelectionRange(el.value.length, el.value.length);
		}
		if (document.activeElement === el && document.execCommand(command, false, text)) return;
		const { selectionStart: start, selectionEnd: end } = el;
		const from = command === 'delete' && start === end ? start - 1 : start;
		void putScript(el, from, end, text);
	}

	const keyboard: Attachment<HTMLTextAreaElement> = (el) =>
		attachKeyboard(el, { layout: () => layout, swallowUnmapped: true });

	function enter(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.isComposing) return;
		// Enter in a line of text sends its form by itself, in the word it would begin a new line.
		if (onenter || event.currentTarget === wordEl) event.preventDefault();
		if (onenter) onenter();
		else if (event.currentTarget === wordEl) wordEl?.form?.requestSubmit();
	}

	function walk(event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		moveCaret(event.currentTarget, event.key === 'ArrowDown', event.shiftKey);
	}

	/** Pasted text as the standard writes it, where some program wrote it in a way of its own. */
	const pasted = (event: ClipboardEvent) => {
		const text = event.clipboardData?.getData('text/plain') ?? '';
		return { text, clean: normalizePaste(text, { convert: true }) };
	};

	function pasteScript(event: ClipboardEvent & { currentTarget: HTMLTextAreaElement }) {
		const { text, clean } = pasted(event);
		if (clean === text) return;
		event.preventDefault();
		// execCommand keeps the field's own undo; it fires input, which sets value.
		if (document.execCommand('insertText', false, clean)) return;
		const el = event.currentTarget;
		void putScript(el, el.selectionStart, el.selectionEnd, clean);
	}

	/** Bichig pasted where its romanization goes is the word itself. */
	function pasteRoman(event: ClipboardEvent) {
		const { clean } = pasted(event);
		if (!/[\u1820-\u18AA]/.test(clean)) return;
		event.preventDefault();
		setScript(clean);
	}

	const fix = (list: readonly Finding[]) => setScript(applyFixes(value, list));

	const show = (text: string) => codePoints(text).map(describe).join(' ');
	const charName = (ch: string) => {
		const [c] = codePoints(ch);
		return c && c.glyph !== null ? `“${ch}”` : show(ch);
	};
	const message = (f: Finding) => {
		if (f.source === 'lint') return f.message;
		const cp = f.cp === undefined ? show(value) : show(String.fromCodePoint(f.cp));
		return f.rule === 'outside-script' ? L.outsideScript(cp) : L.noRomanization(cp);
	};

	const refused = $derived.by(() => (error ? { error, value: untrack(() => value) } : null));

	/** The one line under the field: what is wrong, or that nothing is. */
	type Status = { tone: 'ok' | 'bad' | 'warn' | 'none'; text: Label };
	const status = $derived.by((): Status => {
		if (romanError) {
			const at = [charName(romanError.char), romanError.offset + 1] as const;
			return { tone: 'bad', text: pair(L.romanError(...at), labels.twin?.romanError?.(...at)) };
		}
		if (value === '') {
			return refused?.value === ''
				? { tone: 'bad', text: refused.error }
				: { tone: 'none', text: '' };
		}
		if (mode === 'roman' && canonical === null) return { tone: 'bad', text: w('romanNone') };
		// The linter's own words are not in bichig: there they are under Details.
		const said = (f: Finding) => (vertical ? w('problem') : message(f));
		const wrong = list.find((f) => f.severity === 'error');
		if (wrong) return { tone: 'bad', text: said(wrong) };
		if (refused?.value === value) return { tone: 'bad', text: refused.error };
		if (list[0]) return { tone: 'warn', text: said(list[0]) };
		return { tone: 'ok', text: w('clean') };
	});
	const SIGN = { ok: 'done', bad: 'error', warn: 'warning' } as const;
	const invalid = (way: Mode) => (mode === way && status.tone === 'bad') || undefined;
</script>

<fieldset class={['script-input', 'field', vertical ? 'v' : 'h', large && 'large']} {disabled}>
	<legend><Text of={w('label')} /></legend>

	<div class="body">
		<textarea
			bind:this={wordEl}
			id="{id}-word"
			class={['word mongol', lacking(wordText), mode === 'roman' && 'idle']}
			lang="mn-Mong"
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			inputmode={layout ? 'none' : undefined}
			placeholder={exampleScript}
			readonly={!enhanced}
			tabindex={mode === 'roman' ? -1 : undefined}
			value={wordText}
			style:--length={set.length.toFixed(2)}
			style:--lines={set.lines.length}
			aria-label={spoken(w('keyboardInput'))}
			aria-invalid={invalid('keyboard')}
			aria-describedby="{id}-hint {id}-status"
			onfocus={() => (mode = 'keyboard')}
			oninput={(e) => setScript(e.currentTarget.value)}
			onkeydown={(e) => {
				enter(e);
				walk(e);
			}}
			onpaste={pasteScript}
			{@attach keyboard}></textarea>

		<div class="modes">
			{#if draft}
				<ScriptDraft
					{cyrillic}
					{value}
					{drafted}
					wrong={hasError(list)}
					labels={L}
					{w}
					onuse={(candidate: DraftCandidate) => {
						setScript(candidate.script);
						drafted = candidate;
					}}
					onconfirm={() => (drafted = null)}
				/>
			{/if}
			<Segments options={ways} bind:value={mode} label={L.modeGroup} onchange={begin} />
		</div>

		<input
			bind:this={romanEl}
			id="{id}-roman"
			name={romanName}
			class={['roman', mode === 'keyboard' && 'idle']}
			type="text"
			lang="mn-Latn"
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			placeholder={mode === 'roman' ? example : undefined}
			tabindex={mode === 'keyboard' ? -1 : undefined}
			value={romanText}
			aria-label={spoken(w('romanInput'))}
			aria-invalid={invalid('roman')}
			aria-describedby="{id}-hint {id}-status"
			onfocus={() => (mode = 'roman')}
			oninput={(e) => setRoman(e.currentTarget.value)}
			onkeydown={enter}
			onpaste={pasteRoman}
		/>

		{#if mode === 'roman'}
			<div class="letters"><ScriptKeys labels={L} onpress={pressRoman} /></div>
		{:else if layout}
			<div class="keys">
				<ScriptKeys
					{layout}
					labels={L}
					onpress={(text: string, event: MouseEvent) => edit(event, 'insertText', text)}
					onerase={(event: Event) => edit(event, 'delete')}
				/>
			</div>
		{/if}

		<div class="notes">
			<p
				id="{id}-hint"
				class={['hint', mode === 'keyboard' && 'typed', status.tone !== 'none' && 'vh']}
			>
				<Text of={w(mode === 'roman' ? 'romanHint' : 'keyboardHint')} />
			</p>
			<!-- Always there, so that what comes into it is read out. -->
			<div id="{id}-status" class={['status', status.tone]} aria-live="polite">
				{#if status.tone !== 'none'}
					<Icon name={SIGN[status.tone]} size={18} />
					<Text of={status.text} />
					{#if fixable.length > 0}
						<button type="button" class="act" onclick={() => fix(fixable)}>
							<Text of={w(fixable.length > 1 ? 'fixAll' : 'fix')} />
						</button>
					{/if}
				{/if}
			</div>
		</div>

		<div class="more">
			<Fold title={w('details')}>
				<div class="details">
					{#if mode === 'keyboard'}
						<Select label={w('layout')} options={choices} bind:value={layoutId} />
					{/if}
					<p class="hint"><Text of={w('marksHint')} /></p>
					<ScriptDetails
						{value}
						findings={list}
						{message}
						{drafted}
						labels={L}
						{w}
						{level}
						onfix={(finding) => fix([finding])}
					/>
				</div>
			</Fold>
		</div>
	</div>

	<!-- Without JavaScript it would post what stood there before: the romanization posts then. -->
	{#if name && (enhanced || !romanName)}<input type="hidden" {name} {value} />{/if}
</fieldset>

<style>
	.script-input {
		--tall: 15rem;
		--wide: 7rem;
		--most: 3rem;
		display: grid;
		gap: 0.5rem 0.75rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* A legend is laid out with the rest of its fieldset only once it floats. */
	legend {
		float: left;
		padding: 0;
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 1.45;
	}

	.body {
		display: grid;
		grid-template:
			'word modes' auto 'word roman' auto 'word letters' auto 'word notes' 1fr 'keys keys' auto /
			auto minmax(0, 1fr);
		gap: 0.625rem 1.25rem;
		min-width: 0;
	}

	.body > .more {
		grid-column: 1 / -1;
		min-width: 0;
	}

	/* The three ways to write it, beside one another where there is room. */
	.body > .modes {
		grid-area: modes;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
	}

	.body > .letters {
		grid-area: letters;
	}

	.body > .keys {
		grid-area: keys;
	}

	.body > .notes {
		grid-area: notes;
	}

	p {
		margin: 0;
	}

	/* The word as large as its column holds it, known from its letters, its stem in the middle of
	   its box. The browser breaks a phrase where it likes, so a line is taken a little longer than
	   it is. */
	.word {
		--leading: 1.3;
		--size: min(
			var(--most),
			calc((var(--tall) - 2rem) / var(--length) / var(--stretch) * 0.92),
			calc((var(--wide) - 1.5rem) / var(--lines) / var(--leading))
		);
		--side: calc((var(--wide) - 2px - var(--lines) * var(--leading) * var(--size)) / 2);
		grid-area: word;
		width: var(--wide);
		height: var(--tall);
		padding: 1rem calc(var(--side) + var(--vui-spine)) 1rem calc(var(--side) - var(--vui-spine));
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		caret-color: var(--color-acc);
		font-size: var(--size);
		overflow: hidden;
		resize: none;
	}

	.word::placeholder {
		color: var(--color-ink);
		opacity: 0.16;
	}

	.roman {
		grid-area: roman;
		width: 100%;
		height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		font: inherit;
		/* 16px or more, or phones zoom the page in when it is focused. */
		font-size: 1.0625rem;
	}

	.roman::placeholder {
		color: var(--color-dim);
		opacity: 0.6;
	}

	.idle {
		border-color: var(--color-hairline);
	}

	:is(.word, .roman):hover {
		border-color: var(--color-ink);
	}

	:is(.word, .roman)[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	:is(.word, .roman):focus-visible {
		border-color: var(--color-acc);
		border-radius: var(--radius-sm);
		outline: 1px solid var(--color-acc);
		outline-offset: 0;
	}

	/* The hint until something is typed, then whether it is right, in the same place. */
	.notes {
		min-height: 2.75rem;
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.script-input :global(.hint) {
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	/* A phone has no keyboard of its own to compare with the one drawn. */
	@media not ((hover: hover) and (pointer: fine)) {
		.hint.typed {
			display: none;
		}
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0 0.5rem;
	}

	.status > :global(svg) {
		margin-top: 0.125rem;
	}

	.ok {
		color: var(--color-ok);
	}

	.bad {
		color: var(--color-danger);
	}

	.warn {
		color: var(--color-warn);
	}

	.script-input :global(.act) {
		display: inline-flex;
		align-items: baseline;
		gap: 0.5rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-acc);
		font: inherit;
		font-weight: 550;
		text-align: start;
		cursor: pointer;
	}

	.script-input :global(.act:hover:not(:disabled)) {
		color: var(--color-ink);
	}

	.script-input :global(.act:disabled) {
		color: var(--color-dim);
		cursor: default;
	}

	.details {
		display: grid;
		gap: 1.5rem;
	}

	/* A dialog's title has said what is typed. */
	:global(dialog) legend {
		position: absolute;
		clip-path: inset(50%);
	}

	.v:not(:global(dialog) .v) {
		grid-template-columns: auto minmax(0, 1fr);
	}

	.v legend {
		--down: 13rem;
		font-size: 1.1875rem;
	}

	.v :global(.mongol.text) {
		--leading: 1.35;
	}

	.v .body {
		column-gap: 1rem;
	}

	/* The word stands down the left of all that it is written with. */
	.large {
		--tall: 20rem;
		--wide: 8rem;
		--most: 3.75rem;
	}

	.v.large {
		--tall: 26rem;
		--wide: 8.5rem;
		--most: 4rem;
	}

	.large .body {
		grid-template:
			'word modes modes' auto 'word roman roman' auto 'word letters letters' auto
			'word notes more' 1fr 'keys keys keys' auto / auto minmax(0, 1fr) auto;
	}

	.large .body > .more:not(:has(> :global([open]))) {
		grid-area: more;
	}

	.v .body > .modes {
		--down: 6rem;
		align-items: flex-start;
		gap: 1rem;
	}

	.v .notes {
		--down: 6.5rem;
		min-height: 6.5rem;
	}

	.v .body > .more {
		--down: 9rem;
	}

	.v :global(.hint),
	.v .notes {
		font-size: 1.0625rem;
	}

	.v :global(.act) {
		align-items: flex-start;
		font-size: 1.1875rem;
		font-weight: 400;
	}

	@media (width < 40rem) {
		.script-input,
		.v.large {
			--tall: 13.5rem;
			--wide: 5.5rem;
			--most: 2.5rem;
		}

		.large .body > .more:not(:has(> :global([open]))) {
			grid-area: auto;
			grid-column: 1 / -1;
		}

		.body,
		.large .body {
			grid-template:
				'word modes' auto 'word roman' auto 'word notes' 1fr 'keys keys' auto /
				auto minmax(0, 1fr);
			column-gap: 0.75rem;
		}

		.body > .letters {
			grid-area: keys;
		}

		/* Seven keys, a finger wide each, beside the label's column; and the line of romanization
		   as long as they are, under the word, whose own words stand in columns beside it. */
		.v {
			column-gap: 0.375rem;
		}

		.v .body,
		.v.large .body {
			grid-template-areas: 'word modes' 'roman roman' 'keys keys' 'notes notes';
			grid-template-rows: auto;
		}

		.v .body > .more {
			--down: 11rem;
		}
	}

	/* In a narrow panel of a bichig page (a container) its label stands beside the ways to write
	   it, and the word, the romanization and its keys have the whole width under them. */
	@container (width < 17rem) {
		.v:not(:global(dialog) .v) {
			--tall: 13.5rem;
			--wide: 5.5rem;
			--most: 2.5rem;
			grid-template:
				'label modes' auto 'word word' auto 'roman roman' auto 'keys keys' auto
				'notes notes' auto 'more more' auto / auto minmax(0, 1fr);
		}

		.v .body {
			display: contents;
		}

		.v legend {
			grid-area: label;
		}

		.v .body > .letters {
			grid-area: keys;
		}

		.v .body > .more {
			grid-area: more;
		}
	}

	/* Without JavaScript it is a line of romanization. */
	@media (scripting: none) {
		.script-input .body {
			column-gap: 0;
		}

		.body > :is(.word, .modes, .letters, .more) {
			display: none;
		}
	}

	/* A phone on its side has the height for the word or for its keys. */
	@media (height < 34rem) {
		.script-input {
			--tall: 9rem;
			--most: 2rem;
		}
	}
</style>
