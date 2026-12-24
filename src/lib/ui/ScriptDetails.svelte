<script lang="ts">
	// ScriptInput's spelling looked at closely, for those who want to: letter by letter, and all
	// that the linter has to say of it, each finding with its fix. The linter's words are in
	// Cyrillic on the bichig site.
	import type { DraftCandidate } from '../bichig/draft';
	import { codePoints, describe } from '../bichig/codepoints';
	import { fixChange, type Finding } from '../bichig/findings';
	import type { PlainLabel, ScriptInputLabels } from '../bichig/labels';
	import Letters from './Letters.svelte';
	import Text from './Text.svelte';
	import type { Words } from './words.ts';

	type Props = {
		value: string;
		findings: readonly Finding[];
		/** What a finding says. */
		message: (finding: Finding) => string;
		/** The draft it was made from, while that waits to be confirmed. */
		drafted: DraftCandidate | null;
		labels: ScriptInputLabels;
		w: (key: PlainLabel) => Words;
		/** The level of its headings. */
		level: 2 | 3 | 4 | 5;
		onfix: (finding: Finding) => void;
	};

	let { value, findings, message, drafted, labels, w, level, onfix }: Props = $props();

	const id = $props.id();
	const heading = $derived(`h${level}`);

	const show = (text: string) => codePoints(text).map(describe).join(' ');
	const change = (finding: Finding) => {
		const { from, to } = fixChange(value, finding);
		return to === '' ? labels.fixRemove(show(from)) : labels.fixChange(show(from), show(to));
	};
</script>

{#if value !== ''}
	<section aria-labelledby="{id}-letters">
		<svelte:element this={heading} id="{id}-letters" class="heading">
			<Text of={w('codePoints')} />
		</svelte:element>
		<Letters spelling={value} labelledby="{id}-letters" />
	</section>
{/if}
{#if findings.length > 0}
	<section aria-labelledby="{id}-checks">
		<svelte:element this={heading} id="{id}-checks" class="heading">
			<Text of={w('checks')} />
		</svelte:element>
		<ul>
			{#each findings as finding, i (`${finding.rule}:${finding.start}:${finding.end}:${i}`)}
				<li>
					<strong class={finding.severity}>{labels.severity[finding.severity]}</strong>
					<span>{message(finding)}</span>
					{#if finding.fix !== undefined}
						<button type="button" class="act" onclick={() => onfix(finding)}>
							<Text of={w('fix')} />: {change(finding)}
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}
{#if drafted}
	<p class="hint">
		{labels.provenance[drafted.provenance]}{#if drafted.verbForm}; {labels.verbForm}{/if}
	</p>
{/if}

<style>
	p {
		margin: 0;
	}

	.heading {
		margin: 0 0 0.625rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	.heading :global(.mongol) {
		font-size: 1.0625rem;
	}

	ul {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.5rem;
		font-size: 1rem;
		line-height: 1.45;
	}

	.error {
		color: var(--color-danger);
	}

	.warning {
		color: var(--color-warn);
	}
</style>
