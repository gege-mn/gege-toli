<script lang="ts">
	// The admin pages: their own places, and what an editor must do before any
	// action here: finish the account, and confirm a passkey within 12 hours.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { delocalize, isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const vertical = isVertical();
	const PLACES: { path: string; icon: IconName; label: Message }[] = [
		{ path: '/admin', icon: 'admin', label: m.admin_navOverview },
		{ path: '/admin/people', icon: 'user', label: m.admin_navPeople },
		{ path: '/admin/rollback', icon: 'changes', label: m.admin_navRollback }
	];
	const here = $derived(delocalize(page.url.pathname));
	const current = (path: string) =>
		path === '/admin' ? here === '/admin' : here === path || here.startsWith(path + '/');
</script>

<div class={['admin', vertical ? 'v' : 'h']}>
	<nav class="places" aria-label={spoken(m.admin_navLabel)}>
		{#each PLACES as place (place.path)}
			<a
				href={localize(place.path)}
				aria-current={current(place.path) ? 'page' : undefined}
				class={['place', vertical && 'upright']}
			>
				<Icon name={place.icon} size={18} />
				<Text of={place.label} centre />
			</a>
		{/each}
	</nav>

	{#if !data.viewer.ready}
		<Notice tone="warning" title={m.admin_setupTitle} class="gate">
			<p class="gate-text"><Text of={m.admin_setupText} /></p>
			<Button label={m.admin_setupAction} href={data.viewer.setupLink} size="sm" />
		</Notice>
	{:else if !data.viewer.passkeyFresh}
		<Notice tone="warning" title={m.admin_passkeyTitle} class="gate">
			<p class="gate-text"><Text of={m.admin_passkeyText} /></p>
			<Button
				label={m.admin_passkeyAction}
				href={data.viewer.passkeyLink}
				icon="key"
				size="sm"
				variant="primary"
			/>
		</Notice>
	{/if}

	{@render children()}
</div>

<style>
	.admin {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2rem);
	}

	.places {
		display: flex;
		gap: 0.25rem;
	}

	.place {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem;
		border-radius: var(--radius-md);
		color: var(--color-dim);
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	.place:hover {
		color: var(--color-ink);
		background: var(--color-wash);
	}

	.place[aria-current='page'] {
		color: var(--color-acc);
		background: color-mix(in srgb, var(--color-acc) 9%, transparent);
	}

	.gate-text {
		margin: 0 0 0.5rem;
	}

	/* Across: the places in a row over the page. */
	.h {
		flex-direction: column;
	}

	.h .places {
		flex-wrap: wrap;
		padding-bottom: 0.75rem;
		border-bottom: 1px solid var(--color-hairline);
	}

	/* In columns: the places down the left, then the page. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .places {
		padding-right: 0.75rem;
		border-right: 1px solid var(--color-hairline);
		align-self: stretch;
	}

	.upright {
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.875rem 0.5rem;
		font-weight: 400;
		font-size: 1.0625rem;
	}

	.upright :global(.mongol) {
		--leading: 1.4;
	}

	.v .gate-text {
		margin: 0 0.5rem 0 0;
	}
</style>
