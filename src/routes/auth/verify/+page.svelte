<script lang="ts">
	// Where a sign-in link leads: one button that signs in. A link that no
	// longer works says why, and leads to a new one.
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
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
	<Page title={m.signIn} narrow>
		<Notice tone="error" text={m.account_blocked} />
	</Page>
{:else if usable}
	<Page title={m.account_verifyTitle} narrow>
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
	</Page>
{:else}
	<Page title={m.account_linkBad} lead={m.account_linkBadText} narrow>
		<div><Button href={again} variant="primary" label={m.account_newLink} /></div>
	</Page>
{/if}
