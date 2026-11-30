<script lang="ts">
	// Adding a passkey (with a name for it) or confirming one, with what came
	// of it. Both need JavaScript, as the browser's passkey prompt does: the
	// button wakes once the page runs, and says so where it cannot.
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import { land } from '#lib/ui/submit.ts';
	import type { Message } from '#lib/ui/words.ts';
	import { addPasskey, confirmPasskey, type Outcome } from './passkeys.ts';

	type Props = {
		kind: 'add' | 'confirm';
		/** After it worked: reload what the page shows. */
		ondone?: () => unknown;
		variant?: 'primary' | 'secondary';
		/** Opens the browser's prompt as soon as the page runs, as when an editor action sent the person here. */
		auto?: boolean;
	};

	let { kind, ondone, variant = 'primary', auto = false }: Props = $props();

	const vertical = isVertical();
	let running = $state(false);
	let busy = $state(false);
	let name = $state('');
	let form = $state<HTMLFormElement>();
	let outcome = $state<Outcome | null>(null);

	onMount(() => {
		running = true;
		if (auto) void run(null, true);
	});

	const FAILED: Record<Exclude<Outcome, { ok: true }>['reason'], Message> = {
		unsupported: m.account_passkeyUnsupported,
		cancelled: m.account_passkeyCancelled,
		'passkey-needed': m.account_passkeyChangeFirst,
		failed: m.account_passkeyFailed
	};

	async function run(event: SubmitEvent | null, quiet = false) {
		event?.preventDefault();
		if (busy) return;
		busy = true;
		outcome = null;
		const result = kind === 'add' ? await addPasskey(name) : await confirmPasskey();
		busy = false;
		// Some browsers open the prompt only from a click; that refusal leaves the button to press.
		if (quiet && !result.ok && result.reason === 'cancelled') return;
		outcome = result;
		if (result.ok) {
			name = '';
			await ondone?.();
		}
		await land(form, result.ok);
	}
</script>

<form bind:this={form} class={['passkey-action', vertical && 'upright']} onsubmit={(e) => run(e)}>
	{#if kind === 'add'}
		<TextField
			label={m.account_passkeyName}
			hint={m.account_passkeyNameHint}
			name="passkey-name"
			bind:value={name}
			maxlength={60}
			autocomplete="off"
			optional
		/>
	{/if}
	<Button
		type="submit"
		icon="key"
		label={kind === 'add' ? m.account_passkeyAdd : m.account_passkeyConfirm}
		{variant}
		{busy}
		disabled={!running}
	/>
	{#if busy}
		<Notice live text={m.account_passkeyWaiting} />
	{:else if outcome?.ok}
		<Notice
			tone="success"
			live
			text={kind === 'add' ? m.account_passkeyAdded : m.account_passkeyConfirmed}
		/>
	{:else if outcome}
		<Notice tone="error" text={FAILED[outcome.reason]} />
	{/if}
	<noscript>
		<Notice tone="warning" text={m.account_needsScript} />
	</noscript>
</form>

<style>
	.passkey-action {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.upright {
		flex-direction: row;
		max-height: 100%;
	}
</style>
