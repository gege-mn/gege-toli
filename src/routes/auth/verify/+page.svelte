<script lang="ts">
	// Where a sign-in link leads: one button that signs in. A link that no
	// longer works says why, and leads to a new one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Stage from '#lib/ui/Stage.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import ToolHead from '#lib/ui/ToolHead.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	let signingIn = $state(false);
	const usable = $derived(data.token !== null && form?.code !== 'invalid');
	const again = $derived(
		localize(
			data.redirectTo ? `/signin?redirectTo=${encodeURIComponent(data.redirectTo)}` : '/signin'
		)
	);
</script>

<Seo title={m.seoAccountVerifyTitle()} path="/auth/verify" index={false} />

<section class={['verify', vertical ? 'v' : 'h']}>
	{#if form?.code === 'blocked'}
		<span class="mark bad"><Icon name="error" size={28} /></span>
		<ToolHead heading={m.account_blocked} />
	{:else if usable}
		<span class="mark"><Icon name="key" size={28} /></span>
		<ToolHead heading={m.account_verifyTitle} about={m.account_verifyLead} />
		<form
			method="POST"
			use:enhance={sent({
				keep: true,
				before: () => void (signingIn = true),
				after: () => (signingIn = false)
			})}
		>
			<input type="hidden" name="token" value={data.token} />
			{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
			<Button type="submit" variant="primary" label={m.signIn} busy={signingIn} />
		</form>
	{:else}
		<span class="mark bad"><Icon name="warning" size={28} /></span>
		<ToolHead heading={m.account_linkBad} />
		<Notice tone="warning" text={m.account_linkBadText} />
		<Button href={again} variant="primary" icon="mail" label={m.account_newLink} />
	{/if}
	<Stage />
</section>

<style>
	.verify {
		display: flex;
	}

	form {
		display: flex;
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.75rem;
		height: 3.75rem;
		border-radius: 1.125rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
	}

	.mark.bad {
		background: color-mix(in srgb, var(--color-warn) 14%, var(--color-paper));
		color: var(--color-warn);
	}

	.h {
		flex-direction: column;
		align-items: flex-start;
		gap: 1.5rem;
		max-width: 30rem;
	}

	/* In columns, from the left, each part pinned to the top. */
	.v {
		flex: 1;
		align-items: flex-start;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v form,
	.v > :global(*) {
		max-height: 100%;
	}

	/* Each column ends above the tool bar. */
	.v :global(.mongol) {
		max-height: var(--room);
	}

	/* Its headings are sentences: they wrap into a second column, not past the tool bar. */
	.verify.v :global(h1) {
		white-space: normal;
	}
</style>
