<script lang="ts">
	// A short label on something: a state, a kind, a count. In the bichig site
	// its word stands in a column inside it.
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from './Figure.svelte';
	import { sayNumber } from './format.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		tone?: 'neutral' | 'accent' | 'info' | 'ok' | 'warn' | 'danger';
		/** `outline` has no fill; `dashed` is for what is not yet looked at. */
		look?: 'soft' | 'outline' | 'dashed';
		icon?: IconName;
		/** A number after the label, upright in either mode. */
		count?: number;
		class?: string;
	};

	let { label, tone = 'neutral', look = 'soft', icon, count, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<span class={['badge', tone, look, vertical && 'upright', className]}>
	{#if icon}<Icon name={icon} size={14} />{/if}
	<Text of={label} centre />
	{#if count !== undefined}<span class="count figure">
			<Figure of={sayNumber(count)} />
		</span>{/if}
</span>

<style>
	.badge {
		--tone: var(--color-dim);
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 0.3125rem;
		padding: 0.1875rem 0.625rem;
		border: 1px solid transparent;
		border-radius: 999px;
		background: color-mix(in srgb, var(--tone) 11%, transparent);
		color: var(--tone);
		font-size: 0.8125rem;
		font-weight: 600;
		line-height: 1.35;
		white-space: nowrap;
	}

	/* A long label on a phone wraps rather than leave the page. */
	.badge:not(.upright) {
		max-width: 100%;
		white-space: normal;
	}

	.neutral {
		--tone: var(--color-dim);
	}

	.accent {
		--tone: var(--color-acc);
	}

	.info {
		--tone: var(--color-info);
	}

	.ok {
		--tone: var(--color-ok);
	}

	.warn {
		--tone: var(--color-warn);
	}

	.danger {
		--tone: var(--color-danger);
	}

	.outline,
	.dashed {
		border-color: color-mix(in srgb, var(--tone) 55%, transparent);
		background: transparent;
	}

	.dashed {
		border-style: dashed;
	}

	.count {
		font-weight: 600;
	}

	/* In the bichig site: a tall pill, the word down its middle. */
	.upright {
		flex-direction: column;
		gap: 0.375rem;
		padding: 0.625rem 0.25rem;
		font-size: 0.9375rem;
		font-weight: 400;
	}

	.upright :global(.mongol) {
		--leading: 1.3;
	}
</style>
