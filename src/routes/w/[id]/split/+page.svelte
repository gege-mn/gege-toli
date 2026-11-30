<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import EntrySummary from '#lib/editorial/EntrySummary.svelte';
	import { errorText, type FieldErrors } from '#lib/editorial/errors.ts';
	import PageHead from '#lib/editorial/PageHead.svelte';
	import { splitParts, type SplitPick } from '#lib/editorial/split.ts';
	import { seoText } from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Field from '#lib/ui/Field.svelte';
	import { kindLabel, posLabel, statusLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import TextArea from '#lib/ui/TextArea.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import { KINDS, POS, type Kind, type Pos, type Status } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	type Back = { pick?: SplitPick; reason?: string; errors?: FieldErrors };
	const back = $derived(form as Back | null);
	const errors = $derived<FieldErrors>(back?.errors ?? {});

	// What is picked survives a post without JavaScript: the page starts again from it.
	const start = untrack(() => back?.pick);
	const base = untrack(() => data.base);
	let move = $state(
		Object.fromEntries(base.cyrillic.map((c) => [c, start?.move.includes(c) ?? false]))
	);
	let moveMs = $state(
		Object.fromEntries(
			(base.misspellings ?? []).map((s) => [
				s.bichig,
				start?.moveMisspellings.includes(s.bichig) ?? false
			])
		)
	);
	let kind = $state<Kind>(start?.kind ?? base.kind);
	let pos = $state<Pos | ''>(start?.pos ?? base.pos ?? '');
	let status = $state<Status>(untrack(() => data.status));

	const pick = $derived<SplitPick>({
		move: data.base.cyrillic.filter((c) => move[c]),
		moveMisspellings: (data.base.misspellings ?? []).map((s) => s.bichig).filter((b) => moveMs[b]),
		kind,
		pos
	});
	const parts = $derived(splitParts(data.base, pick));
	const kinds = KINDS.map((k) => ({ value: k, label: kindLabel(k) }));
	const poses = [
		{ value: '' as const, label: m.ed_posNone },
		...POS.map((p) => ({ value: p, label: posLabel(p) }))
	];
	const statuses = (['ruled', 'proposed', 'unreviewed'] as const).map((value) => ({
		value,
		label: statusLabel(value)
	}));
</script>

<Seo
	title={`${seoText(m.ed_splitTitle)} № ${data.id}`}
	description={seoText(m.ed_splitDescription)}
	bgTitle={m.ed_splitTitle}
	bgDescription={m.ed_splitLead}
	path={`/w/${data.id}/split`}
	index={false}
/>

<div class={['page', vertical ? 'v' : 'h']}>
	<PageHead
		title={m.ed_splitTitle}
		lead={data.splittable && !data.done ? m.ed_splitLead : undefined}
	/>

	{#if data.done}
		<Notice tone="success" text={m.ed_doneSplit} live>
			{#if data.into !== null}
				<Button
					label={m.ed_newEntry}
					href={localize(`/w/${data.into}`)}
					size="sm"
					icon="arrow-right"
				/>
			{/if}
		</Notice>
	{/if}

	{#if data.done || !data.splittable}
		{#if !data.done}<Notice
				tone="info"
				text={data.status === 'rejected' ? m.ed_splitNotLive : m.ed_splitOne}
			/>{/if}
		<Card as="section" tone="wash" class="part">
			<EntrySummary word={data.base} id={data.id} status={data.status} title={m.ed_entryNow} />
			<Button
				label={m.ed_backToEntry}
				href={localize(`/w/${data.id}`)}
				icon="arrow-left"
				size="sm"
			/>
		</Card>
	{:else}
		{#if data.second}<Notice tone="info" text={m.ed_splitRuledNote} />{/if}
		{#if errors.form}<Notice tone="error" text={errorText(errors.form)} />{/if}

		<form
			method="POST"
			action="?/split"
			novalidate
			use:enhance={sent({
				to: ({ submitter }) =>
					submitter?.hasAttribute('formaction')
						? document.querySelector<HTMLElement>('.both')
						: undefined
			})}
			class="form"
		>
			<input type="hidden" name="version" value={data.version} />

			<Field id="move" label={m.ed_moveCyrillic} error={errorText(errors.parts)} group>
				<ul class="picks">
					{#each data.base.cyrillic as c (c)}
						<li>
							<Checkbox label={c} name="move" value={c} bind:checked={move[c]} lang="mn-Cyrl" />
						</li>
					{/each}
				</ul>
			</Field>

			{#if (data.base.misspellings ?? []).length > 0}
				<Field id="move-misspellings" label={m.ed_moveMisspellings} optional group>
					<ul class="picks">
						{#each data.base.misspellings ?? [] as s (s.bichig)}
							<li>
								<Checkbox
									label={s.roman}
									name="moveMisspelling"
									value={s.bichig}
									bind:checked={moveMs[s.bichig]}
									lang="mn-Latn"
								/>
							</li>
						{/each}
					</ul>
				</Field>
			{/if}

			<div class="choices">
				<Select label={m.ed_fieldKind} name="kind" options={kinds} bind:value={kind} />
				<Select label={m.ed_fieldPos} name="pos" options={poses} bind:value={pos} optional />
				<Select
					label={m.ed_splitStatus}
					name="status"
					options={statuses}
					bind:value={status}
					error={errorText(errors.status)}
				/>
			</div>

			<section class="both" aria-label={spoken(m.ed_splitPreview)}>
				<Card as="div" tone="wash" class="part">
					<EntrySummary word={parts.keep} id={data.id} title={m.ed_thisEntry} />
				</Card>
				<Card as="div" tone="accent" class="part">
					<EntrySummary word={parts.into} title={m.ed_newEntry} />
				</Card>
			</section>

			<TextArea
				label={m.ed_reason}
				name="reason"
				value={back?.reason ?? ''}
				hint={m.ed_whyHint}
				required
				rows={2}
				maxlength={1000}
				error={errorText(errors.words)}
			/>
			<Checkbox
				label={m.ed_confirm}
				name="confirm"
				value="1"
				required
				error={errorText(errors.confirm)}
			/>
			<div class="buttons">
				<Button
					label={m.ed_splitPreview}
					type="submit"
					formaction="?/preview"
					formnovalidate
					icon="search"
				/>
				<Button label={m.ed_splitSubmit} type="submit" variant="primary" icon="done" />
			</div>
		</form>
	{/if}
</div>

<style>
	.both {
		scroll-margin-block: 1rem;
	}

	.page,
	.form,
	.both,
	.choices,
	.buttons,
	.picks {
		display: flex;
		gap: 1.25rem;
	}

	.picks {
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.h {
		flex-direction: column;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h .form {
		flex-direction: column;
		max-width: 52rem;
	}

	.h .choices,
	.h .buttons {
		flex-wrap: wrap;
		align-items: flex-start;
	}

	.h .both {
		flex-wrap: wrap;
	}

	.h .both :global(.part) {
		flex: 1 1 20rem;
	}

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2rem;
		height: 100%;
	}

	.v .form,
	.v .both,
	.v .choices {
		flex-direction: row;
		align-items: flex-start;
		height: 100%;
	}

	.v .picks,
	.v .buttons {
		flex-direction: column;
	}

	@media (height < 34rem) {
		.v .picks,
		.v .buttons {
			flex-flow: row nowrap;
		}
	}

	.v :global(.part) {
		height: 100%;
	}

	/* On a phone the choices start whole on the next screen. */
	@media (22.5rem <= width < 40rem) {
		.v .form > :global(.field:first-of-type) {
			min-width: calc(100vw - 15.75rem);
		}
	}
</style>
