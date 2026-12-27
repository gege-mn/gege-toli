<script lang="ts">
	// The place of someone signed in at the head: their name, or their number if they chose that, as
	// plain words, which open what is theirs: the account, the queue and the admin pages as far as
	// their role goes, and signing out. Never a name in a box: a framed name can read as a death
	// notice. The list is a popover, so without scripts too it opens and takes the keyboard, and Esc
	// or a press beside it closes it. On the bichig site the name stands in its column, or is given
	// in Cyrillic where the head is not tall enough to read it in.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { givenName, numbered } from '#lib/people.ts';
	import { atLeast, type SessionUser } from '#lib/session.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { lengthOf } from '#lib/ui/length.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import { delocalize, getLocale, isVertical, localize, SPOKEN } from './locale.ts';

	type Props = { user: SessionUser };

	let { user }: Props = $props();

	const id = $props.id();
	const vertical = isVertical();
	let menu = $state<HTMLElement>();

	/** How long a name may run, in em, and still be read in the head, and in a phone's. */
	const TALLEST = 6.8;
	const TALLEST_ON_PHONE = 4.6;

	const given = $derived(givenName(user, vertical ? SPOKEN : getLocale()));
	const name = $derived(given ?? numbered(user.id));
	const script = $derived(vertical ? givenName(user, getLocale()) : undefined);
	const length = $derived(script ? lengthOf(script) : Infinity);
	/** Whether nothing of the name but a letter or two would be left in the narrowest window. */
	const long = $derived(name.length > 4);

	const links = $derived(
		(
			[
				['contributor', '/account', m.account],
				['contributor', '/new', m.ed_newTitle],
				['reviewer', '/review', m.review],
				['editor', '/admin', m.admin]
			] as const satisfies readonly [SessionUser['role'], string, Message][]
		).filter(([role]) => atLeast(user.role, role))
	);
	const here = $derived(delocalize(page.url.pathname));
	const close = () => menu?.hidePopover();
</script>

<button
	class={[
		'who',
		vertical ? 'v' : 'h',
		length > TALLEST && 'across',
		length > TALLEST_ON_PHONE && 'across-on-phone',
		long && 'long'
	]}
	type="button"
	popovertarget="{id}-menu"
	aria-label="{spoken(m.account)}: {name}"
>
	{#if script}
		<span class="script" aria-hidden="true"><Spelling text={script} /></span>
	{/if}
	<span class={['name', !given && 'figure']}>{name}</span>
	<span class="person"><Icon name="user" size={22} /></span>
</button>

<ul
	bind:this={menu}
	id="{id}-menu"
	class={['menu', vertical ? 'v' : 'h']}
	aria-label={spoken(m.account)}
	popover
>
	{#each links as [, path, label] (path)}
		<li>
			<a
				href={localize(path)}
				aria-current={here === path || here.startsWith(path + '/') ? 'page' : undefined}
				onclick={close}
			>
				<Text of={label} />
			</a>
		</li>
	{/each}
	<li>
		<form method="POST" action={localize('/signout')}>
			<button type="submit"><Text of={m.signOut} /></button>
		</form>
	</li>
</ul>

<style>
	.who {
		display: flex;
		align-items: center;
		justify-content: center;
		/* What the marks and the languages leave of the row. */
		min-width: 2.75rem;
		min-height: 2.75rem;
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
		cursor: pointer;
	}

	.who:hover {
		color: var(--color-acc);
	}

	.name,
	.script,
	.person {
		anchor-name: --account;
	}

	.name {
		max-width: 14rem;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.who.v {
		height: 3.75rem;
	}

	/* In the middle of the head; a long one hangs down past the button's own foot, and the head
	   stays as it is. */
	.script {
		--max: 1.0625rem;
		--room: 5.5rem;
		align-self: flex-start;
		margin-block: auto;
	}

	.script + .name,
	.across .script,
	.person {
		display: none;
	}

	.across .script + .name {
		display: block;
	}

	.menu {
		position: absolute;
		inset: calc(var(--head) - 0.5rem) var(--gutter) auto auto;
		margin: 0;
		padding: 0.375rem;
		border: 1px solid var(--color-hairline);
		border-radius: 1rem;
		background: var(--color-paper);
		color: var(--color-ink);
		list-style: none;
	}

	/* Under the name and ending where it ends, so it never lies over the languages. */
	@supports (top: anchor(bottom)) {
		.menu {
			position-anchor: --account;
			inset: calc(anchor(bottom) + 0.625rem) anchor(right) auto auto;
		}
	}

	.menu :is(a, button) {
		display: block;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.625rem 0.875rem;
		border-radius: 0.625rem;
		color: inherit;
		font-size: 0.9375rem;
		line-height: 1.5;
		text-align: start;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
	}

	.menu :is(a, button):hover {
		background: var(--color-wash);
	}

	.menu [aria-current] {
		color: var(--color-acc);
		font-weight: 600;
	}

	/* Side by side, a column each. */
	.menu.v:popover-open {
		display: flex;
	}

	.menu.v :is(a, button) {
		height: 100%;
		min-width: 2.75rem;
		padding: 0.875rem 0.625rem;
		font-size: 1.1875rem;
		font-weight: 400;
	}

	.menu.v :global(.mongol) {
		--leading: 1.3;
	}

	@media (width < 48rem) {
		.name {
			max-width: 10rem;
		}

		.script {
			--room: 3.75rem;
		}

		.across-on-phone .script {
			display: none;
		}

		.across-on-phone .script + .name {
			display: block;
		}
	}

	/* In the narrowest a mark stands for a name of which too little would be left. */
	@media (width < 24rem) {
		.long:is(.h, .across-on-phone) .name {
			display: none;
		}

		.long:is(.h, .across-on-phone) .person {
			display: block;
		}
	}
</style>
