<script lang="ts">
	// The fields of a person's name, for the setup and the account page. One types it in Cyrillic,
	// and the bichig, which is what is asked for, comes up beside it as the dictionary spells that
	// name; a name it lacks is guessed, and says so. Either can be changed for another reading, or
	// pressed and written by hand on the bichig keyboard, in a dialog. The family and the middle
	// name, which the setup does not ask for, and the name in Latin letters, which few give, are
	// folded. Without JavaScript the bichig is typed in romanization.
	import { onMount, untrack } from 'svelte';
	import { romanize } from '#lib/bichig/roman.ts';
	import {
		NAME_PARTS,
		normalizePart,
		SCRIPTS,
		type NamePart,
		type Script
	} from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import { debounce, Latest } from '#lib/ui/combobox.ts';
	import Dialog from '#lib/ui/Dialog.svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { lintLocale } from '#lib/ui/script-labels.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import { spoken, tooltip } from '#lib/ui/words.ts';
	import {
		differingPart,
		fieldError,
		nameInputLabels,
		PART_LABEL,
		type NameError,
		type NameValues
	} from './name.ts';
	import { readingsOf, type Reading } from './spell.ts';

	type Props = {
		/** The name as it is in the fields, for whoever shows it elsewhere. */
		typed?: NameValues;
		/** The name as it is stored, each bichig with the Cyrillic it goes with. */
		stored: NameValues;
		/** What was sent in its place and refused, and why. */
		sent?: NameValues;
		errors?: readonly NameError[];
		/** The parts of the name it asks for. */
		parts?: readonly NamePart[];
	};

	let { typed = $bindable(), stored, sent, errors = [], parts = NAME_PARTS }: Props = $props();

	const id = $props.id();
	const vertical = isVertical();

	const values = $derived(sent ?? stored);
	const fields = $derived.by(() => {
		const state = $state({ ...values });
		return state;
	});
	$effect(() => {
		typed = { ...fields };
	});

	let enhanced = $state(false);
	onMount(() => {
		enhanced = true;
		return () => NAME_PARTS.forEach((part) => asks[part].cancel());
	});
	// What was typed before the page could answer, or sent before the bichig had come.
	$effect(() => {
		const missing = NAME_PARTS.map((part) => values[`bichig.${part}`] === '');
		untrack(() =>
			NAME_PARTS.forEach((part, i) => {
				// Before an answer the page has none for a moment, and the fields are then as they began.
				if (missing[i]) asks[part](fields[`cyrillic.${part}`]);
				else asks[part].cancel();
			})
		);
	});

	const changed = (field: keyof NameValues) => fields[field] !== values[field];
	/** What the server refused stands until it is changed, or what it comes of is. */
	const refused = (field: keyof NameValues) => {
		const [script, part] = field.split('.') as [Script, NamePart];
		if (changed(field) || (script === 'bichig' && changed(`cyrillic.${part}`))) return undefined;
		// Either of the two is enough.
		if (part === 'father' && changed(`${script}.family`)) return undefined;
		return fieldError(errors, field);
	};
	/** One name to the server too: a small letter, or a space after it, makes no other. */
	const same = (a: string | undefined, b: string) =>
		normalizePart('cyrillic', a) === normalizePart('cyrillic', b);
	/**
	 * The bichig a part stands in. A stored one goes when its Cyrillic is emptied, which is how a
	 * part is taken out; with all of the Cyrillic emptied, the name is left in bichig alone. Without
	 * JavaScript it is a field of its own, emptied by hand.
	 */
	const bichigOf = (part: NamePart) => {
		const [cyrillic, bichig] = [`cyrillic.${part}`, `bichig.${part}`] as const;
		const emptied = enhanced && fields[cyrillic].trim() === '' && stored[cyrillic] !== '';
		const rest = NAME_PARTS.some((one) => fields[`cyrillic.${one}`].trim() !== '');
		return emptied && rest && fields[bichig] === stored[bichig] ? '' : fields[bichig];
	};
	/** That, or, where the server said the parts differ, how this one does as the fields stand now. */
	const wrong = (field: keyof NameValues) => {
		const part = field.split('.')[1] as NamePart;
		const now = { ...fields, [`bichig.${part}`]: bichigOf(part) };
		const differ = errors.some((e) => e.code === 'parts-differ');
		return refused(field) ?? (differ ? differingPart(now, field) : undefined);
	};
	/** The bichig comes of the Cyrillic: with neither, it is the Cyrillic that is asked for. */
	const askedInCyrillic = (part: NamePart) => enhanced && fields[`cyrillic.${part}`].trim() === '';
	const error = (field: keyof NameValues) => {
		const [script, part] = field.split('.') as [string, NamePart];
		if (script === 'bichig' && askedInCyrillic(part)) return undefined;
		if (script === 'cyrillic' && askedInCyrillic(part))
			return wrong(field) ?? wrong(`bichig.${part}`);
		return wrong(field);
	};
	/**
	 * Whether something is in these fields, stored or sent, so that they are not folded. What is typed
	 * does not count: no fold shuts on a field while it is being written in.
	 */
	const inUse = (scripts: readonly Script[], parts: readonly NamePart[]) =>
		[stored, values].some((name) =>
			scripts.some((script) => parts.some((part) => name[`${script}.${part}`] !== ''))
		);

	/** The readings of each part's Cyrillic. */
	let readings = $state.raw<Partial<Record<NamePart, Reading[]>>>({});
	/** The Cyrillic they are the readings of. */
	let read = $state.raw<Partial<Record<NamePart, string>>>({});
	/** The reading that stands for a part now, unless it was stored or written by hand. */
	const source = (part: NamePart) =>
		readings[part]?.find((one) => one.script === fields[`bichig.${part}`]);
	/** The stored bichig stands, and another name is typed for it: it may be that of the old one. */
	const doubtful = (part: NamePart) => {
		const [cyrillic, bichig] = [`cyrillic.${part}`, `bichig.${part}`] as const;
		const stands = fields[bichig] !== '' && fields[bichig] === stored[bichig];
		return stands && fields[cyrillic].trim() !== '' && !same(fields[cyrillic], stored[cyrillic]);
	};
	/**
	 * What is sent for a part: not the reading of what was typed before, while the new one is still
	 * to come. The server then misses it, and nobody has the bichig of another name.
	 */
	const given = (part: NamePart) =>
		!same(read[part], fields[`cyrillic.${part}`]) && (source(part) || doubtful(part))
			? ''
			: bichigOf(part);
	const others = (part: NamePart) =>
		(readings[part] ?? []).filter((one) => one.script !== fields[`bichig.${part}`]).slice(0, 3);

	function reader(part: NamePart) {
		const latest = new Latest((cyrillic: string, signal: AbortSignal) =>
			Promise.all([
				readingsOf(cyrillic, signal),
				readingsOf(doubtful(part) ? stored[`cyrillic.${part}`] : '', signal)
			])
		);
		async function ask(cyrillic: string) {
			const answer = await latest.ask(cyrillic);
			if (answer === null) return;
			const [found, before] = answer;
			// A reading gives way to that of the new name, a stored one too. What was written by hand
			// stays, and the reading is then one to choose.
			const stands = fields[`bichig.${part}`];
			const another = !same(read[part], cyrillic);
			const follows =
				!stands || (another && (!!source(part) || before.some((one) => one.script === stands)));
			readings = { ...readings, [part]: found };
			read = { ...read, [part]: cyrillic };
			if (!follows) return;
			const own = same(cyrillic, stored[`cyrillic.${part}`]) ? stored[`bichig.${part}`] : '';
			fields[`bichig.${part}`] = own || (found[0]?.script ?? '');
		}
		return debounce((cyrillic: string) => void ask(cyrillic), 160);
	}
	const asks = Object.fromEntries(NAME_PARTS.map((part) => [part, reader(part)])) as Record<
		NamePart,
		ReturnType<typeof reader>
	>;

	/** The part being written by hand, and what is written. */
	let hand = $state<NamePart>('given');
	let written = $state('');
	let writing = $state(false);
	const nothing = $derived(written.trim() === '' && bichigOf(hand) === '');
	const labels = nameInputLabels(m.account_inBichig);

	function write(part: NamePart) {
		hand = part;
		written = bichigOf(part);
		writing = true;
	}

	function take() {
		if (nothing) return;
		fields[`bichig.${hand}`] = written.trim();
		writing = false;
	}

	const ORDER = ['given', 'father', 'family', 'middle'] as const;
	const EXAMPLE: Record<NamePart, string> = {
		given: 'Болд',
		middle: 'Энх',
		father: 'Дорж',
		family: 'Боржигин'
	};
