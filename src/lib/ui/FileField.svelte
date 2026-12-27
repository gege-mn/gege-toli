<script lang="ts">
	// One file to send with a form. The browser's own control speaks the browser's language and lies
	// across the bichig site, so it lies unseen over the field's own face, where a press, the
	// keyboard and a dropped file all reach it. Without JavaScript it is what is seen.
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { isVertical } from '#lib/shell/locale.ts';
	import Field from './Field.svelte';
	import Icon from './Icon.svelte';
	import Text from './Text.svelte';
	import { ownWords } from './validity.ts';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		name: string;
		/** What it says while there is no file. */
		choose: Label;
		/** The media types it takes, and what is said to a file of another or to none. */
		types: readonly string[];
		wanted: Label;
		/** The most bytes it takes, and what is said to a file of more. */
		max: number;
		tooLarge: Label;
		hint?: Label;
		error?: Label;
		required?: boolean;
		class?: string;
	};

	let {
		label,
		name,
		choose,
		types,
		wanted,
		max,
		tooLarge,
		hint,
		error,
		required = false,
		class: className
	}: Props = $props();

	const id = $props.id();
	const vertical = isVertical();
	let enhanced = $state(false);
	onMount(() => (enhanced = true));

	let file = $state.raw<File>();
	let missed = $state(false);
	const unfit = (one: File) =>
		one.size > max ? tooLarge : one.type && !types.includes(one.type) ? wanted : undefined;

	/** The file sent last: what the server said of it (`error`) does not hold for another. */
	let sent = $state.raw<File>();
	const sending: Attachment<HTMLInputElement> = ({ form }) => {
		const send = () => (sent = file);
		form?.addEventListener('submit', send);
		return () => form?.removeEventListener('submit', send);
	};
	const problem = $derived.by(() => {
		if (!file) return missed ? wanted : error;
		return unfit(file) ?? (file === sent ? error : undefined);
	});

	function take(event: Event & { currentTarget: HTMLInputElement }) {
		const control = event.currentTarget;
		file = control.files?.[0];
		// Only that there are words keeps the form from being sent: they are never shown.
		control.setCustomValidity(file && unfit(file) ? name : '');
	}
</script>

<Field {id} {label} {hint} error={problem} class={className} --field="11.5rem" --under="8rem">
	{#snippet children({ describedby, invalid })}
		<div class={['file', enhanced && 'drawn', vertical ? 'v' : 'h']}>
			<!-- A title of one space keeps the browser from showing its own, in its own language. -->
			<input
				{id}
				{name}
				type="file"
				accept={types.join()}
				{required}
				title={vertical || !file ? ' ' : file.name}
				aria-invalid={invalid || undefined}
				aria-describedby={describedby}
				onchange={take}
				{@attach ownWords((text) => (missed = text !== undefined))}
				{@attach sending}
			/>
			{#if enhanced}
				<span class="face" aria-hidden="true">
					<Icon name={file && !problem ? 'done' : 'upload'} size={20} />
					{#if file}<span class="chosen">{file.name}</span>{:else}<Text of={choose} />{/if}
				</span>
			{/if}
		</div>
	{/snippet}
</Field>

<style>
	.file {
		position: relative;
		display: grid;
		align-items: center;
		min-width: 0;
		min-height: 2.75rem;
	}

	.drawn input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: pointer;
	}

	.face {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		min-width: 0;
		padding: 0.25rem 0.75rem;
		color: var(--color-acc);
		font-weight: 550;
		pointer-events: none;
	}

	.face > :global(svg) {
		flex: none;
	}

	.file:hover .face {
		color: var(--color-ink);
	}

	.chosen {
		overflow: hidden;
		color: var(--color-ink);
		font-weight: 400;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.h.drawn {
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		transition: border-color 0.15s;
	}

	.h.drawn:hover {
		border-color: var(--color-ink);
	}

	.h.drawn:has([aria-invalid='true']) {
		border-color: var(--color-danger);
	}

	.h.drawn:has(:focus-visible) {
		border-color: var(--color-acc);
		outline: 1px solid var(--color-acc);
	}

	/* Its icon stands over the words, as on a button; the width is the same for any file's name. */
	.v.drawn {
		width: 11rem;
	}

	.v .face {
		--down: calc(var(--tall) - 4.5rem);
		flex-direction: column;
		justify-content: center;
		padding: 0.625rem 1rem;
		font-size: 1.1875rem;
	}

	.v .chosen {
		max-width: 100%;
	}
</style>
