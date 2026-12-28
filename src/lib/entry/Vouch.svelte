<script lang="ts">
	// An editor's word that a spelling is right as it stands, given on the word's own page. It is
	// one press about this one word: the page stays where it is, and no other word is brought up
	// after it, so that each is vouched for because somebody meant to.
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { errorText, type Refused } from '#lib/editorial/errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';

	type Props = {
		/** The version of the entry that was read. */
		version: number;
		/** Whether a passkey was checked lately, which an editor's act needs. */
		fresh: boolean;
		/** This page, open where this stands. */
		here: string;
		/** What shows that it was done. */
		shows: () => HTMLElement | null | undefined;
		refused?: Refused | null;
	};

	let { version, fresh, here, shows, refused }: Props = $props();

	const vertical = isVertical();
	const post = $derived(`${here}${here.includes('?') ? '&' : '?'}/confirm`);
	const send = sent({
		to: () => shows(),
		// Refused, it was changed meanwhile: the next press is about the word as it is now.
		after: ({ result }) => (result.type === 'failure' ? refreshAll() : undefined)
	});
</script>

<div class={['vouch', vertical && 'v']}>
	{#if refused?.errors?.form}
		<Notice tone="error" text={errorText(refused.errors.form)} />
	{/if}
	{#if fresh}
		<form method="POST" action={post} use:enhance={send}>
			<input type="hidden" name="version" value={version} />
			<p><Text of={m.admin_confirmText} /></p>
			<Button label={m.admin_confirm} type="submit" />
		</form>
	{:else}
		<p><Text of={m.ed_passkeyNeeded} /></p>
		<Button
			label={m.ed_passkeyCheck}
			href={localize(`/account?passkey=1&redirectTo=${encodeURIComponent(here)}`)}
		/>
	{/if}
</div>

<style>
	.vouch,
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.875rem 2rem;
		width: 100%;
	}

	p {
		margin: 0;
	}

	.v,
	.v form {
		flex-wrap: nowrap;
		align-items: flex-start;
		justify-content: flex-start;
		width: auto;
	}

	.v p {
		--down: 14rem;
		font-size: 1.125rem;
	}
</style>
