<script lang="ts">
	// Spellings people write by mistake, each read as wrong at a glance: a red
	// cross and the wrong spelling in red, then an arrow and the right one in
	// ink with its tick. Across, the pairs wrap in rows; on the bichig site
	// each pair stands as a column, the wrong spelling above the right one.
	// Screen readers hear each as "wrong: …, right: …" in romanization.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Bichig from './Bichig.svelte';
	import Icon from './Icon.svelte';
	import { spoken } from './words.ts';

	type Spelling = { bichig: string; roman: string };

	type Props = {
		wrong: readonly Spelling[];
		right: Spelling;
		/** The heading the list is named by. */
		labelledby?: string;
	};

	let { wrong, right, labelledby }: Props = $props();

	const vertical = isVertical();
</script>

<ul class={['pairs', vertical ? 'v' : 'h']} aria-labelledby={labelledby}>
	{#each wrong as w (w.bichig)}
		<li class="pair">
			<span class="side bad">
				<span class="mark"><Icon name="close" size={14} /></span>
				<span class="vh">{spoken(m.word_wrong)}:</span>
				<span class="spelling">
					<Bichig text={w.bichig} twin={w.roman} twinLang="mn-Latn" size="1em" />
				</span>
			</span>
			<span class="arrow" aria-hidden="true">
				<Icon name="arrow-right" size={16} />
			</span>
			<span class="side good">
				<span class="mark"><Icon name="done" size={14} /></span>
				<span class="vh">{spoken(m.word_right)}:</span>
				<span class="spelling">
					<Bichig text={right.bichig} twin={right.roman} twinLang="mn-Latn" size="1em" />
				</span>
			</span>
		</li>
	{/each}
</ul>

<style>
	.pairs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.625rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pair {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--color-hairline);
		border-radius: 1rem;
		background: var(--color-paper);
	}

	.side {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
	}

	.side .spelling {
		--leading: 1.5;
		display: flex;
		--hyphen: currentColor;
		font-size: 1.875rem;
		max-height: 7rem;
	}

	.bad {
		color: var(--color-danger);
	}

	.good {
		color: var(--color-ink);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 999px;
	}

	.bad .mark {
		background: color-mix(in srgb, var(--color-danger) 14%, var(--color-paper));
		color: var(--color-danger);
	}

	.good .mark {
		background: color-mix(in srgb, var(--color-ok) 14%, var(--color-paper));
		color: var(--color-ok);
	}

	.arrow {
		display: inline-flex;
		color: var(--color-dim);
	}

	/* On the bichig site: each pair a column, the wrong spelling on top. The
	   pairs run left to right, as columns do. */
	.v {
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .pair {
		flex-direction: column;
		padding: 0.75rem 0.5rem;
	}

	.v .side {
		flex-direction: column;
		align-items: center;
	}

	.v .arrow {
		rotate: 90deg;
	}

	.v .side .spelling {
		font-size: 1.625rem;
		max-height: calc((var(--room) - 9rem) / 2);
	}
</style>
