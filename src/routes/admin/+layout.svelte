<script lang="ts">
	// The admin pages: their own places, as a strip of tabs like titem's, with
	// the review queue beside them since it is where an editor's work starts;
	// and what an editor must do before any action here: finish the account,
	// and confirm a passkey within 12 hours.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { delocalize, isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.ts';
	import Text from '#lib/ui/Text.svelte';
	import { spoken, type Message } from '#lib/ui/words.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const vertical = isVertical();
	const PLACES: { path: string; icon: IconName; label: Message }[] = [
		{ path: '/admin', icon: 'admin', label: m.admin_navOverview },
		{ path: '/admin/people', icon: 'people', label: m.admin_navPeople },
		{ path: '/admin/rollback', icon: 'changes', label: m.admin_navRollback },
		{ path: '/review', icon: 'review', label: m.review }
	];
	const here = $derived(delocalize(page.url.pathname));
	const current = (path: string) =>
		path === '/admin' ? here === '/admin' : here === path || here.startsWith(path + '/');
	const gate = $derived(
		!data.viewer.ready
			? {
					title: m.admin_setupTitle,
					text: m.admin_setupText,
					action: m.admin_setupAction,
					href: data.viewer.setupLink
				}
			: !data.viewer.passkeyFresh
				? {
						title: m.admin_passkeyTitle,
						text: m.admin_passkeyText,
						action: m.admin_passkeyAction,
						href: data.viewer.passkeyLink
					}
				: null
	);
</script>

<div class={['admin', vertical ? 'v' : 'h']}>
	<nav class="places" aria-label={spoken(m.admin_navLabel)}>
		{#each PLACES as place (place.path)}
			<a
				href={localize(place.path)}
				aria-current={current(place.path) ? 'page' : undefined}
				class="place"
			>
				<Icon name={place.icon} size={18} />
				<Text of={place.label} centre />
			</a>
		{/each}
	</nav>

	{#if gate}
		<aside class="gate" aria-labelledby="gate-title">
			<span class="mark"><Icon name={data.viewer.ready ? 'key' : 'user'} size={20} /></span>
			<div class="words">
				<p id="gate-title" class="title"><Text of={gate.title} /></p>
				<p class="text"><Text of={gate.text} /></p>
			</div>
			<Button
				label={gate.action}
				href={gate.href}
				icon={data.viewer.ready ? 'key' : undefined}
				size="sm"
				variant="primary"
			/>
		</aside>
	{/if}

	<div class="inside">{@render children()}</div>
</div>

<style>
	.admin {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2rem);
	}

	/* The places: a track of tabs, the current one lifted onto paper. */
	.places {
		display: flex;
		flex: none;
		gap: 0.25rem;
		align-self: flex-start;
		padding: 0.25rem;
		border-radius: 0.875rem;
		background: var(--color-wash);
	}

	.place {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem;
		border-radius: 0.625rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	.place:hover {
		color: var(--color-ink);
	}

	.place[aria-current='page'] {
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-ink);
	}

	.place[aria-current='page'] :global(svg) {
		color: var(--color-acc);
	}

	/* What stands between the editor and acting here, and the way through. */
	.gate {
		display: flex;
		align-items: center;
		gap: 0.75rem 1rem;
		padding: 0.875rem 1rem;
		border-radius: 1rem;
		background: color-mix(in srgb, var(--color-warn) 10%, transparent);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--color-warn) 16%, transparent);
		color: var(--color-warn);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.125rem;
		min-width: 0;
	}

	.title,
	.text {
		margin: 0;
	}

	.title {
		font-weight: 600;
	}

	.text {
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	.inside {
		display: flex;
		min-width: 0;
	}

	/* Across: the places over the page; on a phone they scroll sideways in
	   their track rather than wrap. */
	.h {
		flex-direction: column;
		padding-top: clamp(0.5rem, 2vw, 1.5rem);
	}

	.h .places {
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.h .inside {
		flex-direction: column;
	}

	@media (width < 40rem) {
		.h .place {
			padding: 0.5rem 0.625rem;
		}

		.h .gate {
			flex-wrap: wrap;
		}

		/* The way through goes under the words, however short its name. */
		.h .words {
			flex-basis: calc(100% - 3.5rem);
		}

		.h .gate :global(.button) {
			margin-left: 3.5rem;
		}
	}

	@media (width < 22rem) {
		.h .gate :global(.button) {
			width: 100%;
			margin-left: 0;
		}
	}

	/* In columns: the tabs standing in their track at the left, then the gate
	   and the page along the canvas. */
	.v {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .places {
		flex-direction: row;
		max-height: var(--room);
	}

	.v .place {
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.875rem 0.375rem;
		font-size: 1.0625rem;
		font-weight: 400;
	}

	.v .place :global(.mongol) {
		--leading: 1.3;
	}

	/* The way through stands beside the words, not under them: a column of
	   words may be as long as the card. */
	.v .gate {
		display: grid;
		flex: none;
		grid-template-columns: auto auto;
		align-items: start;
		max-height: var(--room);
	}

	.v .gate :global(.button) {
		grid-row: 1 / span 2;
		grid-column: 2;
	}

	.v .words {
		flex-direction: row;
		gap: 0.5rem;
		max-height: 100%;
	}

	.v .words :global(.mongol) {
		--leading: 1.45;
		max-height: calc(var(--room) - 5rem);
	}

	.v .inside {
		height: 100%;
	}
</style>
