<script lang="ts">
	// A hash, short, opening to the whole of it. On the bichig site it lies on its
	// side, as every Latin letter and digit does.
	import { isVertical } from '#lib/shell/locale.ts';
	import { shortHash } from './events.ts';
	import { spoken, type Label } from './words.ts';

	type Props = {
		hash: string;
		/** What the hash is (read out). */
		label: Label;
		class?: string;
	};

	let { hash, label, class: className }: Props = $props();
</script>

<details class={['hash', isVertical() && 'v', className]}>
	<summary aria-label={`${spoken(label)}: ${shortHash(hash)}`}>
		<code translate="no">{shortHash(hash)}</code><span class="more" aria-hidden="true">…</span>
	</summary>
	<code class="full" translate="no">{hash}</code>
</details>

<style>
	.hash {
		display: inline-block;
		max-width: 100%;
		writing-mode: horizontal-tb;
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		vertical-align: top;
	}

	summary {
		display: inline-flex;
		align-items: baseline;
		gap: 0.125rem;
		padding: 0.125rem 0.375rem;
		border-radius: 0.375rem;
		background: var(--color-wash);
		color: var(--color-ink);
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		color: var(--color-acc);
	}

	.more {
		color: var(--color-dim);
	}

	[open] .more {
		visibility: hidden;
	}

	.full {
		display: block;
		max-width: 17rem;
		margin-top: 0.375rem;
		color: var(--color-dim);
		line-height: 1.45;
		word-break: break-all;
		user-select: all;
	}

	.v {
		max-height: 100%;
		writing-mode: vertical-lr;
	}

	.v summary {
		padding: 0.375rem 0.125rem;
	}

	.v .full {
		max-width: none;
		max-height: min(17rem, calc(var(--room) - 1rem));
		margin: 0 0 0 0.375rem;
	}
</style>
