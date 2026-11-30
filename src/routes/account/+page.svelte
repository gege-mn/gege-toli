<script lang="ts">
	// The person's own account: who they are here (number and role), their
	// name and how it is shown, their passkeys, signing out, and deleting the
	// account. Each part is its own form, so each works without JavaScript;
	// only passkeys need it, as the browser's passkey prompt does.
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import NameFields from '#lib/account/NameFields.svelte';
	import { fullIn, nameError } from '#lib/account/name.ts';
	import PasskeyAction from '#lib/account/PasskeyAction.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { roleLabel, sayDate, sayNumeral } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import { ROLE_TONE } from '#lib/ui/roles.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import { DISPLAY_OPTIONS } from './display.ts';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();

	let display = $state(untrack(() => data.display));
	let busy = $state<string | null>(null);

	// The part that asked for the passkey goes once it is confirmed; this says that it was.
	let confirmed = $state(false);
	const checked = async () => {
		confirmed = true;
		await refreshAll();
	};

	/** Sends a part's form in place; done, what opened to hold it closes. */
	const keep = (part: string) =>
		sent({
			keep: true,
			before: () => void (busy = part),
			after: ({ result, formElement }) => {
				busy = null;
				if (result.type !== 'failure') formElement.closest('details')?.removeAttribute('open');
			}
		});

	const nameForm = $derived(form?.form === 'name' ? form : null);
	const nameErrors = $derived((nameForm && 'errors' in nameForm && nameForm.errors) || []);
	const shown = $derived({
		bichig: fullIn(data.values, 'bichig'),
		cyrillic: fullIn(data.values, 'cyrillic'),
		latin: fullIn(data.values, 'latin')
	});
	/** The name form stays open while it has something to say. */
	const editing = $derived(nameErrors.length > 0 || shown.bichig === '');
	/** The page asks for a check at its head; the passkeys' own part then does not ask again. */
	const called = $derived((data.editor || data.check) && !data.passkeyFresh);
	const hasPasskeys = $derived(data.passkeys.length > 0);
	// Adding or removing a passkey on an account that has one needs one confirmed first.
	const mayChange = $derived(!hasPasskeys || data.passkeyRecent);
	const passkeyProblem = $derived(
		form?.form === 'passkeys' && 'code' in form
			? form.code === 'passkey-needed'
				? m.account_passkeyChangeFirst
				: m.account_passkeyFailed
			: undefined
	);
	const DELETE_PROBLEM: Record<string, Message> = {
		unsure: m.account_deleteSureRequired,
		owner: m.account_deleteOwner,
		'passkey-needed': m.account_deletePasskeyFirst
	};
	const deleteProblem = $derived(
		form?.form === 'delete' && 'code' in form && form.code ? DELETE_PROBLEM[form.code] : undefined
	);
</script>

<Seo title={m.seoAccountTitle()} path="/account" index={false} />

