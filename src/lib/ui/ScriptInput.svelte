<!--
	A field for one bichig spelling: typed as romanization or on a bichig
	keyboard, or drafted from Cyrillic, with the result drawn large beside the
	field. What a reader needs is in view: the spelling as written, one line
	to type in, the letters a phone keyboard lacks, a plain word on whether it
	is right, and a fix. The romanization, the code points and every finding
	of the linter wait under "Details" for those who look.

	value      bindable; the canonical script string
	valid      bindable, read-only: non-empty, no error, not an unconfirmed draft
	roman      bindable, read-only: value's romanization, '' when it has none
	mode       bindable; 'roman' | 'keyboard'
	layoutId   bindable; a typepad layout id, or 'system' for the OS keyboard
	cyrillic   starting text for "Draft from Cyrillic"
	draft      show the draft (true)
	name       when set, a hidden input posts value under this name
	romanName  when set, the romanization field posts under this name, so a
	           form still works without JavaScript (the server reads it then)
	lintLocale the linter's language for its findings ('en')
	disabled
	labels     any of ScriptInputLabels, English by default. Labels written
	           in bichig stand as columns, and the parts of the field follow
	           one another along the line, as on the bichig site.
	level      the level of its headings (3), one under the heading it
	           stands under
	example    the faint spelling the card shows while nothing is typed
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
	import { scriptHtml } from './html';
	import Icon from './Icon.svelte';

	type Props = {
		value?: string;
		valid?: boolean;
		roman?: string;
		mode?: 'roman' | 'keyboard';
		layoutId?: string;
		/** Given by the page (its own Cyrillic field): the draft starts from it, with no field of its own. */
		cyrillic?: string;
		draft?: boolean;
		name?: string;
		romanName?: string;
		lintLocale?: Locale;
		disabled?: boolean;
		labels?: Partial<ScriptInputLabels>;
		level?: 2 | 3 | 4 | 5;
		example?: string;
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
		lintLocale = 'en',
		disabled = false,
		labels = {},
		level = 3,
		example = 'mongγul bičig'
	}: Props = $props();

	const id = $props.id();
	const heading = $derived(`h${level}`);
	const L = $derived({ ...DEFAULT_LABELS, ...labels });
	/** Bichig words stand as columns; the field's parts then follow along the line. */
	const up = $derived(/[ᠠ-᢯]/u.test(L.label));
	const mongol = $derived(up ? 'mongol' : undefined);
	/** The Cyrillic of each bichig word, for screen readers. */
	const T = $derived<Partial<ScriptInputLabels>>(labels.twin ?? {});
	const choices = $derived([
		...LAYOUTS.filter((l) => l.script === 'uigar').map((l) => ({
			id: l.id,
			text: L.layoutName(l.id, l.name),
			twin: T.layoutName?.(l.id, l.name)
		})),
		{ id: 'system', text: L.layoutSystem, twin: T.layoutSystem }
	]);
	const LETTERS = ROMAN_KEYS.filter((k) => !/^[-\d]$/.test(k));
	const MARKS = ROMAN_KEYS.filter((k) => /^[-\d]$/.test(k));
	const exampleScript = $derived(
		example
			.split(' ')
			.map((word) => {
				const p = parseRoman(word);
				return p.ok ? p.script : '';
			})
			.join(' ')
	);

	// What was last typed as romanization and the script it gave; when value
	// changes from elsewhere the field shows value's own romanization instead.
	let typed = $state({ text: '', script: '' });
	const canonical = $derived(romanize(value));
	const romanText = $derived(typed.script === value ? typed.text : (canonical ?? ''));
	const parsed = $derived(parseRoman(romanText));
	const romanError = $derived(mode === 'roman' && !parsed.ok ? parsed : null);

	const list = $derived(findings(value, lintLocale));
	const fixable = $derived(list.filter((f) => f.fix !== undefined));
	const errors = $derived(list.filter((f) => f.severity === 'error'));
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
	let marksOpen = $state(false);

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

	let cyrillicText = $derived(cyrillic ?? '');
	let drafting = $state(false);
	const canDraft = $derived(!drafting && cyrillicText.trim() !== '');
	const waiting = $derived(!drafting && cyrillicText.trim() === '');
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

	// In a dialog on a phone what opens is below what is seen.
	const opened = (e: Event & { currentTarget: HTMLDetailsElement }) => {
		if (e.currentTarget.open && e.currentTarget.closest('dialog'))
			e.currentTarget.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'smooth' });
	};

	/** The one line under the field: what is wrong, or that nothing is. */
	type Status = { tone: 'ok' | 'bad' | 'warn' | 'none'; text: string; twin?: string };
	const status = $derived.by((): Status => {
		if (romanError) {
			const [char, at] = [charName(romanError.char), romanError.offset + 1];
			return { tone: 'bad', text: L.romanError(char, at), twin: T.romanError?.(char, at) };
		}
		if (value === '') return { tone: 'none', text: '' };
		if (mode === 'roman' && canonical === null) {
			return { tone: 'bad', text: L.romanNone, twin: T.romanNone };
		}
		if (errors.length > 0 || list.length > 0) {
			const tone = errors.length > 0 ? 'bad' : 'warn';
			return up
				? { tone, text: L.problem, twin: T.problem }
				: { tone, text: message(errors[0] ?? list[0]) };
		}
		return { tone: 'ok', text: L.clean, twin: T.clean };
	});
