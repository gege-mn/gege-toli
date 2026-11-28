<script lang="ts" generics="T">
	// A button that opens a list of choices over the page (titem's menu).
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import { centred } from './spine.ts';

	type Props = {
		/** What the menu is: read out, and its tooltip across (none over bichig). */
		label: string;
		items: {
			value: T;
			label: string;
			lang?: string;
			mongol?: boolean;
			/** A file to download beside the entry, by a small icon at its end. */
			link?: { href: string; label: string; download: string };
		}[];
		onselect: (value: T) => void;
		/** The item now chosen, when the menu picks one of a set; marked in the list. */
		current?: T;
		/** What the button that opens it shows. */
		children: Snippet;
		class?: string;
	};

	let { label, items, onselect, current, children, class: className }: Props = $props();

	const id = $props.id();
	const vertical = isVertical();
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();

	// The menu opens over the page, against the button that opened it: under
	// it in the horizontal site, beside it in the vertical one, kept inside
	// the window.
	function place(event: ToggleEvent) {
		if (event.newState !== 'open' || !button || !menu) return;
		const at = button.getBoundingClientRect();
		const width = menu.offsetWidth;
		const height = menu.offsetHeight;
		const left = vertical ? at.right + 8 : at.left;
		const top = vertical ? at.top : at.bottom + 8;
		menu.style.left = `${Math.max(8, Math.min(left, innerWidth - width - 8))}px`;
		menu.style.top = `${Math.max(8, Math.min(top, innerHeight - height - 8))}px`;
	}

	function choose(value: T) {
		menu?.hidePopover();
		onselect(value);
		button?.focus();
	}
</script>

<button
	bind:this={button}
	class={className}
	type="button"
	popovertarget="{id}-menu"
	aria-label={label}
	title={vertical ? undefined : label}
>
	{@render children()}
</button>

<div
	bind:this={menu}
	id="{id}-menu"
	class={['menu', items.some((item) => item.mongol) && 'across']}
	popover
	ontoggle={place}
>
	<ul aria-label={label}>
		{#each items as item, i (i)}
			<li class={[item.link && 'linked']}>
				<button
					type="button"
					lang={item.lang}
					aria-current={current !== undefined && item.value === current ? 'true' : undefined}
					onclick={() => choose(item.value)}
				>
					<span class={[item.mongol && 'mongol', item.mongol && centred()]}>{item.label}</span>
				</button>
				{#if item.link}
					<a
						class="link"
						href={item.link.href}
						download={item.link.download}
						title={vertical ? undefined : item.link.label}
						aria-label="{item.link.label}: {item.label}"
					>
						<Icon name="download" size={16} />
					</a>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.menu {
		position: fixed;
		inset: auto;
		max-width: min(22rem, 100vw - 1rem);
		max-height: min(30rem, 100dvh - 1rem);
		margin: 0;
		padding: 0.375rem;
		overflow: auto;
		border: 1px solid var(--color-hairline);
		border-radius: 1rem;
		background: var(--color-paper);
		color: var(--color-ink);
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Entries in Mongolian script are columns, side by side. */
	.across {
		max-width: min(30rem, 100vw - 1rem);
	}

	.across ul {
		flex-direction: row;
	}

	.linked {
		display: flex;
		gap: 0.125rem;
	}

	li button {
		display: flex;
		flex: 1;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem;
		border-radius: 0.625rem;
		color: inherit;
		font-size: 0.9375rem;
		line-height: 1.4;
		text-align: start;
		cursor: pointer;
	}

	.link {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		border-radius: 0.625rem;
		color: var(--color-dim);
	}

	.link:hover {
		background: var(--color-wash);
		color: var(--color-acc);
	}

	li button:hover {
		background: var(--color-wash);
	}

	li button[aria-current] {
		background: color-mix(in srgb, var(--color-acc) 9%, var(--color-paper));
		color: var(--color-acc);
	}

	li .mongol {
		--leading: 1.4;
		max-height: 12rem;
		font-size: 1rem;
	}
</style>
