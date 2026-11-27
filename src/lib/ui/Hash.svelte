<script lang="ts">
	// A hash, short, opening to the whole of it. Written across in every
	// language: it is hexadecimal, read and compared character by character.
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

<details class={['hash', className]}>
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
</style>
