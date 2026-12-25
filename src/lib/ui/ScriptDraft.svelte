<script lang="ts">
	// ScriptInput's way from Cyrillic: a draft made by the converter, often wrong, which therefore
	// waits to be confirmed, and the other readings of the word to choose from.
	import type { DraftCandidate } from '../bichig/draft';
	import type { PlainLabel, ScriptInputLabels } from '../bichig/labels';
	import { isRare } from '#lib/shell/faces.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from './Button.svelte';
	import Text from './Text.svelte';
	import { spoken, type Words } from './words.ts';

	type Props = {
		/** The page's own Cyrillic; without it there is a field for it. */
		cyrillic?: string;
		value: string;
		/** The draft that waits to be confirmed. */
		drafted: DraftCandidate | null;
		/** Something is wrong with it, so it cannot be confirmed yet. */
		wrong: boolean;
		labels: ScriptInputLabels;
		w: (key: PlainLabel) => Words;
		onuse: (candidate: DraftCandidate) => void;
		onconfirm: () => void;
	};

	let { cyrillic, value, drafted, wrong, labels, w, onuse, onconfirm }: Props = $props();

	const id = $props.id();
	let text = $derived(cyrillic ?? '');
	let drafting = $state(false);
	let failed = $state(false);
	let candidates = $state.raw<DraftCandidate[] | null>(null);
	const waiting = $derived(!drafting && text.trim() === '');
	const canDraft = $derived(!drafting && !waiting);

	async function draft() {
		drafting = true;
		failed = false;
		try {
			const { draftFromCyrillic } = await import('../bichig/draft');
			candidates = draftFromCyrillic(text);
			const [best] = candidates;
			if (best) onuse(best);
		} catch {
			failed = true;
			candidates = null;
		} finally {
			drafting = false;
		}
	}
</script>

<div class={['draft', isVertical() && 'upright']}>
	{#if cyrillic === undefined}
		<label for="{id}-cyrillic"><Text of={w('draftInput')} /></label>
		<input
			id="{id}-cyrillic"
			type="text"
			lang="mn-Cyrl"
			autocomplete="off"
			bind:value={text}
			onkeydown={(e) => {
				// Enter would submit the page's form around this field.
				if (e.key !== 'Enter' || e.isComposing) return;
				e.preventDefault();
				if (canDraft) void draft();
			}}
		/>
	{/if}
	<button
		type="button"
		class="act draw"
		disabled={!canDraft}
		aria-describedby={waiting ? `${id}-waiting` : undefined}
		onclick={draft}
	>
		<Text of={w(drafting ? 'drafting' : 'draft')} />
		{#if cyrillic}<span class="from" lang="mn-Cyrl">{cyrillic}</span>{/if}
	</button>
	{#if waiting}<p id="{id}-waiting" class="hint"><Text of={w('draftWaiting')} /></p>{/if}
	<div class="said" aria-live="polite">
		{#if failed}
			<p class="failed"><Text of={w('draftFailed')} /></p>
		{:else if candidates?.length === 0}
			<p><Text of={w('draftNone')} /></p>
		{/if}
		{#if drafted}
			<p><Text of={w('draftNotice')} /></p>
			<Button label={w('draftConfirm')} icon="done" disabled={wrong} onclick={onconfirm} />
		{/if}
	</div>
	{#if candidates && candidates.length > 1}
		<div class="others" role="group" aria-label={spoken(w('draftOthers'))}>
			<p class="hint"><Text of={w('draftOthers')} /></p>
			{#each candidates as candidate (candidate.script)}
				<button
					type="button"
					class="other"
					aria-label={labels.draftUse(candidate.roman || candidate.script)}
					aria-pressed={candidate.script === value}
					onclick={() => onuse(candidate)}
				>
					<span
						class={['mongol', isRare(candidate.script) && 'rare']}
						lang="mn-Mong"
						aria-hidden="true"
					>
						{candidate.script}
					</span>
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.draft {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 1rem;
	}

	.draft:not(.upright) > :is(label, input, .said, .others) {
		flex-basis: 100%;
	}

	p {
		margin: 0;
		text-wrap: pretty;
	}

	.draw {
		min-height: 2.75rem;
	}

	.from {
		color: var(--color-dim);
		font-size: 1rem;
		font-weight: 400;
		overflow-wrap: anywhere;
	}

	.said {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		line-height: 1.5;
	}

	.said:not(:has(p)) {
		display: none;
	}

	.failed {
		color: var(--color-danger);
	}

	.others {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0.75rem;
		padding-top: 0.5rem;
	}

	.others .hint {
		width: 100%;
	}

	.other {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 0.25rem 0 0.5rem;
		border: 0;
		border-left: 2px solid transparent;
		background: none;
		color: var(--color-dim);
		font-size: 1.75rem;
		cursor: pointer;
	}

	.other:hover {
		color: var(--color-acc);
	}

	.other[aria-pressed='true'] {
		border-color: var(--color-acc);
		color: var(--color-ink);
	}

	.upright {
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
	}

	.upright .others {
		padding-top: 0;
	}

	.upright .others .hint {
		width: auto;
	}
</style>
