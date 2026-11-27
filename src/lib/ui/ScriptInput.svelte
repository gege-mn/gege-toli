<!--
	A field for one bichig spelling: typed as romanization or on a bichig
	keyboard, or drafted from Cyrillic, with the result drawn vertically, its
	romanization, its code points and the linter's findings.

	value      bindable; the canonical script string
	valid      bindable, read-only: non-empty, no error, not an unconfirmed draft
	roman      bindable, read-only: value's romanization, '' when it has none
	mode       bindable; 'roman' | 'keyboard'
	layoutId   bindable; a typepad layout id, or 'system' for the OS keyboard
	cyrillic   starting text for "Draft from Cyrillic"
	draft      show the draft section (true)
	name       when set, a hidden input posts value under this name
	romanName  when set, the romanization field posts under this name, so a
	           form still works without JavaScript (the server reads it then)
	lintLocale the linter's language for its findings ('en')
	disabled
	labels     any of ScriptInputLabels, English by default
	level      the level of its section headings (3), one under the
	           heading it stands under
-->
<script lang="ts">
	import type { Locale, Severity } from '@gege-mn/gege-linter';
	import { LAYOUTS, layoutById, normalizePaste } from '@gege-mn/typepad';
	import { attachKeyboard } from '@gege-mn/typepad/dom';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { codePoints, describe } from '../bichig/codepoints';
	import type { DraftCandidate } from '../bichig/draft';
	import { applyFixes, findings, fixChange, hasError, type Finding } from '../bichig/findings';
	import { DEFAULT_LABELS, type ScriptInputLabels } from '../bichig/labels';
	import { insertAt, parseRoman, ROMAN_KEYS, romanize, type RomanKey } from '../bichig/roman';

	type Props = {
		value?: string;
		valid?: boolean;
		roman?: string;
		mode?: 'roman' | 'keyboard';
		layoutId?: string;
		cyrillic?: string;
		draft?: boolean;
		name?: string;
		romanName?: string;
		lintLocale?: Locale;
		disabled?: boolean;
		labels?: Partial<ScriptInputLabels>;
		level?: 2 | 3 | 4 | 5;
	};

	let {
		value = $bindable(''),
		valid = $bindable(false),
		roman = $bindable(''),
		mode = $bindable('roman'),
		layoutId = $bindable('standard'),
		cyrillic = '',
		draft = true,
		name,
		romanName,
		lintLocale = 'en',
		disabled = false,
		labels = {},
		level = 3
	}: Props = $props();

	const id = $props.id();
	const heading = $derived(`h${level}`);
	const L = $derived({ ...DEFAULT_LABELS, ...labels });
	const layouts = LAYOUTS.filter((l) => l.script === 'uigar');

	// What was last typed as romanization and the script it gave; when value
	// changes from elsewhere the field shows value's own romanization instead.
	let typed = $state({ text: '', script: '' });
	const canonical = $derived(romanize(value));
	const romanText = $derived(typed.script === value ? typed.text : (canonical ?? ''));
	const parsed = $derived(parseRoman(romanText));
	const romanError = $derived(mode === 'roman' && !parsed.ok ? parsed : null);

	const list = $derived(findings(value, lintLocale));
	const fixable = $derived(list.filter((f) => f.fix !== undefined));
	const cells = $derived(codePoints(value));
	const cellSeverity = $derived.by(() => {
		const rank: Record<Severity, number> = { error: 3, warning: 2, info: 1 };
		const out: (Severity | null)[] = cells.map(() => null);
		for (const f of list) {
			for (let i = f.start; i < f.end; i++) {
				const s = out[i];
				if (s === null || s === undefined || rank[f.severity] > rank[s]) out[i] = f.severity;
			}
		}
		return out;
	});

	let drafted = $state(false);
	const ok = $derived(value !== '' && !romanError && !drafted && !hasError(list));

	$effect.pre(() => {
		valid = ok;
		roman = canonical ?? '';
	});

	let romanEl = $state<HTMLInputElement>();

	function setRoman(text: string) {
		const p = parseRoman(text);
		typed = { text, script: p.ok ? p.script : value };
		if (p.ok) value = p.script;
		drafted = false;
	}

	async function insertKey(key: RomanKey) {
		const el = romanEl;
		if (!el) return;
		const r = insertAt(
			romanText,
			el.selectionStart ?? romanText.length,
			el.selectionEnd ?? romanText.length,
			key
		);
		setRoman(r.text);
		await tick();
		el.setSelectionRange(r.caret, r.caret);
	}

	function setScript(text: string) {
		value = text;
		drafted = false;
	}

	const keyboard: Attachment<HTMLInputElement> = (el) =>
		attachKeyboard(el, {
			layout: () => (layoutId === 'system' ? null : layoutById(layoutId)),
			swallowUnmapped: true
		});

	function pasteScript(e: ClipboardEvent & { currentTarget: HTMLInputElement }) {
		const text = e.clipboardData?.getData('text/plain');
		if (!text) return;
		const clean = normalizePaste(text, { convert: true });
		if (clean === text) return;
		e.preventDefault();
		const el = e.currentTarget;
		// execCommand keeps the field's own undo; it fires input, which sets value.
		if (document.execCommand('insertText', false, clean)) return;
		const r = insertAt(el.value, el.selectionStart ?? 0, el.selectionEnd ?? 0, clean);
		el.value = r.text;
		el.setSelectionRange(r.caret, r.caret);
		setScript(r.text);
	}

	const fix = (f: Finding) => setScript(applyFixes(value, [f]));
	const fixAll = () => setScript(applyFixes(value, fixable));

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
	const change = (f: Finding) => {
		const { from, to } = fixChange(value, f);
		return to === '' ? L.fixRemove(show(from)) : L.fixChange(show(from), show(to));
	};

	let cyrillicText = $derived(cyrillic);
	let drafting = $state(false);
	const canDraft = $derived(!drafting && cyrillicText.trim() !== '');
	let draftError = $state(false);
	let candidates = $state.raw<DraftCandidate[] | null>(null);

	async function makeDraft() {
		drafting = true;
		draftError = false;
		try {
			const { draftFromCyrillic } = await import('../bichig/draft');
			candidates = draftFromCyrillic(cyrillicText);
			const [best] = candidates;
			if (best) useCandidate(best);
		} catch {
			draftError = true;
			candidates = null;
		} finally {
			drafting = false;
		}
	}

	function useCandidate(c: DraftCandidate) {
		value = c.script;
		drafted = true;
	}
