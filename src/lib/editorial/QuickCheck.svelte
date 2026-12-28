<script lang="ts">
	// Unchecked entries for an editor who confirms those that are right. The word stands large with
	// what it means, and what is done with it always in one place: beside it, or on a phone at the
	// foot of the window. Enter says that it is right, Delete opens it to be put right, the arrows
	// go to the next and back. A word that is confirmed stays, and says so: no other comes up by
	// itself or stands under the hand that has just pressed, so that nobody vouches for one they
	// did not mean to. The next is in the page already, so nobody waits for it once they ask.
	import { tick, untrack } from 'svelte';
	import { applyAction, enhance, type SubmitFunction } from '$app/forms';
	import { goto } from '$app/navigation';
	import type { Definition } from '#lib/definitions.ts';
	import { facts } from '#lib/entry/facts.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber, sayNumbered, statusLabel } from '#lib/ui/format.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import Misspellings from '#lib/ui/Misspellings.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Word } from '#lib/words.ts';
	import { errorText, type Refused } from './errors.ts';
	import LargeWord from './LargeWord.svelte';
	import Line from './Line.svelte';

	type One = { word: Word; version: number; definitions: readonly Definition[] };
	type Props = {
		one: One;
		/** Whether it waits no more: confirmed by this editor just now, or seen to by another. */
		settled: boolean;
		/** The one after it. */
		upcoming: One | null;
		/** Where the form posts to, before the action's name. */
		to: string;
		/** This page, open at this word, for the entry's editor to come back to. */
		here: string;
		previous?: string;
		next?: string;
		/** Several headwords: confirmed if it is one word, else split. */
		several?: boolean;
		/** Whether this person confirms entries; a reviewer suggests a change instead. */
		editor: boolean;
		/** How many this editor has checked today. */
		today: number;
		/** Where a passkey is checked again, once the last check has run out. */
		passkeyHref: string | null;
		refused?: Refused | null;
	};

	let {
		one,
		settled,
		upcoming,
		to,
		here,
		previous,
		next,
		several = false,
		editor,
		today,
		passkeyHref,
		refused
	}: Props = $props();

	const vertical = isVertical();

	let box = $state<HTMLElement>();
	let form = $state<HTMLFormElement>();
	/** What the page waits for: the answer to a confirmation, or another word. */
	let going = $state<'confirm' | 'skip' | 'back' | null>(null);
	/** The word that is shown meanwhile, and what was pressed for it. */
	let ahead: number | undefined;
	let pressed: (() => void) | null = null;

	const shown = $derived(upcoming && going === 'skip' ? upcoming : one);
	const word = $derived(shown.word);
	const done = $derived(settled && shown === one);
	const confirms = $derived(editor && !passkeyHref);
	const edit = $derived(localize(`/admin/entry/${word.id}?redirectTo=${encodeURIComponent(here)}`));
	// Letters drawn alike are told apart by the romanization, on the bichig site too.
	const line = $derived([
		...(vertical ? [{ text: word.roman, lang: 'mn-Latn' }] : []),
		...facts(word)
	]);

	function leave(how: 'confirm' | 'skip' | 'back') {
		ahead = how === 'confirm' ? one.word.id : how === 'skip' ? upcoming?.word.id : undefined;
		pressed = null;
		going = how;
	}

	/** The answer is there: does with the word on the page what was pressed once it was seen. */
	async function arrive() {
		going = null;
		await tick();
		if (one.word.id === ahead) pressed?.();
		pressed = null;
	}

	/** Does it now, or as soon as the word on the page is the page's own. */
	function when(act: () => void) {
		if (going) pressed = act;
		else act();
	}

	/** Says that the word is right; of one that is confirmed nothing more. */
	export const confirm = () => when(() => form?.requestSubmit());

	/** Opens it to be put right. */
	export const correct = () =>
		when(() => {
			// Built by localize(), as every link is; resolve() takes only routes this build has.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			if (confirms) void goto(edit);
		});

	async function walk(how: 'skip' | 'back', href: string | undefined) {
		if (!href) return;
		leave(how);
		try {
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(href, { reset: false });
		} finally {
			await arrive();
		}
	}

	/** Passes over it. */
	export const skip = () => when(() => void walk('skip', next));

	/** Goes back to the one before it. */
	export const back = () => when(() => void walk('back', previous));

	/** A link that walks from here, as the arrows do; one opened elsewhere is a link. */
	function follow(event: MouseEvent, go: () => void) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		// Pressed with a pointer, it leaves the keys to the word.
		if (event.detail > 0) (event.currentTarget as HTMLElement).blur();
		go();
	}

	const send: SubmitFunction = ({ cancel }) => {
		if (going) {
			confirm();
			return cancel();
		}
		leave('confirm');
		return async ({ result, update }) => {
			try {
				const on = result.type === 'redirect' ? new URL(result.location, location.href) : null;
				if (on?.pathname === location.pathname)
					// eslint-disable-next-line svelte/no-navigation-without-resolve
					await goto(on, { replace: true, reset: false, refreshAll: true });
				else if (result.type === 'failure') {
					// Refused, somebody else has changed it, or checked it before: that is to be read
					// before anything else is done, beside this word and not the one after it.
					// eslint-disable-next-line svelte/no-navigation-without-resolve
					await goto(here, { replace: true, reset: false, refreshAll: true });
					await applyAction(result);
					pressed = null;
				} else await update({ reset: false });
			} finally {
				await arrive();
			}
		};
	};

	// Another word is read from its start; on a phone it has the window to itself from then on.
	let seen = untrack(() => word.id);
	$effect(() => {
		if (!box || word.id === seen) return;
		seen = word.id;
		const narrow = matchMedia('(width < 48rem)').matches;
		if (narrow || box.getBoundingClientRect().top < 0) box.scrollIntoView();
	});
