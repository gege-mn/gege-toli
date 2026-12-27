<script lang="ts">
	// What someone who works on the dictionary comes for, on every page: a new word, and, for whom
	// it waits, the queue with how many are in it. Marks alone, their names read out and, across,
	// in a tooltip; the account's menu has them in words.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import { spoken, tooltip } from '#lib/ui/words.ts';
	import { isVertical, localize } from './locale.ts';

	/** `waiting`: how many wait for them; none for who decides nothing. */
	type Props = { waiting: number | null };

	let { waiting }: Props = $props();

	const vertical = isVertical();
	const at = (route: string) => (page.route.id === route ? 'page' : undefined);
</script>

<nav class={vertical ? 'v' : 'h'} aria-label={spoken(m.shortcuts)}>
	<a
		class="new"
		href={localize('/new')}
		aria-label={spoken(m.ed_newTitle)}
		title={tooltip(m.ed_newTitle)}
		aria-current={at('/new')}
	>
		<Icon name="plus" size={22} />
	</a>
	{#if waiting !== null}
		<a
			href={localize('/review')}
			aria-label="{spoken(m.review)}: {spoken(sayNumber(waiting))}"
			title={tooltip(m.review)}
			aria-current={at('/review')}
		>
			<Icon name="review" size={22} />
			{#if waiting > 0}<Figure of={sayNumber(waiting)} />{/if}
		</a>
	{/if}
</nav>

<style>
	nav {
		display: flex;
		flex: none;
		align-items: center;
		gap: 0.25rem;
	}

	a {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		min-width: 2.75rem;
		height: 2.75rem;
		padding-inline: 0.625rem;
		border-radius: var(--radius-md);
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 550;
		line-height: 1;
		text-decoration: none;
	}

	.v a {
		gap: 0.25rem;
	}

	a:hover,
	[aria-current] {
		color: var(--color-acc);
	}

	/* In the narrowest window the account's menu alone has it, where the queue takes its room. */
	@media (width < 21rem) {
		.new:not(:only-child) {
			display: none;
		}
	}
</style>