</script>

<!-- A word of the field's own: in bichig, standing, with its Cyrillic for screen readers. -->
{#snippet say(text: string, twin?: string)}
	{#if up}
		<span lang="mn-Mong" aria-hidden={twin ? 'true' : undefined}>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
			{@html scriptHtml(text)}
		</span>
		{#if twin}<span class="vh" lang="mn-Cyrl">{twin}</span>{/if}
	{:else}
		{text}
	{/if}
{/snippet}

<fieldset class={['script-input', up ? 'up' : 'across']} {disabled} aria-describedby="{id}-status">
	<legend class={['legend', up && 'vh']}>{up ? (T.label ?? L.label) : L.label}</legend>
	{#if up}
		<!-- A legend will not stand in a row of columns; this does, and the legend is read. -->
		<p class="legend mongol" aria-hidden="true">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by scriptHtml -->
			<span lang="mn-Mong">{@html scriptHtml(L.label)}</span>
		</p>
	{/if}

	<!-- The spelling as it will stand; before one is typed, an example, faint,
	     so the card is never bare and never changes size. -->
	<div
		class={['card', value === '' && 'empty']}
		role="img"
		aria-label={value === '' ? L.previewEmpty : L.previewAlt(canonical ?? show(value))}
	>
		<span class="bichig" lang="mn-Mong" aria-hidden="true">{value || exampleScript}</span>
	</div>

	<div class="work">
		<!-- form points at no form, so the page's form does not post the mode -->
		<div class="modes" role="radiogroup" aria-label={L.modeGroup}>
			{#each [['roman', L.modeRoman], ['keyboard', L.modeKeyboard]] as [m, text] (m)}
				<label class={['mode', mode === m && 'on']}>
					<input type="radio" name="{id}-mode" form="{id}-none" bind:group={mode} value={m} />
					<span class={mongol}>
						{@render say(text, m === 'roman' ? T.modeRoman : T.modeKeyboard)}
					</span>
				</label>
			{/each}
		</div>

		{#if mode === 'roman'}
			<div class="line">
				<label class={['label', mongol]} for="{id}-roman">
					{@render say(L.romanInput, T.romanInput)}
				</label>
				<div class="entry">
					<input
						id="{id}-roman"
						name={romanName}
						class="roman"
						type="text"
						lang="mn-Latn"
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
						enterkeyhint="done"
						placeholder={example}
						value={romanText}
						oninput={(e) => setRoman(e.currentTarget.value)}
						bind:this={romanEl}
						aria-invalid={status.tone === 'bad'}
						aria-describedby="{id}-roman-hint {id}-status"
					/>
					<div class="keys" role="group" aria-label={L.helperGroup}>
						{#each LETTERS as key (key)}
							<button
								type="button"
								class="key"
								aria-label={L.helperKey(key)}
								onmousedown={(e) => e.preventDefault()}
								onclick={() => insertKey(key)}
							>
								{key}
							</button>
						{/each}
						<button
							type="button"
							class="key more"
							aria-expanded={marksOpen}
							aria-controls="{id}-marks"
							onclick={() => (marksOpen = !marksOpen)}
						>
							<span class="dots" aria-hidden="true">···</span>
							<span class="vh">{L.marks}</span>
						</button>
					</div>
					<div id="{id}-marks" class="keys marks" hidden={!marksOpen}>
						{#each MARKS as key (key)}
							<button
								type="button"
								class="key mark"
								aria-label={L.helperKey(key)}
								onmousedown={(e) => e.preventDefault()}
								onclick={() => insertKey(key)}
							>
								<span>{key}</span>
								<small aria-hidden="true">{key === '-' ? L.markJoin : L.markForm}</small>
							</button>
						{/each}
					</div>
				</div>
			</div>
		{:else}
			<div class="line">
				<label class={['label', mongol]} for="{id}-keyboard">
					{@render say(L.keyboardInput, T.keyboardInput)}
				</label>
				<div class="entry">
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
						aria-invalid={status.tone === 'bad'}
						aria-describedby="{id}-keyboard-hint {id}-status"
					/>
					{#if up}
						<!-- Bichig cannot stand in a select's list. -->
						<div class="layout" role="radiogroup" aria-label={T.layout ?? L.layout}>
							<span class="mongol">{@render say(L.layout)}</span>
							<div class="modes">
								{#each choices as c (c.id)}
									<label class={['mode', layoutId === c.id && 'on']}>
										<input
											type="radio"
											name="{id}-layout"
											form="{id}-none"
											bind:group={layoutId}
											value={c.id}
										/>
										<span class="mongol">{@render say(c.text, c.twin)}</span>
									</label>
								{/each}
							</div>
						</div>
					{:else}
						<label class="layout">
							<span>{L.layout}</span>
							<select bind:value={layoutId}>
								{#each choices as c (c.id)}<option value={c.id}>{c.text}</option>{/each}
							</select>
						</label>
					{/if}
				</div>
			</div>
		{/if}

		<div class="notes">
			{#if mode === 'roman'}
				<p id="{id}-roman-hint" class={['hint', 'how', mongol]}>
					{@render say(L.romanHint, T.romanHint)}
				</p>
			{:else}
				<p id="{id}-keyboard-hint" class={['hint', 'how', mongol]}>
					{@render say(L.keyboardHint, T.keyboardHint)}
				</p>
			{/if}

			<!-- Always there, so a message that arrives is read out, and nothing jumps. -->
			<div id="{id}-status" class={['status', status.tone]} aria-live="polite">
				{#if status.tone !== 'none'}
					<span class="sign" aria-hidden="true">{status.tone === 'ok' ? '✓' : '!'}</span>
					<span class={['said', mongol]}>{@render say(status.text, status.twin)}</span>
					{#if fixable.length > 0}
						<button type="button" class="act" onclick={fixAll}>
							<span class={mongol}>
								{@render say(
									fixable.length > 1 ? L.fixAll : L.fix,
									fixable.length > 1 ? T.fixAll : T.fix
								)}
							</span>
						</button>
					{/if}
				{/if}
			</div>

			{#if draft}
				<div class="draft">
					{#if cyrillic === undefined}
						<div class="line">
							<label class={['label', mongol]} for="{id}-cyrillic">
								{@render say(L.draftInput, T.draftInput)}
							</label>
							<input
								id="{id}-cyrillic"
								class="cyrillic"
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
						</div>
					{/if}
					<button
						type="button"
						class="act draw"
						disabled={!canDraft}
						aria-describedby={waiting ? `${id}-draft-waiting` : undefined}
						onclick={makeDraft}
					>
						<span class={mongol}>
							{@render say(drafting ? L.drafting : L.draft, drafting ? T.drafting : T.draft)}
						</span>
						{#if cyrillic && !up}<span class="from" lang="mn-Cyrl">{cyrillic}</span>{/if}
					</button>
					{#if waiting}
						<p id="{id}-draft-waiting" class={['hint', mongol]}>
							{@render say(L.draftWaiting, T.draftWaiting)}
						</p>
					{/if}
					<div class="said-draft" aria-live="polite">
						{#if draftError}
							<p class={['bad', mongol]}>{@render say(L.draftFailed, T.draftFailed)}</p>
						{:else if candidates !== null && candidates.length === 0}
							<p class={['hint', mongol]}>{@render say(L.draftNone, T.draftNone)}</p>
						{/if}
						{#if drafted}
							<div class="notice">
								<p class={mongol}>{@render say(L.draftNotice, T.draftNotice)}</p>
								<button
									type="button"
									class="act solid"
									onclick={() => (drafted = false)}
									disabled={hasError(list)}
								>
									<span class={mongol}>{@render say(L.draftConfirm, T.draftConfirm)}</span>
								</button>
							</div>
						{/if}
					</div>
					{#if candidates && candidates.length > 1}
						<div class="others" role="group" aria-label={L.draftOthers}>
							<p class={['hint', mongol]}>{@render say(L.draftOthers, T.draftOthers)}</p>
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
										</button>
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				</div>
			{/if}

			<details class="more-info" ontoggle={opened}>
				<summary>
					<Icon name="chevron-right" size={16} />
					<span class={mongol}>{@render say(L.details, T.details)}</span>
				</summary>
				<div class="info">
					<p class={['hint', mongol]}>{@render say(L.marksHint, T.marksHint)}</p>
					{#if value !== ''}
						<section aria-labelledby="{id}-preview">
							<svelte:element this={heading} id="{id}-preview" class={['heading', mongol]}>
								{@render say(L.preview, T.preview)}
							</svelte:element>
							<dl>
								<dt class={mongol}>{@render say(L.romanization, T.romanization)}</dt>
								<dd><code lang="mn-Latn">{canonical ?? '—'}</code></dd>
								<dt class={mongol}>{@render say(L.codePoints, T.codePoints)}</dt>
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
						</section>
					{/if}
					<section aria-labelledby="{id}-checks">
						<svelte:element this={heading} id="{id}-checks" class={['heading', mongol]}>
							{@render say(L.checks, T.checks)}
						</svelte:element>
						{#if value !== '' && list.length === 0}
							<p class={['clean', mongol]}>{@render say(L.clean, T.clean)}</p>
						{:else if list.length > 0}
							<ul class="findings">
								{#each list as f, i (`${f.rule}:${f.start}:${f.end}:${i}`)}
									<li class={['finding', f.severity]}>
										<strong>{L.severity[f.severity]}</strong>
										<span>{message(f)}</span>
										{#if f.fix !== undefined}
											<button type="button" class="act" onclick={() => fix(f)}>
												{L.fix}: {change(f)}
											</button>
										{/if}
									</li>
								{/each}
							</ul>
						{:else}
							<p class="hint">{L.previewEmpty}</p>
						{/if}
					</section>
					{#if candidates?.[0]}
						<p class="hint">
							{L.provenance[candidates[0].provenance]}{#if candidates[0].verbForm}; {L.verbForm}{/if}
						</p>
					{/if}
				</div>
			</details>
		</div>
	</div>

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
		--_paper: var(--color-paper, #f5f2ea);
		--_acc: var(--color-acc, #6d28d9);
		--_on-acc: var(--color-on-acc, #f5f2ea);
		--_error: var(--color-danger, #b3221f);
		--_warn: var(--color-warn, #845600);
		--_ok: var(--color-ok, #1d6b38);
		--_mongol: var(--font-mongol, 'Noto Sans Mongolian', sans-serif);
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto auto;
		gap: 0.75rem 1rem;
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
		color: var(--_ink);
	}

	p {
		margin: 0;
	}

	.mongol {
		writing-mode: vertical-lr;
		text-orientation: mixed;
		font-family: var(--_mongol);
		font-weight: 400;
		line-height: 1.5;
	}

	.legend {
		grid-column: 1 / -1;
		float: left;
		width: 100%;
		padding: 0;
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.legend + * {
		clear: both;
	}

	/* ---------- the card: the spelling, large ---------- */

	.card {
		display: flex;
		align-self: start;
		justify-content: center;
		inline-size: 7.5rem;
		min-block-size: 11rem;
		padding: 1rem 0.75rem;
		border: 1px solid var(--_line);
		border-radius: 1rem;
		background: color-mix(in srgb, var(--_paper) 96%, var(--_acc));
		overflow: hidden;
	}

	.bichig {
		writing-mode: vertical-lr;
		text-orientation: mixed;
		font-family: var(--_mongol);
		line-height: 1.15;
	}

	.card .bichig {
		max-block-size: 16rem;
		color: var(--_ink);
		font-size: var(--script-input-size, 2.5rem);
	}

	.card.empty .bichig {
		opacity: 0.16;
	}

	.bichig.small {
		font-size: 1.5rem;
	}

	/* ---------- the work: switch, field, keys, status ---------- */

	.work {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-inline-size: 0;
	}

	.modes {
		display: inline-flex;
		flex-wrap: wrap;
		align-self: flex-start;
		max-inline-size: 100%;
		gap: 0.25rem;
		padding: 0.25rem;
		border-radius: 0.875rem;
		background: var(--_wash);
	}

	.mode {
		position: relative;
		display: inline-grid;
		place-items: center;
		min-block-size: 2.5rem;
		padding: 0.375rem 0.875rem;
		border-radius: 0.625rem;
		color: var(--_dim);
		font-size: 0.9375rem;
		cursor: pointer;
	}

	.mode.on {
		background: var(--_paper);
		box-shadow: inset 0 0 0 1px var(--_line);
		color: var(--_ink);
	}

	.mode input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.mode:has(input:focus-visible) {
		outline: 2px solid var(--_acc);
		outline-offset: 2px;
	}

	.line {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		min-inline-size: 0;
	}

	.label {
		font-size: 0.875rem;
		font-weight: 500;
	}

	.entry {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-inline-size: 0;
	}

	input[type='text'],
	select {
		min-inline-size: 0;
		block-size: 2.875rem;
		padding: 0 0.875rem;
		border: 1px solid var(--_edge);
		border-radius: var(--radius-md, 0.875rem);
		background: var(--color-sheet, #fbf9f4);
		color: inherit;
		/* 16px or more, or phones zoom the page in when it is focused. */
		font: inherit;
		font-size: 1.0625rem;
		transition: border-color 0.18s;
	}

	select {
		block-size: 2.5rem;
		font-size: 1rem;
	}

	input[type='text']:focus-visible,
	select:focus-visible {
		border-color: var(--_acc);
		outline: 2px solid var(--_acc);
		outline-offset: 0;
	}

	input[aria-invalid='true'] {
		border-color: var(--_error);
	}

	input::placeholder {
		color: color-mix(in srgb, var(--_ink) 30%, transparent);
		opacity: 1;
	}

	.script {
		font-family: var(--_mongol);
		font-size: 1.25rem;
	}

	.notes {
		display: contents;
	}

	.hint {
		color: var(--_dim);
		font-size: 0.875rem;
		line-height: 1.45;
	}

	.across .how {
		margin-block-start: -0.375rem;
	}

	.layout {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		color: var(--_dim);
		font-size: 0.875rem;
	}

	button {
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:disabled {
		cursor: default;
		opacity: 0.5;
	}

	button:focus-visible {
		outline: 2px solid var(--_acc);
		outline-offset: 2px;
	}

	.keys {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}

	.keys[hidden] {
		display: none;
	}

	/* Big enough for a thumb: these are the letters a phone keyboard lacks. */
	.key {
		display: inline-grid;
		place-items: center;
		min-inline-size: 2.75rem;
		min-block-size: 2.75rem;
		padding: 0 0.5rem;
		border: 1px solid var(--_line);
		border-radius: 0.75rem;
		background: var(--_paper);
		font-size: 1.1875rem;
		line-height: 1;
	}

	.key:hover {
		border-color: var(--_acc);
		color: var(--_acc);
	}

	.key:active {
		background: var(--_wash);
	}

	.key.more {
		color: var(--_dim);
		letter-spacing: 0.05em;
	}

	.key.more[aria-expanded='true'] {
		border-color: var(--_acc);
		color: var(--_acc);
	}

	.key.mark {
		gap: 0.125rem;
		padding: 0.25rem 0.5rem;
	}

	.key.mark small {
		color: var(--_dim);
		font-size: 0.6875rem;
	}

	.vh {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.625rem;
		min-block-size: 1.5rem;
		font-size: 0.9375rem;
	}

	.sign {
		display: grid;
		flex: none;
		place-items: center;
		inline-size: 1.25rem;
		block-size: 1.25rem;
		border-radius: 50%;
		color: var(--_on-acc);
		font-size: 0.75rem;
		font-weight: 700;
	}

	.status.ok {
		color: var(--_ok);
	}

	.status.ok .sign {
		background: var(--_ok);
	}

	.status.bad {
		color: var(--_error);
	}

	.status.bad .sign {
		background: var(--_error);
	}

	.status.warn {
		color: var(--_warn);
	}

	.status.warn .sign {
		background: var(--_warn);
	}

	.said {
		min-inline-size: 0;
	}

	.act {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-block-size: 2.5rem;
		padding: 0.375rem 0.875rem;
		border: 1px solid var(--_line);
		border-radius: 0.75rem;
		background: var(--_paper);
		color: var(--_ink);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	.act:hover:not(:disabled) {
		border-color: var(--_acc);
		color: var(--_acc);
	}

	.act.solid {
		border-color: var(--_acc);
		background: var(--_acc);
		color: var(--_on-acc);
	}

	.act.solid:hover:not(:disabled) {
		color: var(--_on-acc);
	}

	.draft {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		padding-block-start: 0.75rem;
		border-block-start: 1px solid var(--_line);
	}

	.draft .line {
		align-self: stretch;
	}

	.from {
		min-width: 0;
		color: var(--_dim);
		overflow-wrap: anywhere;
		font-weight: 400;
	}

	.bad {
		color: var(--_error);
		font-size: 0.875rem;
	}

	.notice {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		padding: 0.75rem 0.875rem;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--_warn) 12%, var(--_paper));
		color: var(--_ink);
		font-size: 0.875rem;
		line-height: 1.45;
	}

	.others {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.candidates {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.candidates button {
		display: grid;
		place-items: center;
		min-inline-size: 2.75rem;
		padding: 0.5rem;
		border: 1px solid var(--_line);
		border-radius: 0.75rem;
		background: var(--_paper);
	}

	.candidates button[aria-pressed='true'] {
		border-color: var(--_acc);
		color: var(--_acc);
	}

	.candidates .bichig {
		max-block-size: 7rem;
	}

	/* ---------- details, for those who look ---------- */

	.more-info summary {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-block-size: 2.75rem;
		padding-inline: 0.5rem 0.75rem;
		margin-inline-start: -0.5rem;
		border-radius: 0.75rem;
		color: var(--_ink);
		font-size: 0.875rem;
		font-weight: 500;
		list-style: none;
		cursor: pointer;
	}

	.more-info summary::-webkit-details-marker {
		display: none;
	}

	.more-info summary :global(svg) {
		flex: none;
		color: var(--_dim);
		transition: rotate 0.18s;
	}

	.more-info[open] > summary :global(svg) {
		rotate: 90deg;
	}

	.more-info summary:hover {
		background: var(--_wash);
	}

	.info {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	.heading {
		margin: 0 0 0.375rem;
		font-size: 0.875rem;
		font-weight: 600;
	}

	dl {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		gap: 0.5rem 1rem;
		margin: 0;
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
		border-radius: 0.375rem;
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

	.cell code,
	.cell .name {
		font-size: 0.75rem;
	}

	.cell .name {
		color: var(--_dim);
	}

	.cell.error {
		border-color: var(--_error);
	}

	.cell.warning {
		border-color: var(--_warn);
	}

	.findings {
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

	.finding .act {
		min-block-size: 2.25rem;
		font-size: 0.8125rem;
	}

	.clean {
		color: var(--_ok);
		font-size: 0.875rem;
	}

	/* ---------- a phone across: the card narrows, the work keeps its room ---------- */

	@media (width < 30rem) {
		.across {
			gap: 0.625rem 0.75rem;
		}

		.across .card {
			inline-size: 4.5rem;
			min-block-size: 9rem;
			padding: 0.75rem 0.25rem;
			border-radius: 0.875rem;
		}

		.across .card .bichig {
			font-size: min(var(--script-input-size, 2.5rem), 2rem);
		}

		.across .mode {
			padding-inline: 0.625rem;
		}

		.across dl {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.25rem;
		}

		.across dd {
			margin-block-end: 0.5rem;
		}
	}

	/* ---------- in bichig: the parts follow one another along the line ---------- */

	.up {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		block-size: 100%;
		max-block-size: 100%;
	}

	/* Along the canvas nothing gives up its width: the canvas scrolls instead. */
	.up > *,
	.up .work > *,
	.up .line > *,
	.up .draft > * {
		flex-shrink: 0;
	}

	.up .legend:not(.vh) {
		float: none;
		width: auto;
		max-block-size: 100%;
		font-size: 1.0625rem;
	}

	.up .card {
		inline-size: auto;
		min-inline-size: 5.5rem;
		min-block-size: min(14rem, 100%);
		max-block-size: 100%;
	}

	.up .card .bichig {
		max-block-size: 100%;
	}

	.up .work {
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		block-size: 100%;
	}

	.up .modes {
		flex-direction: column;
	}

	.up .mode {
		padding: 0.75rem 0.375rem;
	}

	.up .layout {
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	.up .layout .modes {
		flex-direction: row;
	}

	.up .line {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
		max-block-size: 100%;
	}

	.up .entry {
		inline-size: min(15rem, calc(100vw - var(--rail, 0px) - 9rem));
	}

	/* A column as tall as its words, up to the room there is: left to the
	   browser, a column in a fieldset is cut short and wraps into many. */
	.up .mongol {
		inline-size: max-content;
		max-inline-size: min(100%, 18rem);
	}

	.up .status {
		max-block-size: min(100%, 18rem);
	}

	.up .status {
		flex-direction: column;
		align-items: center;
		max-block-size: 100%;
	}

	.up .act {
		padding: 0.75rem 0.375rem;
	}

	.up .draft {
		flex-direction: row;
		padding: 0 0 0 1rem;
		border: 0;
		border-inline-start: 1px solid var(--_line);
		max-block-size: 100%;
	}

	.up .notice {
		flex-direction: row;
		align-items: flex-start;
		max-block-size: 100%;
	}

	.up .others {
		flex-direction: row;
	}

	.up .candidates {
		flex-direction: column;
	}

	.up .more-info {
		max-block-size: 100%;
	}

	.up .more-info summary {
		flex-direction: column;
		margin: 0;
		padding: 0.625rem 0.375rem;
		font-size: 1rem;
		font-weight: 400;
	}

	.up .more-info[open] > summary {
		align-self: flex-start;
	}

	/* Opened, what it holds stands in the columns after it. */
	.up .more-info[open] {
		display: flex;
		gap: 0.5rem;
	}

	.up .more-info[open]::details-content {
		display: flex;
		max-block-size: 100%;
	}

	.up .more-info .info,
	.up .more-info .info section {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		gap: 0.625rem;
		max-block-size: 100%;
	}

	.up .more-info dl {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.up .more-info dd code {
		writing-mode: vertical-lr;
	}

	.up .more-info .cells {
		display: grid;
		grid-template-columns: repeat(3, auto);
	}

	.up .more-info :is(.cell, .findings, .hint) {
		writing-mode: vertical-lr;
		text-orientation: mixed;
	}

	/* The letter over its name, its code point in a column beside them. */
	.up .more-info .cell {
		grid-template-areas: 'glyph name' 'code code';
		align-items: center;
		gap: 0;
		padding: 0.25rem 0.125rem;
	}

	.up .more-info .cell .glyph {
		grid-area: glyph;
	}

	.up .more-info .cell .name {
		grid-area: name;
	}

	.up .more-info .cell code {
		grid-area: code;
	}

	.up .more-info .findings {
		inline-size: 16rem;
	}

	.up .more-info .finding {
		padding-block-start: 0.625rem;
		padding-inline-start: 0;
		border-block-start: 3px solid var(--_line);
		border-inline-start: 0;
	}

	.up .more-info .finding.error {
		border-color: var(--_error);
	}

	.up .more-info .finding.warning {
		border-color: var(--_warn);
	}

	/* A tall window, in a page: the card, and beside it the switch over the
	   field over what is said of it, as across, so a form is one screen a part
	   and not a row of columns. `--form-room` is the height a page gives it. */
	@media (height >= 40rem) {
		.up:not(:global(dialog *)) {
			display: grid;
			grid-template-areas: 'legend card modes' 'legend card entry' 'legend card notes';
			grid-template-rows: auto auto auto;
			grid-template-columns: auto auto max-content;
			gap: 0.75rem;
			block-size: auto;
			max-block-size: none;
		}

		.up:not(:global(dialog *)) :is(.work, .line) {
			display: contents;
		}

		.up:not(:global(dialog *)) .legend.mongol {
			grid-area: legend;
		}

		.up:not(:global(dialog *)) .card {
			grid-area: card;
			align-self: stretch;
		}

		.up:not(:global(dialog *)) .modes {
			flex-direction: row;
			grid-area: modes;
			justify-self: start;
		}

		.up:not(:global(dialog *)) .line > .label {
			position: absolute;
			clip-path: inset(50%);
		}

		.up:not(:global(dialog *)) .entry {
			grid-area: entry;
		}

		.up:not(:global(dialog *)) .notes {
			display: flex;
			grid-area: notes;
			align-items: flex-start;
			gap: 0.625rem;
		}

		.up:not(:global(dialog *)) .notes .mongol {
			max-inline-size: max(9rem, min(18rem, calc(var(--form-room, var(--room)) - 18.5rem)));
		}
	}

	@media (width < 40rem) and (height >= 40rem) {
		.up:not(:global(dialog *)) .notes .mongol {
			max-inline-size: max(9rem, min(18rem, calc(var(--form-room, var(--room)) - 21.5rem)));
		}

		.up:not(:global(dialog *)) .card {
			min-inline-size: 4.5rem;
			padding-inline: 0.5rem;
		}

		.up:not(:global(dialog *)) .entry {
			inline-size: min(15rem, calc(100vw - var(--rail, 0px) - 2 * var(--space, 1rem) - 8.75rem));
		}
	}

	/* A dialog's title says what is typed: the legend is read, not shown again. */
	:global(dialog) .up p.legend {
		display: none;
	}

	:global(dialog) legend:not(.vh) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* In a dialog on a phone on its side there is room for one of the two: how
	   to type, until something is typed, then whether it is right. */
	@media (height < 34rem) {
		:global(dialog) .across .notes:has(.sign) .how {
			display: none;
		}

		:global(dialog) .across .card {
			min-block-size: 8rem;
			padding-block: 0.5rem;
		}

		:global(dialog) .across .card .bichig {
			max-block-size: calc(100dvh - 10rem);
			font-size: 2rem;
		}
	}

	/* In a dialog on a phone held upright, what is typed is in the first view:
	   the card, and beside it the switch over the field. */
	@media (width < 40rem) and (height >= 34rem) {
		:global(dialog) .up {
			flex: 1;
			align-items: stretch;
			align-self: flex-start;
			block-size: auto;
			min-inline-size: 0;
			max-block-size: none;
		}

		:global(dialog) .up .card {
			position: sticky;
			top: 0.25rem;
			align-self: start;
			block-size: min(26rem, calc(100dvh - 13rem));
			min-inline-size: 4.5rem;
			padding-inline: 0.5rem;
		}

		:global(dialog) .up .work {
			flex: 1;
			flex-wrap: wrap;
			block-size: auto;
			min-inline-size: 0;
		}

		:global(dialog) .up .modes {
			flex-direction: row;
		}

		:global(dialog) .up .line {
			display: contents;
		}

		:global(dialog) .up .line > .label {
			display: none;
		}

		:global(dialog) .up .entry {
			inline-size: 100%;
		}

		/* Opened, the details go on down the dialog, which scrolls only that way. */
		:global(dialog) .up .more-info[open] {
			inline-size: 100%;
			max-block-size: none;
		}

		:global(dialog) .up .more-info[open]::details-content {
			flex: 1;
			min-inline-size: 0;
			max-block-size: none;
		}

		:global(dialog) .up .more-info :is(.info, .info section, dl) {
			flex-wrap: wrap;
			min-inline-size: 0;
			max-block-size: none;
		}

		:global(dialog) .up .more-info .cells {
			grid-template-columns: repeat(2, auto);
		}
	}

	@media (width < 22.5rem) and (height >= 34rem) {
		:global(dialog) .up .layout {
			flex-wrap: wrap;
		}
	}
</style>
