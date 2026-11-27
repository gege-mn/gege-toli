<script lang="ts">
	// The account's place in the bar: a link to sign in, or the person's name
	// (their number, if they are shown by number) opening a menu with their
	// account, the review queue for reviewers and above, the admin pages for
	// editors and above, and signing out.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { givenName, numbered } from '#lib/people.ts';
	import { atLeast, type SessionUser } from '#lib/session.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import { place } from '#lib/ui/popover.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import { delocalize, getLocale, isBichig, isVertical, localize, SPOKEN } from './locale.ts';

	type Props = { user: SessionUser | null };

	let { user }: Props = $props();

	const id = $props.id();
	const vertical = isVertical();
	const bichig = isBichig();
	let button = $state<HTMLButtonElement>();

	const name = $derived(user && givenName(user, getLocale()));
	const number = $derived(user && numbered(user.id));
	// What a screen reader says the person is called on the bichig site.
	const twin = $derived(user && (givenName(user, SPOKEN) ?? numbered(user.id)));

	const links = $derived.by(() => {
		if (!user) return [];
		const out: { path: string; icon: IconName; label: Message }[] = [
			{ path: '/account', icon: 'user', label: m.account }
		];
		if (atLeast(user.role, 'reviewer'))
			out.push({ path: '/review', icon: 'review', label: m.review });
		if (atLeast(user.role, 'editor')) out.push({ path: '/admin', icon: 'admin', label: m.admin });
		return out;
	});
	const here = $derived(delocalize(page.url.pathname));
</script>

{#if !user}
	<a
		class={['signin', vertical && 'upright']}
		href={localize('/signin')}
		aria-current={here === '/signin' ? 'page' : undefined}
	>
		<Icon name="user" size={18} />
		<Text of={m.signIn} centre />
	</a>
{:else}
	<button
		bind:this={button}
		class={['who', vertical && 'upright']}
		type="button"
		popovertarget="{id}-menu"
		aria-label="{spoken(m.account)}: {bichig ? twin : (name ?? number)}"
	>
		<Icon name="user" size={18} />
		{#if name && bichig}
			<span class="fit" style:--letters={[...name].length}>
				<Bichig
					text={name}
					class="name"
					size="clamp(0.6875rem, calc(12.7rem / var(--letters)), 1.25rem)"
				/>
			</span>
		{:else}
			<span class={['name', bichig && 'number upright-number']}>{name ?? number}</span>
		{/if}
		{#if !vertical}<Icon name="chevron-down" size={16} />{/if}
	</button>

	<div id="{id}-menu" class="menu" popover ontoggle={(event) => place(event, button, vertical)}>
		<ul class={[vertical && 'columns']}>
			{#each links as link (link.path)}
				<li>
					<a
						href={localize(link.path)}
						aria-current={here === link.path || here.startsWith(link.path + '/')
							? 'page'
							: undefined}
					>
						<Icon name={link.icon} size={18} />
						<Text of={link.label} />
					</a>
				</li>
			{/each}
			<li>
				<form method="POST" action={localize('/signout')}>
					<button type="submit">
						<Icon name="signout" size={18} />
						<Text of={m.signOut} />
					</button>
				</form>
			</li>
		</ul>
	</div>
{/if}

<style>
	.signin,
	.who {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		max-width: 14rem;
		padding: 0.375rem 0.875rem;
		border: 1px solid var(--color-hairline);
		border-radius: 999px;
		color: var(--color-ink);
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			border-color 0.18s,
			color 0.18s,
			background-color 0.18s;
	}

	.signin {
		border-color: transparent;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.signin:hover {
		background: var(--color-bar);
		color: var(--color-on-bar);
	}

	.who:hover {
		border-color: var(--color-acc);
		color: var(--color-acc);
	}

	.signin:focus-visible,
	.who:focus-visible {
		border-radius: 999px;
	}

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* In the rail: a tall pill, the icon on top and the word down under it. */
	.upright {
		flex-direction: column;
		gap: 0.5rem;
		max-width: none;
		padding: 0.75rem 0;
		border-radius: 1.375rem;
		font-size: 1rem;
		font-weight: 400;
	}

	.upright:focus-visible {
		border-radius: 1.375rem;
	}

	.upright :global(.mongol) {
		--leading: 1.3;
		max-height: 7rem;
		overflow: hidden;
	}

	/* A long name is set smaller to stand whole in the pill rather than be
	   cut off at its foot: a letter takes about 0.55em down the column, so
	   7rem holds 12.7rem / letters of type. Only the very longest is cut. */
	.fit {
		display: contents;
	}

	.upright .number {
		font-size: 0.75rem;
		font-weight: 600;
	}

	.menu {
		position: fixed;
		inset: auto;
		min-width: 12rem;
		margin: 0;
		padding: 0.375rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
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

	form {
		margin: 0;
	}

	li a,
	li button {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		border-radius: var(--radius-sm);
		color: inherit;
		font: inherit;
		font-size: 0.9375rem;
		text-align: start;
		text-decoration: none;
		cursor: pointer;
	}

	li a:hover,
	li button:hover {
		background: var(--color-wash);
	}

	li a:focus-visible,
	li button:focus-visible {
		border-radius: var(--radius-sm);
	}

	li a[aria-current] {
		color: var(--color-acc);
	}

	/* The bichig site: the entries stand side by side, each a column. */
	.columns {
		flex-direction: row;
	}

	.columns li a,
	.columns li button {
		flex-direction: column;
		width: auto;
		min-width: 2.75rem;
		height: 100%;
		padding: 0.75rem 0.5rem;
		font-size: 1rem;
	}

	.columns :global(.mongol) {
		--leading: 1.4;
		max-height: 10rem;
	}
</style>
