<script lang="ts">
	// What was decided of a suggestion: by whom and when, as what the entry is accepted, or why it
	// was turned down, and what they wrote of it.
	import { m } from '#lib/paraglide/messages.js';
	import type { Suggestion } from '#lib/server/editorial/suggestions.ts';
	import Byline from '#lib/ui/Byline.svelte';
	import { statusLabel } from '#lib/ui/format.ts';
	import { langOf } from '#lib/ui/html.ts';
	import Text from '#lib/ui/Text.svelte';
	import Line from './Line.svelte';
	import Person from './Person.svelte';
	import type { PersonView } from './types.ts';
	import { reasonMeaning, reasonWords } from './words.ts';

	type Props = { suggestion: Suggestion; people: Readonly<Record<number, PersonView>> };

	let { suggestion: s, people }: Props = $props();

	const reason = $derived(reasonWords(s.reasonCode));
	const meaning = $derived(s.reasonCode ? reasonMeaning(s.reasonCode) : null);
</script>

{#if s.decidedBy !== null}
	<dl>
		<Line label={m.ed_decidedBy}>
			{#if s.decidedAt}
				<Byline person={people[s.decidedBy] ?? { id: s.decidedBy, name: null }} at={s.decidedAt} />
			{:else}<Person id={s.decidedBy} {people} />{/if}
		</Line>
		{#if s.secondBy !== null}
			<Line label={m.ed_secondBy}><Person id={s.secondBy} {people} /></Line>
		{/if}
		{#if s.verdict && s.verdict !== 'checked'}
			<Line label={m.ed_acceptedAs}><Text of={statusLabel(s.verdict)} /></Line>
		{/if}
		{#if reason}
			<Line label={m.ed_reason}>
				<div class="reason">
					<Text of={reason} />
					{#if meaning}<span class="meaning" lang={langOf(meaning)}>{meaning}</span>{/if}
				</div>
			</Line>
		{/if}
		{#if s.decision}
			<Line label={m.ed_words}>
				<p class="quoted" lang={langOf(s.decision)}>{s.decision}</p>
			</Line>
		{/if}
	</dl>
{/if}

<style>
	dl {
		display: grid;
		gap: 0.875rem;
		width: 100%;
		margin: 0;
		padding-block: 0.25rem;
	}

	p {
		margin: 0;
	}

	.reason {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0 0.75rem;
	}

	.meaning {
		color: var(--color-dim);
	}
</style>
