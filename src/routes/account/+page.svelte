<script lang="ts">
	// The person's own account, a panel to each part of it: who they are, how they are shown, their
	// passkeys, signing out; and under them, folded, deleting the account. An editor's checked name
	// is not changed here but asked for, with proof, and waits for another editor. Each part is its own
	// form, so each works without JavaScript; only passkeys need it, as the browser's passkey
	// prompt does.
	import { onMount, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import FileField from '#lib/ui/FileField.svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import FreeText from '#lib/admin/FreeText.svelte';
	import NameFields from '#lib/account/NameFields.svelte';
	import { nameError, shownIn } from '#lib/account/name.ts';
	import OwnName from '#lib/account/OwnName.svelte';
	import PasskeyAction from '#lib/account/PasskeyAction.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { roleLabel, sayNumbered } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import RadioGroup from '#lib/ui/RadioGroup.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import When from '#lib/ui/When.svelte';
	import type { Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';
	import { DISPLAY_OPTIONS } from './display.ts';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const mode = vertical ? 'v' : 'h';

	let display = $state(untrack(() => data.display));
	let busy = $state<string | null>(null);
	let js = $state(false);
	onMount(() => (js = true));

	// What the passkey prompt did, and in which part: the form that asked may be gone once it is done.
	// It and a form's answer are never both shown, only the later of the two.
	let done = $state<{ part: 'call' | 'passkeys'; text: Message }>();
	const did = async (part: 'call' | 'passkeys', text: Message) => {
		done = { part, text };
		await refreshAll();
	};

	/** Sends a part's form in place; done, what opened to hold it closes. */
	const keep = (part: string) =>
		sent({
			keep: true,
			before: () => void (busy = part),
			after: async ({ result, formElement }) => {
				busy = null;
				done = undefined;
				if (result.type !== 'failure') formElement.closest('details')?.removeAttribute('open');
				// The name was checked, or what waited was decided, since the page was opened.
				else if (result.data?.proof || result.data?.gone) await refreshAll();
			}
		});

	const NAME_REFUSED: Record<string, Message> = {
		same: m.account_errorSameName,
		open: m.admin_errorDuplicate,
		proof: m.account_errorForm,
		'too-large': m.account_errorForm
	};
	const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

	const nameForm = $derived(form?.form === 'name' ? form : null);
	const nameErrors = $derived((nameForm && 'errors' in nameForm && nameForm.errors) || []);
	/** What was wrong with a checked name's proof, or with asking at all. */
	const refusal = $derived(nameForm && 'proof' in nameForm ? nameForm.proof : undefined);
	const nameProblem = $derived(
		nameErrors.length > 0
			? (nameError(nameErrors) ?? m.account_errorForm)
			: refusal && NAME_REFUSED[refusal]
	);
	const nameDone = $derived(
		done || !nameForm
			? undefined
			: 'saved' in nameForm
				? m.account_saved
				: 'sent' in nameForm
					? m.account_nameSent
					: 'withdrawn' in nameForm
						? m.ed_doneWithdrawn
						: undefined
	);
	const asked = $derived(data.nameAsked);
	/** Refused since something else happened first: said above whatever stands there now. */
	const late = $derived(
		nameForm && 'gone' in nameForm ? m.admin_errorState : asked?.waits ? nameProblem : undefined
	);
	/** The name its form begins with: one that was turned down may only need a clearer picture. */
	const begun = $derived((data.nameLocked && asked?.values) || data.values);
	const named = $derived(data.values['bichig.given'] !== '');
	const name = $derived(shownIn(data.values));
	/** The page asks for a check at its head; the passkeys' own part then does not ask again. */
	const called = $derived((data.editor || data.check) && !data.passkeyFresh);
	const hasPasskeys = $derived(data.passkeys.length > 0);
	// Adding or removing a passkey on an account that has one needs one confirmed first.
	const mayChange = $derived(!hasPasskeys || data.passkeyRecent);
	const passkeys = $derived(!done && form?.form === 'passkeys' ? form : null);
	const passkeyProblem = $derived(
		passkeys && 'code' in passkeys
			? passkeys.code === 'passkey-needed'
				? m.account_passkeyChangeFirst
				: m.account_passkeyFailed
			: undefined
	);
	const DELETE_PROBLEM: Record<string, Message> = {
		owner: m.account_deleteOwner,
		'passkey-needed': m.account_deletePasskeyFirst
	};
	const undeleted = $derived(form?.form === 'delete' && 'code' in form ? form.code : undefined);
</script>

<Seo title={m.seoAccountTitle()} path="/account" index={false} />

{#snippet shows(way: 'named' | 'numbered')}
	{#if way === 'numbered' || !name}
		<Figure of={sayNumbered(data.number)} />
	{:else if vertical || name.script === 'bichig'}
		<Spelling text={name.text} columns={2} />
	{:else}
		{name.text}
	{/if}
{/snippet}

<Page title={m.account}>
	{#if done?.part === 'call'}<Notice tone="success" live text={done.text} />{/if}

	<Panels small class="account">
		{#if called}
			<Panel title={m.account_editorTitle} id="editor-title" class="call">
				<div class={['stack', mode]}>
					<p><Text of={hasPasskeys ? m.account_editorStale : m.account_editorNone} /></p>
					{#if hasPasskeys}
						<PasskeyAction
							kind="confirm"
							auto={data.check}
							ondone={() =>
								data.redirectTo
									? location.assign(data.redirectTo)
									: did('call', m.account_passkeyConfirmed)}
						/>
					{:else}
						<PasskeyAction kind="add" ondone={() => did('call', m.account_passkeyAdded)} />
					{/if}
				</div>
			</Panel>
		{/if}

		<Panel title={m.account_nameTitle} class="name">
			<div class={['stack', mode]}>
				{#if nameDone}<Notice tone="success" live text={nameDone} />{/if}
				{#if late}<Notice tone="error" text={late} />{/if}
				<div class={['me', mode]}>
					{#if named}<OwnName values={data.values} />{/if}
					<p class={['who dim', mode]}>
						<Figure of={sayNumbered(data.number)} />
						<Text of={roleLabel(data.role)} />
					</p>
					<p class={['links', mode]}>
						<a href={localize(`/u/${data.number}`)}><Text of={m.info_changes} /></a>
						<a href={localize(`/suggestions?person=${data.number}`)}>
							<Text of={m.navSuggestions} />
						</a>
					</p>
				</div>
				{#if asked?.waits}
					<form
						method="POST"
						action="?/withdrawName"
						class={['edit', mode]}
						use:enhance={keep('withdrawName')}
					>
						<p class="dim"><Text of={m.account_nameWaiting} /></p>
						<OwnName values={asked.values} />
						<Button type="submit" label={m.ed_withdraw} busy={busy === 'withdrawName'} />
					</form>
				{:else}
					{#if asked && data.nameLocked}
						<Notice
							tone="warning"
							text={asked.reason ? m.account_nameDeclined : m.account_nameLapsed}
						>
							{#if asked.reason}<p><FreeText text={asked.reason} /></p>{/if}
						</Notice>
					{/if}
					<Fold title={m.account_nameEdit} open={!!nameProblem || !named}>
						<form
							method="POST"
							action="?/name"
							enctype={data.nameLocked ? 'multipart/form-data' : undefined}
							class={['edit', mode]}
							use:enhance={keep('name')}
						>
							{#if nameProblem}<Notice tone="error" text={nameProblem} />{/if}
							{#if data.nameLocked}<p class="why"><Text of={m.account_nameLocked} /></p>{/if}
							<NameFields
								stored={begun}
								sent={nameForm && 'values' in nameForm ? nameForm.values : undefined}
								errors={nameErrors}
							/>
							{#if data.nameLocked}
								<FileField
									label={m.account_proof}
									name="proof"
									choose={m.account_proofChoose}
									types={PROOF_TYPES}
									wanted={m.account_errorProof}
									max={data.proofMax}
									tooLarge={m.account_errorProofSize}
									hint={m.account_proofHint}
									error={refusal === 'proof'
										? m.account_errorProof
										: refusal === 'too-large'
											? m.account_errorProofSize
											: undefined}
									required
									class="proof"
								/>
							{/if}
							<Button
								type="submit"
								variant="primary"
								label={data.nameLocked ? m.account_nameSend : m.account_save}
								busy={busy === 'name'}
							/>
						</form>
					</Fold>
				{/if}
			</div>
		</Panel>

		<Panel title={m.account_display} class="display">
			<form method="POST" action="?/display" class={['edit', mode]} use:enhance={keep('display')}>
				{#if !done && form?.form === 'display' && 'saved' in form}
					<Notice tone="success" live text={m.account_saved} />
				{/if}
				<RadioGroup
					label={m.account_display}
					name="display"
					bind:value={display}
					options={DISPLAY_OPTIONS}
					show={shows}
					titled
				/>
				<Button
					type="submit"
					variant={display === data.display ? 'secondary' : 'primary'}
					label={m.account_save}
					busy={busy === 'display'}
				/>
			</form>
		</Panel>

		<Panel title={m.account_passkeys} id="passkeys-title" class="passkeys">
			<div class={['stack', mode]}>
				<p class="dim"><Text of={m.account_passkeysLead} /></p>
				{#if done?.part === 'passkeys'}<Notice tone="success" live text={done.text} />{/if}
				{#if passkeyProblem}
					<Notice tone="error" text={passkeyProblem} />
				{:else if passkeys}
					<Notice
						tone="success"
						live
						text={'removed' in passkeys ? m.account_passkeyRemoved : m.account_saved}
					/>
				{/if}
				{#if hasPasskeys}
					<ul>
						{#each data.passkeys as passkey (passkey.id)}
							<li class={mode}>
								<p class="passkey">
									{#if passkey.name}{passkey.name}{:else}<Text of={m.account_passkeyUnnamed} />{/if}
								</p>
								<p class={['dates dim', mode]}>
									<span>
										<Text of={m.account_passkeyCreated} />
										<When at={passkey.createdAt} />
									</span>
									<span>
										{#if passkey.usedAt}
											<Text of={m.account_passkeyUsed} /> <When at={passkey.usedAt} />
										{:else}
											<Text of={m.account_passkeyNeverUsed} />
										{/if}
									</span>
								</p>
								<div class={['folds', mode]}>
									<Fold title={m.account_passkeyRename}>
										<form
											method="POST"
											action="?/rename"
											class={['edit', mode]}
											use:enhance={keep('rename')}
										>
											<input type="hidden" name="id" value={passkey.id} />
											<TextField
												label={m.account_passkeyName}
												name="name"
												value={passkey.name ?? ''}
												maxlength={60}
												autocomplete="off"
												class="short"
											/>
											<Button type="submit" label={m.account_save} />
										</form>
									</Fold>
									<Fold title={m.account_passkeyRemove}>
										<form
											method="POST"
											action="?/remove"
											class={['edit', mode]}
											use:enhance={keep('remove')}
										>
											<input type="hidden" name="id" value={passkey.id} />
											<p><Text of={m.account_passkeyRemoveAsk} /></p>
											<Button
												type="submit"
												variant="danger"
												label={m.account_passkeyRemove}
												disabled={!data.passkeyRecent}
											/>
										</form>
									</Fold>
								</div>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="dim"><Text of={m.account_passkeysNone} /></p>
				{/if}
				{#if !mayChange}
					<p class="dim"><Text of={m.account_passkeyChangeFirst} /></p>
					{#if !called}
						<PasskeyAction
							kind="confirm"
							variant="secondary"
							ondone={() => did('passkeys', m.account_passkeyConfirmed)}
						/>
					{/if}
				{:else if hasPasskeys || !called}
					<Fold title={m.account_passkeyAdd}>
						<PasskeyAction
							kind="add"
							variant="secondary"
							ondone={() => did('passkeys', m.account_passkeyAdded)}
						/>
					</Fold>
				{/if}
			</div>
		</Panel>

		<Panel title={m.account_sessions} class="sessions">
			<div class="buttons">
				<form method="POST" action={localize('/signout')}>
					<Button type="submit" label={m.signOut} />
				</form>
				<form method="POST" action="?/everywhere">
					<Button type="submit" label={m.account_signOutAll} />
				</form>
			</div>
		</Panel>
	</Panels>

	<Fold title={m.account_delete} level={2} open={form?.form === 'delete'}>
		{#if data.role === 'owner'}
			<p class="dim"><Text of={m.account_deleteOwner} /></p>
		{:else}
			<form
				method="POST"
				action="?/delete"
				novalidate={js}
				class={['stack', mode]}
				use:enhance={keep('delete')}
			>
				<div class={['facts', mode]}>
					<p><Text of={m.account_deleteGoes} /></p>
					{#if asked?.waits}<p><Text of={m.account_deleteNameAsked} /></p>{/if}
					<p><Text of={m.account_deleteStays} /></p>
					<p><Text of={m.account_deleteAgain} /></p>
				</div>
				<Checkbox
					label={m.account_deleteSure}
					name="sure"
					value="yes"
					error={undeleted === 'unsure' ? m.account_deleteSureRequired : undefined}
					required
				/>
				{#if undeleted && undeleted in DELETE_PROBLEM}
					<Notice tone="error" text={DELETE_PROBLEM[undeleted]} />
				{:else if hasPasskeys && !data.passkeyRecent}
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
		{/if}
	</Fold>
</Page>

<style>
	.stack,
	.edit {
		display: grid;
		gap: 1.25rem;
		line-height: 1.5;
	}

	:is(.stack, .edit) > :global(.button) {
		justify-self: start;
	}

	.edit > :global(.short),
	.edit :global(.proof) {
		max-width: 26rem;
	}

	p {
		margin: 0;
		text-wrap: pretty;
	}

	.dim {
		color: var(--color-dim);
	}

	/* While it is being changed, the name stands in its fields. */
	.stack:has(> :global(details[open])) > .me {
		display: none;
	}

	.me {
		display: grid;
		gap: 0.75rem;
	}

	.who {
		display: flex;
		gap: 0.625rem;
	}

	/* Side by side, until one is open. */
	.folds {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
	}

	.folds > :global([open]) {
		flex-basis: 100%;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		gap: 0.25rem;
		padding-block: 1rem 0.25rem;
		border-top: 1px solid var(--color-hairline);
	}

	.passkey {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.dates {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
		font-size: 0.9375rem;
	}

	.links {
		display: flex;
		gap: 1.5rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-width: 1.75rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-weight: 550;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-ink);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.facts {
		display: grid;
		gap: 0.75rem;
	}

	/* All in one band where the window is wide; a name being changed takes a band of its own. */
	:global(.panels.v) > :global(.name) {
		--basis: 24rem;
	}

	:global(.panels) > :global(.name:has(.stack > details[open])) {
		--basis: 100%;
	}

	:global(.panels.v) > :global(.display) {
		--basis: 17rem;
	}

	:global(.panels.v) > :global(.passkeys) {
		--basis: 19rem;
	}

	:global(.panels.v) > :global(.sessions) {
		--basis: 9.5rem;
		--share: 0.25;
	}

	/* Everything of a part side by side, columns after columns; what is filled in has its own row. */
	:is(.stack, .facts).v,
	li.v {
		--down: 13rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem 1.25rem;
	}

	.stack.v > :global(:is(.notice, .names, form, ul)),
	li.v > .passkey,
	li.v > .folds > :global([open]) {
		flex-basis: 100%;
	}

	.folds.v,
	.me.v {
		display: contents;
	}

	/* What is pressed comes last, down at the right. */
	.edit.v {
		--down: 13rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem 1.25rem;
	}

	.edit.v > :global(.name) {
		flex: 1 1 30rem;
	}

	.edit.v > :global(.notice) {
		flex-basis: 100%;
	}

	.edit.v > :global(.button) {
		align-self: flex-end;
		margin-left: auto;
	}

	p :global(.mongol) {
		--leading: 1.4;
		font-size: 1.1875rem;
	}

	/* A number or a day and its word are one column. */
	.who.v,
	.dates.v span {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.links.v {
		gap: 0.25rem;
	}

	.links.v a {
		align-items: flex-start;
	}
</style>
