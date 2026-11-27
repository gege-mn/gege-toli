<script lang="ts" generics="T extends string">
	// A set of tabs over panels. Across they run in a row; in the bichig site
	// they stand down the left edge, one tall tab each, and ↑ ↓ move between
	// them. Each panel is the caller's: give it `{...panel(id, value)}`.
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		/** What the set of tabs is (read out). */
		label: Label;
		/** Prefix of the ids that tie each tab to its panel. */
		id: string;
		tabs: readonly { value: T; label: Label }[];
		value: T;
		onchange?: (value: T) => void;
		class?: string;
	};

	let { label, id, tabs, value = $bindable(), onchange, class: className }: Props = $props();

	const vertical = isVertical();

	function select(next: T) {
		value = next;
		onchange?.(next);
	}

	function onkeydown(event: KeyboardEvent) {
		const [back, ahead] = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
		const at = tabs.findIndex((tab) => tab.value === value);
		let to: number;
		if (event.key === back) to = (at - 1 + tabs.length) % tabs.length;
		else if (event.key === ahead) to = (at + 1) % tabs.length;
		else if (event.key === 'Home') to = 0;
		else if (event.key === 'End') to = tabs.length - 1;
		else return;
		event.preventDefault();
		select(tabs[to].value);
		document.getElementById(`${id}-tab-${tabs[to].value}`)?.focus();
	}
</script>

<div
	class={['tabs', vertical && 'upright', className]}
	role="tablist"
	aria-label={spoken(label)}
	aria-orientation={vertical ? 'vertical' : 'horizontal'}
	tabindex="-1"
	{onkeydown}
>
	{#each tabs as tab (tab.value)}
		<button
			id="{id}-tab-{tab.value}"
			type="button"
			role="tab"
			aria-selected={tab.value === value}
			aria-controls="{id}-panel-{tab.value}"
			tabindex={tab.value === value ? 0 : -1}
			onclick={() => select(tab.value)}
		>
			<Text of={tab.label} centre />
		</button>
	{/each}
</div>

<style>
	.tabs {
		display: flex;
		flex: none;
		gap: 0.25rem;
		padding: 0.25rem;
		border-radius: var(--radius-md);
		background: var(--color-wash);
		overflow-x: auto;
		scrollbar-width: none;
	}

	button {
		display: inline-flex;
		flex: 1 0 auto;
		align-items: center;
		justify-content: center;
		min-height: 2.75rem;
		padding: 0.375rem 0.875rem;
		border-radius: var(--radius-sm);
		color: var(--color-dim);
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	button:hover {
		color: var(--color-ink);
	}

	button[aria-selected='true'] {
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-ink);
	}

	button:focus-visible {
		border-radius: var(--radius-sm);
	}

	.upright {
		flex-direction: column;
		align-self: flex-start;
		max-height: 100%;
		overflow: hidden auto;
	}

	.upright button {
		flex: none;
		min-width: 2.75rem;
		padding: 0.875rem 0.5rem;
		font-size: 1.0625rem;
		font-weight: 400;
	}

	.upright :global(.mongol) {
		--leading: 1.4;
	}
</style>