</script>

<fieldset class="script-input" {disabled} aria-describedby="{id}-status">
	<legend>{L.label}</legend>

	<!-- form points at no form, so the page's form does not post the mode -->
	<div class="modes" role="radiogroup" aria-label={L.modeGroup}>
		{#each [['roman', L.modeRoman], ['keyboard', L.modeKeyboard]] as [m, text] (m)}
			<label>
				<input type="radio" name="{id}-mode" form="{id}-none" bind:group={mode} value={m} />
				{text}
			</label>
		{/each}
	</div>

	{#if mode === 'roman'}
		<div class="field">
			<label for="{id}-roman">{L.romanInput}</label>
			<input
				id="{id}-roman"
				name={romanName}
				class="roman"
				type="text"
				lang="mn-Latn"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				value={romanText}
				oninput={(e) => setRoman(e.currentTarget.value)}
				bind:this={romanEl}
				aria-invalid={romanError !== null}
				aria-describedby="{id}-roman-hint {id}-roman-error"
			/>
			<p id="{id}-roman-hint" class="hint">{L.romanHint}</p>
			<p id="{id}-roman-error" class="error" aria-live="polite">
				{#if romanError}
					{L.romanError(charName(romanError.char), romanError.offset + 1)}
				{:else if value !== '' && canonical === null}
					{L.romanNone}
				{/if}
			</p>
			<div class="keys" role="group" aria-label={L.helperGroup}>
				{#each ROMAN_KEYS as key (key)}
					<button
						type="button"
						aria-label={L.helperKey(key)}
						title={L.helperKey(key)}
						onmousedown={(e) => e.preventDefault()}
						onclick={() => insertKey(key)}
					>
						{key}
						{#if key === '-'}<small>MVS</small>{:else if /\d/.test(key)}<small>FVS{key}</small>{/if}
					</button>
				{/each}
			</div>
		</div>
	{:else}
		<div class="field">
			<label for="{id}-keyboard">{L.keyboardInput}</label>
			<input
				id="{id}-keyboard"
				class="script"
				type="text"
				lang="mn-Mong"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				{value}
				oninput={(e) => setScript(e.currentTarget.value)}
				onpaste={pasteScript}
				{@attach keyboard}
				aria-describedby="{id}-keyboard-hint"
			/>
			<p id="{id}-keyboard-hint" class="hint">{L.keyboardHint}</p>
			<label class="layout">
				{L.layout}
				<select bind:value={layoutId}>
					{#each layouts as l (l.id)}
						<option value={l.id}>{L.layoutName(l.id, l.name)}</option>
					{/each}
					<option value="system">{L.layoutSystem}</option>
				</select>
			</label>
		</div>
	{/if}

	<section class="preview" aria-labelledby="{id}-preview">
		<svelte:element this={heading} id="{id}-preview" class="heading">{L.preview}</svelte:element>
		{#if value === ''}
			<p class="hint">{L.previewEmpty}</p>
		{:else}
			<div class="written" role="img" aria-label={L.previewAlt(canonical ?? show(value))}>
				<span class="bichig" lang="mn-Mong" aria-hidden="true">{value}</span>
			</div>
			<dl>
				<dt>{L.romanization}</dt>
				<dd><code lang="mn-Latn">{canonical ?? '—'}</code></dd>
				<dt>{L.codePoints}</dt>
				<dd>
					<ol class="cells">
						{#each cells as c (c.index)}
							<li class={['cell', cellSeverity[c.index]]}>
								<span class="glyph" lang="mn-Mong" aria-hidden="true">{c.glyph ?? ''}</span>
								<code>{c.hex}</code>
								{#if c.name}<span class="name">{c.name}</span>{/if}
							</li>
						{/each}
					</ol>
				</dd>
			</dl>
		{/if}
	</section>

	<section class="checks" aria-labelledby="{id}-checks">
		<svelte:element this={heading} id="{id}-checks" class="heading">{L.checks}</svelte:element>
		<div id="{id}-status" aria-live="polite">
			{#if value !== '' && list.length === 0}
				<p class="clean">{L.clean}</p>
			{:else if list.length > 0}
				<ul>
					{#each list as f, i (`${f.rule}:${f.start}:${f.end}:${i}`)}
						<li class={['finding', f.severity]}>
							<strong>{L.severity[f.severity]}</strong>
							<span>{message(f)}</span>
							{#if f.fix !== undefined}
								<button type="button" onclick={() => fix(f)}>
									{L.fix}: {change(f)}
								</button>
							{/if}
						</li>
					{/each}
				</ul>
				{#if fixable.length > 1}
					<button type="button" class="fix-all" onclick={fixAll}>{L.fixAll}</button>
				{/if}
			{/if}
		</div>
	</section>

	{#if draft}
		<section class="draft" aria-labelledby="{id}-draft">
			<svelte:element this={heading} id="{id}-draft" class="heading">{L.draft}</svelte:element>
			<div class="draft-form">
				<label for="{id}-cyrillic">{L.draftInput}</label>
				<input
					id="{id}-cyrillic"
					type="text"
					lang="mn-Cyrl"
					autocomplete="off"
					bind:value={cyrillicText}
					onkeydown={(e) => {
						// Enter would submit the page's form around this field.
						if (e.key !== 'Enter' || e.isComposing) return;
						e.preventDefault();
						if (canDraft) void makeDraft();
					}}
				/>
				<button type="button" disabled={!canDraft} onclick={makeDraft}>
					{drafting ? L.drafting : L.draftButton}
				</button>
			</div>
			<div aria-live="polite">
				{#if draftError}
					<p class="error">{L.draftFailed}</p>
				{:else if candidates !== null && candidates.length === 0}
					<p class="hint">{L.draftNone}</p>
				{/if}
				{#if drafted}
					<div class="notice">
						<p>{L.draftNotice}</p>
						<button type="button" onclick={() => (drafted = false)} disabled={hasError(list)}>
							{L.draftConfirm}
						</button>
					</div>
				{/if}
			</div>
			{#if candidates && candidates.length > 1}
				<h4>{L.draftOthers}</h4>
				<ul class="candidates">
					{#each candidates as c (c.script)}
						<li>
							<button
								type="button"
								aria-label={L.draftUse(c.roman || show(c.script))}
								aria-pressed={c.script === value}
								onclick={() => useCandidate(c)}
							>
								<span class="bichig small" lang="mn-Mong" aria-hidden="true">{c.script}</span>
								<code lang="mn-Latn">{c.roman || show(c.script)}</code>
							</button>
							<span class="hint">
								{L.provenance[c.provenance]}{#if c.verbForm}; {L.verbForm}{/if}
							</span>
						</li>
					{/each}
				</ul>
			{:else if candidates?.[0]}
				<p class="hint">
					{L.provenance[candidates[0].provenance]}{#if candidates[0].verbForm}; {L.verbForm}{/if}
				</p>
			{/if}
		</section>
	{/if}

	{#if name}
		<input type="hidden" {name} {value} />
	{/if}
</fieldset>

<style>
	.script-input {
		--_ink: var(--color-ink, #14110d);
		--_dim: var(--color-dim, #6a6355);
		--_line: var(--color-hairline, #14110d24);
		--_edge: var(--color-edge, #14110d80);
		--_wash: var(--color-wash, #14110d0f);
		--_acc: var(--color-acc, #6d28d9);
		--_error: var(--color-danger, #b3221f);
		--_warn: var(--color-warn, #845600);
		--_ok: var(--color-ok, #1d6b38);
		--_mongol: var(--font-mongol, 'Noto Sans Mongolian', sans-serif);
		display: grid;
		gap: 1rem;
		min-inline-size: 0;
		margin: 0;
		padding: 1rem;
		border: 1px solid var(--_line);
		border-radius: 0.5rem;
		color: var(--_ink);
	}
	legend {
		padding-inline: 0.25rem;
		font-weight: 600;
	}
	.heading {
		margin: 0 0 0.5rem;
		font-size: 0.875rem;
		font-weight: 600;
	}
	p {
		margin: 0;
	}
	.modes {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}
	.modes label {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}
	.field {
		display: grid;
		gap: 0.375rem;
	}
	input[type='text'],
	select {
		min-inline-size: 0;
		padding: 0.5rem 0.625rem;
		border: 1px solid var(--_edge);
		border-radius: 0.375rem;
		background: transparent;
		color: inherit;
		font: inherit;
	}
	input[type='text']:focus-visible,
	select:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--_acc);
		outline-offset: 2px;
	}
	input[aria-invalid='true'] {
		border-color: var(--_error);
	}
	.script {
		font-family: var(--_mongol);
		font-size: 1.25rem;
	}
	.hint {
		color: var(--_dim);
		font-size: 0.875rem;
	}
	.error {
		color: var(--_error);
		font-size: 0.875rem;
	}
	/* Hidden while empty, not removed: a live region that is not rendered
	   when its first message arrives may never announce it. */
	.error:empty {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.layout {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
	}
	button {
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--_line);
		border-radius: 0.375rem;
		background: var(--_wash);
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
		opacity: 0.55;
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	.keys button {
		display: inline-grid;
		justify-items: center;
		min-inline-size: 2.75rem;
		min-block-size: 2.75rem;
		padding: 0.25rem 0.5rem;
		font-size: 1.125rem;
		line-height: 1.1;
	}
	.keys small {
		color: var(--_dim);
		font-size: 0.625rem;
	}
	.written {
		display: flex;
		padding: 0.75rem;
		border-radius: 0.375rem;
		background: var(--_wash);
		overflow-x: auto;
	}
	.bichig {
		writing-mode: vertical-lr;
		text-orientation: mixed;
		font-family: var(--_mongol);
		font-size: var(--script-input-size, 2.5rem);
		line-height: 1.1;
	}
	.bichig.small {
		font-size: 1.5rem;
	}
	dl {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		gap: 0.5rem 1rem;
		margin: 0.75rem 0 0;
		font-size: 0.875rem;
	}
	dt {
		color: var(--_dim);
	}
	dd {
		margin: 0;
		min-inline-size: 0;
	}
	.cells {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cell {
		display: grid;
		justify-items: center;
		gap: 0.125rem;
		min-inline-size: 3.75rem;
		padding: 0.25rem;
		border: 1px solid var(--_line);
		border-radius: 0.25rem;
	}
	.cell .glyph {
		display: grid;
		place-items: center;
		inline-size: 1.75rem;
		block-size: 1.75rem;
		font-family: var(--_mongol);
		font-size: 1.25rem;
	}
	.cell .glyph:empty {
		border: 1px dashed var(--_line);
		border-radius: 0.25rem;
	}
	.cell code {
		font-size: 0.75rem;
	}
	.cell .name {
		color: var(--_dim);
		font-size: 0.75rem;
	}
	.cell.error {
		border-color: var(--_error);
	}
	.cell.warning {
		border-color: var(--_warn);
	}
	.checks ul,
	.candidates {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.finding {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.5rem;
		padding-inline-start: 0.625rem;
		border-inline-start: 3px solid var(--_line);
		font-size: 0.875rem;
	}
	.finding.error {
		border-color: var(--_error);
	}
	.finding.error strong {
		color: var(--_error);
	}
	.finding.warning {
		border-color: var(--_warn);
	}
	.finding.warning strong {
		color: var(--_warn);
	}
	.finding button {
		font-size: 0.8125rem;
	}
	.clean {
		color: var(--_ok);
		font-size: 0.875rem;
	}
	.fix-all {
		margin-block-start: 0.5rem;
	}
	.draft-form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.draft-form input {
		flex: 1 1 10rem;
	}
	.notice {
		display: grid;
		justify-items: start;
		gap: 0.5rem;
		margin-block-start: 0.75rem;
		padding: 0.75rem;
		border-inline-start: 3px solid var(--_warn);
		background: var(--_wash);
		font-size: 0.875rem;
	}
	.draft h4 {
		margin-block-start: 0.75rem;
	}
	.candidates li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.candidates button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.candidates button[aria-pressed='true'] {
		border-color: var(--_acc);
	}
</style>
