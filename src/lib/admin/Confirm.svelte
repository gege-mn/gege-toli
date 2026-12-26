<script lang="ts">
	// The second step of every admin action, which works without JavaScript:
	// the action's link or fold opens this, which says what will happen, asks
	// why, and posts.
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import { show } from '#lib/ui/submit.ts';
	import Button from '#lib/ui/Button.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import Refusal from './Refusal.svelte';

	type Props = {
		/** The form's action, `?…&/name`. */
		action: string;
		/** What will happen, one point each. */
		points: readonly Label[];
		submit: Label;
		tone?: 'primary' | 'danger';
		/** Back without doing it; a fold is closed instead. */
		cancel?: string;
		/** Hidden fields the action reads. */
		hidden?: Record<string, string | number>;
		/** Asks why, and requires it. */
		reason?: boolean;
		reasonHint?: Label;
		/** What was typed before a refusal. */
		values?: Record<string, string>;
		failure?: { code: string; problems: string[] } | null;
		/** The viewer cannot act yet (no passkey): the form is shown, the button is not pressable. */
		disabled?: boolean;
		/** More fields, before the reason. */
		fields?: Snippet;
		id: string;
	};

	let {
		action,
		points,
		submit,
		tone = 'primary',
		cancel,
		hidden = {},
		reason = true,
		reasonHint,
		values = {},
		failure = null,
		disabled = false,
		fields,
		id
	}: Props = $props();

	const vertical = isVertical();

	// Opened by an action's link (`?do=`), it may be screens away from it.
	let root = $state<HTMLElement>();
	afterNavigate(({ type }) => {
		if (root && type !== 'enter' && page.url.searchParams.has('do')) show(root);
	});
</script>

<div bind:this={root} class={['confirm', vertical ? 'v' : 'h']}>
	{#if failure}<Refusal code={failure.code} problems={failure.problems} />{/if}
	<ul class="points">
		{#each points as point (point)}<li><Text of={point} /></li>{/each}
	</ul>
	<form method="POST" {action}>
		{#each Object.entries(hidden) as [name, value] (name)}
			<input type="hidden" {name} {value} />
		{/each}
		{@render fields?.()}
		{#if reason}
			<TextArea
				label={m.admin_reason}
				hint={reasonHint ?? m.admin_reasonHint}
				name="reason"
				required
				error={failure?.problems.some((p) => p.startsWith('reason is required'))
					? m.ed_errRequired
					: undefined}
				maxlength={1000}
				rows={3}
				value={values.reason ?? ''}
				id="{id}-reason"
			/>
		{/if}
		<div class="buttons">
			<Button label={submit} type="submit" variant={tone} {disabled} />
			{#if cancel}<Button label={m.admin_cancel} href={cancel} variant="quiet" />{/if}
		</div>
	</form>
</div>

<style>
	/* What will happen, and beside it, where there is room, why and the way to do it. */
	.confirm,
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1.25rem 2.5rem;
	}

	.points {
		display: grid;
		flex: 1 1 15rem;
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		line-height: 1.5;
		list-style: none;
	}

	form {
		flex: 2 1 18rem;
		gap: 1.25rem;
		min-width: 0;
	}

	.confirm > :global(.notice),
	form > :global(.field) {
		flex: 1 0 100%;
		min-width: 0;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	/* In columns, what is pressed last down at the right. */
	.v {
		gap: 1.25rem 2rem;
	}

	.v .points {
		--down: 16rem;
		display: flex;
		flex: 0 1 auto;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		font-size: 1.1875rem;
	}

	.v .points :global(.mongol) {
		--leading: 1.45;
	}

	.v form {
		flex: 1 1 15rem;
	}

	.v form > :global(.field) {
		flex: 1 1 14rem;
	}

	.v .buttons {
		align-self: flex-end;
		margin-left: auto;
	}
</style>