</script>

{#snippet key(name: string)}<kbd class="figure" aria-hidden="true">{name}</kbd>{/snippet}

<div class={['quick', vertical ? 'v' : 'h']} bind:this={box}>
	{#key word.id}
		<LargeWord {word} facts={line} definitions={shown.definitions} level={2}>
			{#snippet over()}<Figure of={sayNumbered(word.id)} />{/snippet}

			{#if word.misspellings?.length}
				<dl class="lines">
					<Line label={m.word_misspellings}>
						<Misspellings wrong={word.misspellings} right={word} />
					</Line>
				</dl>
			{/if}
			<p class="link">
				<a href={localize(`/w/${word.id}`)}><Text of={m.ed_seeWord} /></a>
			</p>
		</LargeWord>
	{/key}
	<p class="vh" aria-live="polite" lang="mn-Cyrl">{word.cyrillic[0]}</p>

	<div class="side">
		<div class={['dock', confirms && 'ready']}>
			{#if refused?.errors?.form}
				<Notice tone="error" text={errorText(refused.errors.form)} />
			{/if}
			<p class={['settled', done ? word.status : 'none']} role="status">
				{#if done}
					{#if word.status !== 'rejected'}<Icon name="done" size={20} />{/if}
					<Text of={statusLabel(word.status)} />
				{/if}
			</p>
			{#if confirms}
				{#if !done}
					<form method="POST" action="{to}/confirm" bind:this={form} use:enhance={send}>
						<input type="hidden" name="n" value={shown.word.id} />
						<input type="hidden" name="version" value={shown.version} />
						<Button
							label={m.admin_confirm}
							type="submit"
							variant="primary"
							aria-keyshortcuts="Enter"
							busy={going === 'confirm' || (going !== null && !upcoming)}
						/>
						{@render key('Enter')}
					</form>
				{/if}
				{#if several && !done}
					<a class="act" href={localize(`/w/${word.id}/split`)}><Text of={m.admin_split} /></a>
				{/if}
				<a class="act" href={edit} aria-keyshortcuts="Delete">
					<Text of={m.admin_editTitle} />{@render key('Delete')}
				</a>
			{:else if editor}
				<p class="say"><Text of={m.ed_passkeyNeeded} /></p>
				<Button label={m.ed_passkeyCheck} href={passkeyHref ?? undefined} variant="primary" />
			{:else}
				<Act label={m.ed_suggestTitle} href={localize(`/w/${word.id}/suggest`)} />
			{/if}
			{#if previous || next}
				<div class="around">
					{#if previous}
						<a
							href={previous}
							rel="prev"
							aria-keyshortcuts="ArrowLeft"
							onclick={(event) => follow(event, back)}
						>
							<kbd aria-hidden="true">←</kbd><Text of={m.previous} />
						</a>
					{/if}
					{#if next}
						<a
							href={next}
							rel="next"
							aria-keyshortcuts="ArrowRight"
							onclick={(event) => follow(event, skip)}
						>
							<Text of={m.next} /><kbd aria-hidden="true">→</kbd>
						</a>
					{/if}
				</div>
			{/if}
			{#if confirms && today > 0}
				<p class="today"><Text of={m.ed_today} /><Figure of={sayNumber(today)} /></p>
			{/if}
		</div>
		{#if several}
			<p class="say"><Text of={m.ed_splitHint} /></p>
		{:else if confirms && today === 0}
			<p class="say"><Text of={m.admin_confirmText} /></p>
		{/if}
	</div>
</div>

<style>
	/* What is done with the word stands at the right end, in one place whatever the word is. */
	.quick {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(14rem, 18.5rem);
		gap: clamp(1.5rem, 3vw, 2.5rem);
		scroll-margin-top: 1rem;
	}

	p,
	dl {
		margin: 0;
	}

	.side {
		position: sticky;
		top: 1.5rem;
		align-self: start;
		display: grid;
		gap: 1.25rem;
		min-width: 0;
	}

	.dock {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 1.5rem;
	}

	.dock > :global(.notice) {
		flex-basis: 100%;
	}

	form,
	.settled {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	/* As tall as the button it stands in the place of. */
	.settled {
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-weight: 600;
	}

	.rejected {
		color: var(--color-danger);
	}

	.none {
		display: contents;
	}

	.h :is(form, .settled),
	.h .today {
		flex-basis: 100%;
	}

	.say {
		color: var(--color-dim);
		line-height: 1.5;
	}

	.today {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		color: var(--color-dim);
	}

	.act,
	.link a,
	.around a {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-weight: 550;
		text-decoration: none;
	}

	.act {
		color: var(--color-acc);
	}

	:is(.act, .link a, .around a):hover {
		color: var(--color-acc);
	}

	.act:hover {
		color: var(--color-ink);
	}

	/* The one before at the left, the one after at the right, as they stand in the queue. */
	.around {
		display: flex;
		flex: 1 0 100%;
		justify-content: space-between;
		gap: 1.25rem;
	}

	.around [rel='next'] {
		margin-left: auto;
	}

	kbd {
		color: var(--color-dim);
		font-family: inherit;
		font-size: 0.9375rem;
		font-weight: 400;
	}

	/* In bichig all of it is one row of columns, the walk at its end. */
	.v .dock {
		align-items: flex-start;
		gap: 1rem 1.125rem;
	}

	.v form {
		align-items: flex-start;
		gap: 0.375rem;
	}

	.v :is(.act, .link a, .around a) {
		flex-direction: column;
		min-width: 2rem;
		font-size: 1.1875rem;
		font-weight: 400;
	}

	.v .settled {
		flex-direction: column;
		min-width: 3rem;
		font-size: 1.375rem;
	}

	.v :is(.act, .link, .around, .today, .settled) :global(.mongol) {
		--leading: 1.3;
	}

	.v .say {
		--down: 16rem;
		font-size: 1.1875rem;
	}

	.v .today {
		flex-direction: column;
		align-items: center;
		font-size: 1.1875rem;
	}

	.v .around {
		flex: none;
		order: 1;
		gap: 1rem;
		margin-left: auto;
	}

	/* A key is of use to who has one. */
	@media not ((hover: hover) and (pointer: fine)) {
		kbd {
			display: none;
		}
	}

	@media (width < 75rem) {
		.quick {
			grid-template-columns: minmax(0, 1fr) minmax(11rem, 14rem);
		}
	}

	/* A phone on its side, a tablet: the tabs of the bichig site leave no room beside the word for
	   what is done with it, so that stands over it. */
	@media (48rem <= width < 75rem) {
		.quick.v {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 1.5rem;
		}

		.v .side {
			display: contents;
		}

		.v .dock {
			order: -1;
		}
	}

	/* A phone held upright: under the thumb, at the foot of the window, while the word is read. */
	@media (width < 48rem) {
		.quick {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 1.5rem;
		}

		.side {
			display: contents;
		}

		.dock {
			order: 1;
			gap: 0.25rem 1.25rem;
		}

		.dock.ready {
			position: sticky;
			bottom: 0;
			z-index: 10;
			margin-inline: calc(-1 * var(--gutter));
			padding: 0.625rem var(--gutter);
			border-top: 1px solid var(--color-hairline);
			background: var(--color-paper);
		}

		.h .ready :is(form, .settled) {
			flex-basis: auto;
		}

		.h .ready .today {
			order: -1;
		}

		.h .ready .around {
			flex: 0 0 auto;
			margin-left: auto;
		}

		.v .ready .today {
			--down: 5.5rem;
			flex-direction: row;
			align-items: flex-start;
		}
	}
</style>
