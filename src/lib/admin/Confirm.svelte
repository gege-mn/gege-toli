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
		/** Its heading, where nothing around it (`{id}-title`) says it already. */
		title?: Label;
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
		title,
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

<svelte:element
	this={title ? 'section' : 'div'}
	bind:this={root}
	class={['confirm', vertical ? 'v' : 'h']}
	aria-labelledby={title ? `${id}-title` : undefined}
>
	{#if title}<h4 id="{id}-title"><Text of={title} /></h4>{/if}
	<div class="inside">
		<ul class="points">
			{#each points as point (point)}<li><Text of={point} /></li>{/each}
		</ul>
		{#if failure}<Refusal code={failure.code} problems={failure.problems} />{/if}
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
</svelte:element>

<style>
	.confirm {
		width: 100%;
		max-width: 40rem;
	}

	h4 {
		--weight: var(--bold);
		margin: 0;
		font-size: 1.1875rem;
		font-weight: 600;
		line-height: 1.35;
	}

	.inside,
	form {
		display: grid;
		gap: 1.25rem;
	}

	.points {
		display: grid;
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		line-height: 1.5;
		list-style: none;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.h {
		display: grid;
		gap: 0.75rem;
	}

	/* Its heading stands at the left of it all. */
	section.v {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1rem;
	}

	.v h4 {
		font-size: 1.375rem;
	}

	.v h4 :global(.mongol) {
		--leading: 1.25;
	}

	.v .points {
		--down: 16rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		font-size: 1.1875rem;
	}

	.v .points :global(.mongol) {
		--leading: 1.45;
	}
</style>
