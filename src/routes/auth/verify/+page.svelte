<script lang="ts">
	// Where a sign-in link leads: one button that signs in. A link that no
	// longer works says why, and leads to a new one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Gate from '#lib/ui/Gate.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let signingIn = $state(false);
	const usable = $derived(data.token !== null && form?.code !== 'invalid');
	const again = $derived(
		localize(
			data.redirectTo ? `/signin?redirectTo=${encodeURIComponent(data.redirectTo)}` : '/signin'
		)
	);
</script>

<Seo title={m.seoAccountVerifyTitle()} path="/auth/verify" index={false} />

{#if form?.code === 'blocked'}
	<Gate title={m.signIn}>
		<Notice tone="error" text={m.account_blocked} />
	</Gate>
{:else if usable}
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
		<Gate title={m.account_verifyTitle}>
			{#snippet foot()}
				<Button type="submit" variant="primary" label={m.signIn} busy={signingIn} />
			{/snippet}
		</Gate>
	</form>
{:else}
	<Gate title={m.account_linkBad} lead={m.account_linkBadText}>
		{#snippet foot()}
			<Button href={again} variant="primary" label={m.account_newLink} />
		{/snippet}
	</Gate>
{/if}
