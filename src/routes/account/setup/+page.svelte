<script lang="ts">
	// A new contributor's first page, in three steps that stand together: their given and their
	// father's name (bichig required; the rest of a name is added later, on the account page), how
	// they are shown, and the terms, accepted in so many words. Nothing they do on the site counts
	// before this is done. Someone who will not accept them can delete the sign-in instead, from a
	// fold at the end.
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import NameFields from '#lib/account/NameFields.svelte';
	import { nameError, PART_LABEL, shownIn } from '#lib/account/name.ts';
	import { SETUP_PARTS } from '#lib/contributors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { MEANINGS } from '#lib/shell/site.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import { say } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import { DISPLAY_OPTIONS } from '../display.ts';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	let display = $state(untrack(() => form?.display ?? data.display));
	let saving = $state(false);
	let typed = $state(untrack(() => form?.values ?? data.values));

	const name = $derived(shownIn(typed));
	const errors = $derived(form?.errors ?? []);
	const refused = $derived(errors.length > 0 || !!form?.termsMissing);
</script>

<Seo title={m.seoAccountSetupTitle()} path="/account/setup" index={false} />

{#snippet shows(way: 'named' | 'numbered')}
	{#if way === 'numbered'}
		<Figure of={sayNumbered(data.number)} />
	{:else if vertical || name?.script === 'bichig'}
		<span class={[!name && 'none']}>
			<Spelling text={name?.text ?? PART_LABEL.given({}, { locale: 'mn-Mong' })} columns={2} />
		</span>
	{:else}
		<span class={[!name && 'none']}>{name?.text ?? PART_LABEL.given()}</span>
	{/if}
{/snippet}

<Page title={m.account_setupTitle} lead={m.account_setupLead}>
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

		<Panels class="steps">
			<Panel step={1} title={m.account_nameTitle} class="name">
				<NameFields
					bind:typed
					stored={data.values}
					sent={form?.values}
					{errors}
					parts={SETUP_PARTS}
				/>
			</Panel>

			<Panel step={2} title={m.account_display} class="display">
				<RadioGroup
					label={m.account_display}
					name="display"
					bind:value={display}
					hint={m.account_displaySwitch}
					options={DISPLAY_OPTIONS}
					show={shows}
					titled
				/>
			</Panel>

			<Panel step={3} title={m.account_termsShort} class="terms">
				<div class="accept">
					<ul>
						<li>
							<Text
								of={say(m.account_termsLicence, {
									site: MEANINGS.name,
									set: MEANINGS.licence.name
								})}
							/>
						</li>
						<li><Text of={m.account_termsHistory} /></li>
						<li><Text of={m.account_termsName} /></li>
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
				{#snippet foot()}
					<Button type="submit" variant="primary" label={m.account_setupSave} busy={saving} />
				{/snippet}
			</Panel>
		</Panels>

		{#if data.redirectTo}<input type="hidden" name="redirectTo" value={data.redirectTo} />{/if}
	</form>

	<div class={['refuse', vertical && 'v']}>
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
	</div>
</Page>

<style>
	.setup {
		display: grid;
		gap: 1.25rem;
	}

	.none {
		opacity: 0.14;
	}

	.accept,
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

	/* The name and how it is shown in one band, the terms in the next. */
	.v :global(.name) {
		--basis: 38rem;
		--share: 3;
	}

	.v :global(.display) {
		--basis: 21rem;
	}

	.v :global(.terms) {
		--basis: 100%;
	}

	.refuse.v {
		--down: 8rem;
	}

	.v :is(ul, .accept),
	.decline.v {
		--down: 13rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem 1.75rem;
		font-size: 1.125rem;
	}

	.v :is(ul, a, p) :global(.mongol) {
		--leading: 1.4;
	}

	/* What is accepted stands by what is pressed. */
	.v .accept > :global(.checkbox) {
		margin-left: auto;
	}

	@media (width >= 64rem) {
		.h :global(.steps) {
			grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
		}

		.h :global(.name) {
			grid-row: span 2;
			align-self: stretch;
		}

		.h :global(.name .stands) {
			--max: 4.25rem;
			--room: 15rem;
		}
	}
</style>
