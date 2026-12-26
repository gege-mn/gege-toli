<script lang="ts">
	// A new contributor's first page: their name (bichig required), how they are shown, and the
	// terms, accepted in so many words. Nothing they do on the site counts before this is done.
	// Someone who will not accept them can delete the sign-in instead, from a fold at the end.
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import Fold from '#lib/ui/Fold.svelte';
	import NameFields from '#lib/account/NameFields.svelte';
	import { nameError } from '#lib/account/name.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';
	import { DISPLAY_OPTIONS } from '../display.ts';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	let display = $state(untrack(() => form?.display ?? data.display));
	let saving = $state(false);

	const errors = $derived(form?.errors ?? []);
	const refused = $derived(errors.length > 0 || !!form?.termsMissing);
</script>

<Seo title={m.seoAccountSetupTitle()} path="/account/setup" index={false} />

<Page title={m.account_setupTitle} lead={m.account_setupLead} narrow>
	<form
		method="POST"
		class={['setup', vertical ? 'v' : 'h']}
		novalidate
		use:enhance={sent({
			keep: true,
			before: () => void (saving = true),
			after: () => (saving = false)
		})}
	>
		{#if refused}
			<Notice tone="error" text={nameError(errors) ?? m.account_errorForm} />
		{/if}

		<NameFields
			values={form?.values ?? data.values}
			{errors}
			{display}
			number={data.number}
			level={2}
		/>

		<RadioGroup
			label={m.account_display}
			name="display"
			bind:value={display}
			hint={m.account_displaySwitch}
			options={DISPLAY_OPTIONS}
			class="display"
		/>

		<Part title={m.account_termsShort}>
			<div class="terms">
				<ul>
					<li><Text of={m.account_termsLicence} /></li>
					<li><Text of={m.account_termsHistory} /></li>
				</ul>
				<!-- Beside this one: what has been typed here would be lost. -->
				<a href={localize('/terms')} target="_blank"><Text of={m.account_termsRead} /></a>
				<Checkbox
					label={m.account_termsAccept}
					name="terms"
					value="yes"
					checked={form?.terms ?? false}
					error={form?.termsMissing ? m.account_termsRequired : undefined}
					required
				/>
			</div>
		</Part>

		{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
		<div><Button type="submit" variant="primary" label={m.account_setupSave} busy={saving} /></div>
	</form>

	<Fold title={m.account_setupDecline}>
		<form
			method="POST"
			action={`${localize('/account')}?/delete`}
			class={['decline', vertical ? 'v' : 'h']}
		>
			<p><Text of={m.account_deleteGoes} /></p>
			<Checkbox label={m.account_deleteSure} name="sure" value="yes" required />
			<Button type="submit" variant="danger" label={m.account_delete} />
		</form>
	</Fold>
</Page>

<style>
	.setup {
		display: grid;
		gap: 2.5rem;
	}

	/* The question is a title here, as the parts of the page have. */
	.setup > :global(.display > .label) {
		--weight: var(--bold);
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	.setup > :global(:is(.display, .part)) {
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	.setup.v > :global(:is(.display, .part)) {
		margin-left: -0.375rem;
		padding-left: 0.375rem;
	}

	.terms,
	.decline {
		display: grid;
		justify-items: start;
		gap: 1.25rem;
		line-height: 1.5;
	}

	ul,
	p {
		margin: 0;
	}

	ul {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		text-wrap: pretty;
		list-style: none;
	}

	p {
		color: var(--color-dim);
	}

	a {
		color: var(--color-acc);
		font-weight: 550;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-ink);
	}

	/* Side by side, a block of columns each. */
	.v :is(ul, .terms),
	.decline.v {
		--down: 15rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.5rem;
		font-size: 1.1875rem;
	}

	.v :is(ul, a, p) :global(.mongol) {
		--leading: 1.4;
	}
</style>