</script>

{#snippet text(script: 'cyrillic' | 'latin', part: NamePart)}
	<TextField
		label={PART_LABEL[part]}
		name="{script}.{part}"
		bind:value={fields[`${script}.${part}`]}
		error={error(`${script}.${part}`)}
		lang={script === 'cyrillic' ? 'mn-Cyrl' : 'mn-Latn'}
		placeholder={script === 'cyrillic' ? EXAMPLE[part] : undefined}
		autocomplete="off"
		autocapitalize="words"
		spellcheck="false"
		maxlength={80}
		oninput={script === 'cyrillic'
			? (event: Event & { currentTarget: HTMLInputElement }) =>
					asks[part](event.currentTarget.value)
			: undefined}
	/>
{/snippet}

<!-- A part of the name as one types it, and as it stands in bichig. Nothing is drawn round the
     word: a framed name can read as a death notice. -->
{#snippet pair(part: NamePart)}
	{@const script = bichigOf(part)}
	{@const from = source(part)}
	{@const problem = error(`bichig.${part}`)}
	<div class="typed">
		{@render text('cyrillic', part)}
		{#if !enhanced}
			<div class="plain">
				<TextField
					label={m.account_inBichig}
					name="bichig.{part}.roman"
					value={romanize(script) ?? script}
					hint={m.scriptInput_romanHint}
					error={problem}
					lang="mn-Latn"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
				/>
			</div>
		{/if}
	</div>
	<div
		class="stands"
		role="group"
		aria-labelledby="{id}-{part}"
		data-wrong={enhanced && problem ? '' : undefined}
	>
		<span id="{id}-{part}" class="vh">
			{[spoken(PART_LABEL[part]), script && romanize(script)].filter(Boolean).join(': ')}
		</span>
		<button
			type="button"
			class="word"
			aria-label={spoken(script === '' ? m.account_byHand : m.change)}
			title={tooltip(script === '' ? m.account_byHand : m.change)}
			disabled={!enhanced}
			onclick={() => write(part)}
		>
			<span class={[script === '' && 'none']} aria-hidden="true">
				<Spelling text={script || PART_LABEL[part]({}, { locale: 'mn-Mong' })} columns={2} />
			</span>
			<Icon name="edit" size={18} />
		</button>
		<div class="side">
			{#if enhanced && problem}
				<p class="wrong"><Icon name="error" size={18} /><Text of={problem} /></p>
			{:else if from}
				<p class={from.known ? 'known' : 'guess'}>
					<Icon name={from.known ? 'done' : 'warning'} size={18} />
					<Text of={from.known ? m.account_fromToli : m.account_guess} />
				</p>
			{/if}
			{#if enhanced && others(part).length > 0}
				<div class="others" role="group" aria-label={spoken(m.scriptInput_draftOthers)}>
					{#each others(part) as other (other.script)}
						<button
							type="button"
							aria-label={romanize(other.script) ?? undefined}
							onclick={() => (fields[`bichig.${part}`] = other.script)}
						>
							<Spelling text={other.script} />
						</button>
					{/each}
				</div>
			{/if}
		</div>
		{#if enhanced}<input type="hidden" name="bichig.{part}" value={given(part)} />{/if}
	</div>
{/snippet}

<div class={['name', vertical ? 'v' : 'h']}>
	<p class="how"><Text of={m.account_nameHow} /></p>
	<div class="pairs">
		{@render pair('given')}
		{@render pair('father')}
	</div>
	<div class="few">
		{#if parts.includes('family')}
			<Fold title={m.account_moreNames} open={inUse(SCRIPTS, ['family', 'middle'])}>
				<div class="pairs">
					{@render pair('family')}
					{@render pair('middle')}
				</div>
			</Fold>
		{/if}
		<Fold title={m.account_inLatin} open={inUse(['latin'], parts)}>
			<div class="latin">
				{#each ORDER.filter((part) => parts.includes(part)) as part (part)}
					{@render text('latin', part)}
				{/each}
			</div>
		</Fold>
	</div>
</div>

{#if enhanced}
	<Dialog bind:open={writing} title={PART_LABEL[hand]} size="lg">
		{#if writing}
			{#await import('#lib/ui/ScriptInput.svelte') then { default: ScriptInput }}
				<ScriptInput
					bind:value={written}
					draft={false}
					{labels}
					lintLocale={lintLocale()}
					example="bolud"
					onenter={take}
				/>
			{/await}
		{/if}
		{#snippet actions()}
			<Button label={m.done} icon="done" variant="primary" disabled={nothing} onclick={take} />
		{/snippet}
	</Dialog>
{/if}

<style>
	.name {
		display: grid;
		gap: 1.25rem;
		min-width: 0;
	}

	p {
		margin: 0;
	}

	.how {
		color: var(--color-dim);
		line-height: 1.45;
		text-wrap: pretty;
	}

	/* Across, each field over its word, side by side. */
	.pairs {
		display: grid;
		grid-template-rows: repeat(2, auto);
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: 1.25rem 1.5rem;
	}

	.typed,
	.latin {
		display: grid;
		gap: 1rem;
		align-content: start;
		min-width: 0;
	}

	.latin {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
	}

	.stands {
		--room: 11rem;
		--max: 3.25rem;
		--across: 7.5rem;
		display: flex;
		align-items: flex-start;
		gap: 0.5rem 1rem;
		min-width: 0;
	}

	.word {
		display: grid;
		grid-template-rows: var(--room) auto;
		justify-items: center;
		gap: 0.5rem;
		min-width: 3.5rem;
		padding: 0.25rem 0.375rem;
		border-radius: var(--radius-md);
		color: var(--color-ink);
		cursor: pointer;
	}

	.word > :global(svg) {
		color: var(--color-dim);
	}

	.word:hover:enabled,
	.word:hover > :global(svg) {
		color: var(--color-acc);
	}

	/* Where the word will stand, while there is none. */
	.none {
		opacity: 0.16;
	}

	.side {
		display: grid;
		justify-items: start;
		gap: 0.875rem;
		min-width: 0;
		padding-top: 0.25rem;
	}

	.side p {
		display: flex;
		align-items: flex-start;
		gap: 0.25rem;
		font-size: 0.9375rem;
		line-height: 1.35;
	}

	.known {
		color: var(--color-ok);
	}

	.guess {
		color: var(--color-warn);
	}

	.wrong {
		color: var(--color-danger);
	}

	.others {
		--max: 1.375rem;
		--room: 5.5rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	.others button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem 0.5rem;
		border-radius: var(--radius-sm);
		background: var(--color-wash);
		color: var(--color-dim);
		cursor: pointer;
	}

	.others button:hover {
		background: var(--color-acc-wash);
		color: var(--color-acc);
	}

	.few {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.75rem;
	}

	.few > :global([open]) {
		flex-basis: 100%;
	}

	/* On the bichig site the fields stand under one another, and their words at the right. */
	.v {
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1rem 1.5rem;
	}

	.v .how {
		--down: 11rem;
		font-size: 1.125rem;
	}

	.v .how :global(.mongol) {
		--leading: 1.4;
	}

	.v .pairs {
		grid-template-columns: minmax(14rem, 1fr) auto auto;
		grid-template-rows: auto 1fr;
		grid-auto-flow: row;
		gap: 1rem 1.25rem;
	}

	.v .typed {
		grid-column: 1;
	}

	.v .stands {
		--room: 9.25rem;
		--max: 2.75rem;
		grid-area: 1 / 2 / 3;
		gap: 0.25rem;
	}

	.v .stands:nth-of-type(4) {
		grid-column: 3;
	}

	.v .side p {
		--down: 9rem;
		flex-direction: column;
		align-items: center;
		font-size: 1.0625rem;
	}

	.v .few {
		--down: 7rem;
		grid-column: 1 / -1;
	}

	/* Without JavaScript nothing can write the bichig but romanization. */
	.plain {
		display: none;
	}

	@media (scripting: none) {
		.plain {
			display: contents;
		}

		.stands {
			display: none;
		}
	}

	@media (width < 48rem) {
		.pairs {
			grid-template: auto auto auto / 1fr 1fr;
			grid-auto-flow: row;
			gap: 1rem;
		}

		.typed {
			grid-column: 1 / -1;
		}

		.typed:nth-of-type(3) {
			grid-row: 2;
		}

		.stands,
		.v .stands {
			--room: 9rem;
			--max: 2.75rem;
			grid-row: 3;
		}

		.v {
			grid-template-columns: minmax(0, 1fr);
		}

		.v .how {
			--down: 6rem;
		}

		.v .pairs {
			grid-template: auto auto auto / 1fr 1fr;
		}

		.v .typed {
			grid-column: 1 / -1;
		}

		.v .stands {
			grid-area: 3 / 1;
		}

		.v .stands:nth-of-type(4) {
			grid-column: 2;
		}
	}
</style>
