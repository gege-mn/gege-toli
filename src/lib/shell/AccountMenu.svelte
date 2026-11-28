<script lang="ts">
	// The account's place in the bar: a link to sign in, or a button opening a
	// menu with the person's name, their account, the review queue for
	// reviewers and above, the admin pages for editors and above, and signing
	// out. Never a name in a box (a framed name can read as a death notice):
	// across, the name stands as plain words beside the icon; on the bichig
	// site the button is the icon alone and the name heads the menu.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { givenName, numbered } from '#lib/people.ts';
	import { atLeast, type SessionUser } from '#lib/session.ts';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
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

	// Under the button, its right edge on the button's, kept in the window.
	function place(event: ToggleEvent) {
		const menu = event.currentTarget;
		if (event.newState !== 'open' || !button || !(menu instanceof HTMLElement)) return;
		const at = button.getBoundingClientRect();
		const left = Math.max(
			8,
			Math.min(at.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 8)
		);
		menu.style.left = `${left}px`;
		menu.style.top = `${at.bottom + 4}px`;
	}
</script>

{#if !user}
	<a
		class={['work', vertical && 'upright']}
		href={localize('/signin')}
		aria-label={vertical ? spoken(m.signIn) : undefined}
		aria-current={here === '/signin' ? 'page' : undefined}
	>
		<Icon name="user" size={18} />
		{#if !vertical}<span class="label">{m.signIn()}</span>{/if}
	</a>
{:else}
	<button
		bind:this={button}
		class={['work', vertical && 'upright']}
		type="button"
		popovertarget="{id}-menu"
		aria-label="{spoken(m.account)}: {bichig ? twin : (name ?? number)}"
	>
		<Icon name="user" size={18} />
		{#if !vertical}<span class="label name">{name ?? number}</span>{/if}
	</button>

	<div id="{id}-menu" class="menu" popover ontoggle={place}>
		<ul class={[vertical && 'columns']}>
			<li class="who" aria-hidden="true">
				{#if name && bichig}
					<Bichig text={name} size="1rem" />
				{:else}
					<span class="figure">{name ?? number}</span>
				{/if}
			</li>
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
	/* As titem's secondary link in the bar: no border, a wash under the hand. */
	.work {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		max-width: 14rem;
		padding: 0.375rem 0.875rem;
		border-radius: 999px;
		color: var(--color-ink);
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 0.18s,
			color 0.18s;
	}

	.work:hover {
		background: var(--color-wash);
		color: var(--color-acc);
	}

	.work[aria-current] {
		color: var(--color-acc);
	}

	.work:focus-visible {
		border-radius: 999px;
	}

	.upright {
		padding-inline: 0.625rem;
	}

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* A phone: the words go, the icon stays, named for screen readers. */
	@media (width < 30rem) {
		.work {
			padding-inline: 0.625rem;
		}

		.label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	.menu {
		position: fixed;
		inset: auto;
		min-width: 12rem;
		max-width: min(22rem, 100vw - 1rem);
		margin: 0;
		padding: 0.375rem;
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

	form {
		margin: 0;
	}

	.who {
		padding: 0.5rem 0.875rem 0.375rem;
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	li a,
	li button {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem;
		border-radius: 0.625rem;
		color: inherit;
		font: inherit;
		font-size: 0.9375rem;
		line-height: 1.4;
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
		border-radius: 0.625rem;
	}

	li a[aria-current] {
		background: color-mix(in srgb, var(--color-acc) 9%, var(--color-paper));
		color: var(--color-acc);
	}

	/* The bichig site: the entries stand side by side, each a column. */
	.columns {
		flex-direction: row;
	}

	.columns .who {
		padding: 0.875rem 0.5rem;
	}

	.columns li a,
	.columns li button {
		flex-direction: column;
		width: auto;
		min-width: 2.75rem;
		height: 100%;
		padding: 0.875rem 0.5rem;
		font-size: 1rem;
	}

	.columns :global(.mongol) {
		--leading: 1.4;
		max-height: 10rem;
	}
</style>