<div class={['account', vertical ? 'v' : 'h']}>
	<header class="head">
		<h1><Text of={m.account} /></h1>
		{#if shown.bichig}
			<div class="me">
				<Bichig text={shown.bichig} twin={shown.cyrillic || undefined} size="xl" class="me-art" />
				{#if shown.cyrillic || shown.latin}
					<div class="me-captions" aria-hidden={shown.cyrillic ? 'true' : undefined}>
						{#if shown.cyrillic}<p lang="mn-Cyrl">{shown.cyrillic}</p>{/if}
						{#if shown.latin}<p class="dim" lang="mn-Latn">{shown.latin}</p>{/if}
					</div>
				{/if}
			</div>
		{/if}
		<dl class="who">
			<div>
				<dt><Text of={m.account_number} /></dt>
				<dd><span class="number figure"><Figure of={sayNumeral(data.number)} /></span></dd>
			</div>
			<div>
				<dt><Text of={m.account_role} /></dt>
				<dd><Badge label={roleLabel(data.role)} tone={ROLE_TONE[data.role]} icon="user" /></dd>
			</div>
		</dl>
	</header>

	{#if called}
		<Card as="section" tone="accent" class="part" aria-labelledby="editor-title">
			<h2 id="editor-title"><Text of={m.account_editorTitle} /></h2>
			<p><Text of={hasPasskeys ? m.account_editorStale : m.account_editorNone} /></p>
			{#if hasPasskeys}
				<PasskeyAction
					kind="confirm"
					auto={data.check}
					ondone={() => (data.redirectTo ? location.assign(data.redirectTo) : checked())}
				/>
			{:else}
				<Button label={m.account_passkeyAdd} href="#passkeys-title" icon="key" variant="primary" />
			{/if}
		</Card>
	{/if}

	{#if confirmed && !called}
		<Notice tone="success" live text={m.account_passkeyConfirmed} />
	{/if}

	<Card as="section" class="part" aria-labelledby="name-title">
		<h2 id="name-title"><Text of={m.account_nameTitle} /></h2>
		{#if nameForm && 'saved' in nameForm}
			<Notice tone="success" live text={m.account_saved} />
		{/if}
		<details class="edit" open={editing}>
			<summary class="edit-open">
				<Icon name="edit" size={16} /><Text of={m.account_nameEdit} />
			</summary>
			<form method="POST" action="?/name" class="stack" use:enhance={keep('name')}>
				{#if nameErrors.length > 0}
					<Notice tone="error" text={nameError(nameErrors) ?? m.account_errorForm} />
				{/if}
				<NameFields
					values={(nameForm && 'values' in nameForm && nameForm.values) || data.values}
					errors={nameErrors}
					display={data.display}
					number={data.number}
				/>
				<Button type="submit" variant="primary" label={m.account_save} busy={busy === 'name'} />
			</form>
		</details>
	</Card>

	<Card as="section" class="part" aria-labelledby="display-title">
		<h2 id="display-title"><Text of={m.account_display} /></h2>
		<form method="POST" action="?/display" class="stack" use:enhance={keep('display')}>
			<RadioGroup
				label={m.account_display}
				name="display"
				bind:value={display}
				hint={m.account_displaySwitch}
				options={DISPLAY_OPTIONS}
				class="bare"
			/>
			{#if form?.form === 'display' && 'saved' in form}
				<Notice tone="success" live text={m.account_saved} />
			{/if}
			<Button type="submit" label={m.account_save} busy={busy === 'display'} />
		</form>
	</Card>

	<Card as="section" class="part" aria-labelledby="passkeys-title">
		<h2 id="passkeys-title"><Text of={m.account_passkeys} /></h2>
		<p class="dim"><Text of={m.account_passkeysLead} /></p>
		{#if form?.form === 'passkeys' && 'renamed' in form}
			<Notice tone="success" live text={m.account_saved} />
		{:else if form?.form === 'passkeys' && 'removed' in form}
			<Notice tone="success" live text={m.account_passkeyRemoved} />
		{:else if passkeyProblem}
			<Notice tone="error" text={passkeyProblem} />
		{/if}
		{#if hasPasskeys}
			<ul class="passkeys">
				{#each data.passkeys as passkey (passkey.id)}
					<li class="passkey">
						<p class="passkey-name">
							{#if passkey.name}<span>{passkey.name}</span>{:else}<Text
									of={m.account_passkeyUnnamed}
								/>{/if}
						</p>
						<dl class="dates">
							<div>
								<dt><Text of={m.account_passkeyCreated} /></dt>
								<dd class="figure"><Figure of={sayDate(passkey.createdAt)} /></dd>
							</div>
							<div>
								<dt><Text of={m.account_passkeyUsed} /></dt>
								<dd>
									{#if passkey.usedAt}<span class="figure">
											<Figure of={sayDate(passkey.usedAt)} />
										</span>{:else}<Text of={m.account_passkeyNeverUsed} />{/if}
								</dd>
							</div>
						</dl>
						<details class="more">
							<summary><Text of={m.account_passkeyRename} /></summary>
							<form method="POST" action="?/rename" class="row" use:enhance={keep('rename')}>
								<input type="hidden" name="id" value={passkey.id} />
								<TextField
									label={m.account_passkeyName}
									name="name"
									value={passkey.name ?? ''}
									maxlength={60}
									autocomplete="off"
								/>
								<Button type="submit" size="sm" label={m.account_save} />
							</form>
						</details>
						<details class="more">
							<summary><Text of={m.account_passkeyRemove} /></summary>
							<form method="POST" action="?/remove" class="row" use:enhance={keep('remove')}>
								<input type="hidden" name="id" value={passkey.id} />
								<p><Text of={m.account_passkeyRemoveAsk} /></p>
								<Button
									type="submit"
									size="sm"
									variant="danger"
									label={m.account_passkeyRemove}
									disabled={!data.passkeyRecent}
								/>
							</form>
						</details>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="dim"><Text of={m.account_passkeysNone} /></p>
		{/if}
		{#if mayChange}
			<PasskeyAction kind="add" variant="secondary" ondone={refreshAll} />
		{:else}
			<p class="dim"><Text of={m.account_passkeyChangeFirst} /></p>
			{#if !called}<PasskeyAction kind="confirm" variant="secondary" ondone={checked} />{/if}
		{/if}
	</Card>

	<Card as="section" class="part" aria-labelledby="signout-title">
		<h2 id="signout-title"><Text of={m.signOut} /></h2>
		<div class="row">
			<form method="POST" action={localize('/signout')}>
				<Button type="submit" icon="signout" label={m.signOut} />
			</form>
			<form method="POST" action="?/everywhere">
				<Button type="submit" icon="signout" label={m.account_signOutAll} />
			</form>
		</div>
		<p class="dim"><Text of={m.account_signOutAllHint} /></p>
	</Card>

	<section class="part danger-zone" aria-labelledby="delete-title">
		{#if data.role === 'owner'}
			<h2 id="delete-title"><Text of={m.account_delete} /></h2>
			<p class="dim"><Text of={m.account_deleteOwner} /></p>
		{:else}
			<details class="leave" open={form?.form === 'delete'}>
				<summary><h2 id="delete-title"><Text of={m.account_delete} /></h2></summary>
				<div class="leaving">
					<ul class="facts">
						<li><Text of={m.account_deleteGoes} /></li>
						<li><Text of={m.account_deleteStays} /></li>
						<li><Text of={m.account_deleteAgain} /></li>
					</ul>
					<form method="POST" action="?/delete" class="stack" use:enhance={keep('delete')}>
						<Checkbox
							label={m.account_deleteSure}
							name="sure"
							value="yes"
							error={form?.form === 'delete' && 'code' in form && form.code === 'unsure'
								? m.account_deleteSureRequired
								: undefined}
							required
						/>
						{#if deleteProblem && !(form?.form === 'delete' && 'code' in form && form.code === 'unsure')}
							<Notice tone="error" text={deleteProblem} />
						{/if}
						{#if hasPasskeys && !data.passkeyRecent}
							<p class="dim"><Text of={m.account_deletePasskeyFirst} /></p>
						{/if}
						<Button
							type="submit"
							variant="danger"
							label={m.account_delete}
							busy={busy === 'delete'}
							disabled={hasPasskeys && !data.passkeyRecent}
						/>
					</form>
				</div>
			</details>
		{/if}
	</section>
</div>

<style>
	.account {
		display: flex;
	}

	h1,
	h2,
	p,
	dl,
	dd {
		margin: 0;
	}

	h2 {
		font-size: 1.125rem;
		font-weight: 600;
	}

	.dim {
		color: var(--color-dim);
	}

	.who {
		display: flex;
		gap: 1.5rem;
	}

	.who > div {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	dt {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.number {
		font-size: 1.5rem;
		font-weight: 300;
		line-height: 1.2;
	}

	.stack {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
	}

	.stack > :global(*:not(.button)) {
		align-self: stretch;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.75rem;
	}

	.row form {
		margin: 0;
	}

	.passkeys {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.passkey {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.875rem 0 0;
		border-top: 1px solid var(--color-hairline);
	}

	.passkey-name {
		font-weight: 600;
	}

	.dates {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
		font-size: 0.875rem;
	}

	.dates div {
		display: flex;
		gap: 0.375rem;
	}

	.more summary {
		display: inline-flex;
		min-height: 2.25rem;
		align-items: center;
		color: var(--color-acc);
		font-size: 0.9375rem;
		font-weight: 500;
		cursor: pointer;
	}

	.more[open] summary {
		margin-bottom: 0.5rem;
	}

	.facts {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin: 0;
		padding: 0 0 0 1.25rem;
		line-height: 1.5;
		list-style: disc;
	}

	.me {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
	}

	.me :global(.me-art) {
		max-height: 12rem;
		color: var(--color-ink);
	}

	.me-captions {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: break-word;
		gap: 0.125rem;
		font-size: 1.125rem;
	}

	.edit-open,
	.leave summary {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		cursor: pointer;
		list-style: none;
	}

	.edit-open {
		padding: 0 1rem;
		border: 1px solid var(--color-edge);
		border-radius: 0.875rem;
		color: var(--color-ink);
		font-weight: 500;
	}

	.edit-open:hover {
		border-color: var(--color-acc);
		color: var(--color-acc);
	}

	.edit[open] > .edit-open {
		display: none;
	}

	.edit-open::-webkit-details-marker,
	.leave summary::-webkit-details-marker {
		display: none;
	}

	.leave summary h2 {
		color: var(--color-danger);
		font-size: 1rem;
		font-weight: 500;
	}

	.leave summary::after {
		content: '';
		width: 0.5rem;
		height: 0.5rem;
		border-right: 1.5px solid var(--color-danger);
		border-bottom: 1.5px solid var(--color-danger);
		transform: rotate(45deg) translateY(-2px);
	}

	.leave[open] summary {
		margin-bottom: 0.75rem;
	}

	.danger-zone {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0 0.25rem;
	}

	.leaving {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.account :global(.bare > .label) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	/* Across: the parts down the page. */
	.h {
		flex-direction: column;
		gap: 1.5rem;
		max-width: 46rem;
		padding-top: clamp(1rem, 4vh, 3rem);
	}

	.h .head {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	/* The passkey's two actions side by side; one opened takes the whole row. */
	.h .passkey {
		flex-flow: row wrap;
		column-gap: 1.25rem;
	}

	.h .passkey > :not(.more),
	.h .more[open] {
		flex-basis: 100%;
	}

	/* A name too long to stand beside the script goes under it, whole. */
	.h .me {
		flex-wrap: wrap;
		padding: 1.25rem 1.5rem;
		border: 1px solid var(--color-hairline);
		border-radius: 1.25rem;
		background: color-mix(in srgb, var(--color-paper) 96%, var(--color-acc));
	}

	.h h1 {
		font-size: clamp(1.75rem, 4vw, 2.25rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	/* In columns: each part a box along the canvas, read from its title. */
	.v {
		align-items: stretch;
		gap: clamp(1.25rem, 3vw, 2rem);
		height: 100%;
	}

	.v .head {
		display: flex;
		gap: 1.25rem;
		padding-top: clamp(0.5rem, 3vh, 2rem);
	}

	.v h1 {
		font-size: clamp(1.875rem, min(4vw, 6vh), 2.75rem);
		font-weight: 400;
	}

	.v h2 {
		font-size: 1.25rem;
		font-weight: 400;
	}

	.v :global(.mongol) {
		--leading: 1.5;
		max-height: calc(var(--room) - 2rem);
	}

	.v .who {
		flex-direction: column;
	}

	.v .me,
	.v .me-captions,
	.v .edit[open],
	.v .leave[open],
	.v .leaving {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		max-height: 100%;
	}

	.v .me-captions p {
		writing-mode: vertical-lr;
		white-space: nowrap;
	}

	/* In its card. */
	.v .edit {
		--fields-room: calc(var(--room) - 4.5rem);
	}

	.v .edit-open,
	.v .leave summary {
		flex-direction: column;
		padding: 1rem 0;
		width: 2.75rem;
	}

	.v .danger-zone {
		flex-direction: row;
	}

	.v .passkey {
		padding: 0 0 0 0.875rem;
		border-top: 0;
		border-left: 1px solid var(--color-hairline);
	}

	.v .who > div,
	.v .dates div {
		flex-direction: row;
		align-items: flex-start;
	}

	.v .stack,
	.v .facts,
	.v .passkeys,
	.v .passkey,
	.v .dates {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .stack > :global(*:not(.button)) {
		align-self: auto;
	}

	.v .facts {
		padding: 0;
		list-style: none;
	}

	/* Inside its card, under its circle. */
	.v :global(.bare .choices .choice .mongol) {
		max-height: calc(var(--room) - 8.5rem);
	}

	.v .row {
		flex-wrap: nowrap;
		align-items: flex-start;
	}
</style>
