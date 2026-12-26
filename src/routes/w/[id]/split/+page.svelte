<script lang="ts">
	// An entry that holds several words, made into two: which of its spellings move to a new entry,
	// what kind of word that is, and both entries as they would then be.
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { wordKinds } from '#lib/editorial/choices.ts';
	import { diffProposal, type Proposal } from '#lib/editorial/diff.ts';
	import DiffView from '#lib/editorial/DiffView.svelte';
	import { errorText, type FieldErrors } from '#lib/editorial/errors.ts';
	import PosFields from '#lib/editorial/PosFields.svelte';
	import { splitParts, type SplitPick } from '#lib/editorial/split.ts';
	import { seoText } from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import Spelling from '#lib/shelf/Spelling.svelte';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Field from '#lib/ui/Field.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Panel from '#lib/ui/Panel.svelte';
	import Panels from '#lib/ui/Panels.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import { sent } from '#lib/ui/submit.ts';
	import TextArea from '#lib/ui/TextArea.svelte';
	import type { Kind, Pos } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const headword = $derived(data.base.cyrillic[0]);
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
	let pos = $state<Pos[]>([...(start?.pos ?? base.pos ?? [])]);

	const pick = $derived<SplitPick>({
		move: data.base.cyrillic.filter((c) => move[c]),
		moveMisspellings: (data.base.misspellings ?? []).map((s) => s.bichig).filter((b) => moveMs[b]),
		kind,
		pos
	});
	const parts = $derived(splitParts(data.base, pick));
	const fresh = (part: Proposal) => diffProposal(null, part);
</script>

<Seo
	title={`${seoText(m.ed_splitTitle)} ${numbered(data.id)}`}
	description={seoText(m.ed_splitDescription)}
	bgTitle={m.ed_splitTitle}
	bgDescription={m.ed_splitLead}
	path={`/w/${data.id}/split`}
	index={false}
/>

<Page
	title={vertical ? { text: data.base.bichig, twin: headword } : headword}
	lead={m.ed_splitTitle}
>
	{#snippet head()}
		<Act label={m.ed_backToEntry} href={localize(`/w/${data.id}`)} />
	{/snippet}

	{#if data.done}
		<Notice tone="success" text={m.ed_doneSplit} live>
			{#if data.into !== null}
				<Act label={m.ed_newEntry} href={localize(`/w/${data.into}`)} />
			{/if}
		</Notice>
	{:else if !data.splittable}
		<Notice tone="info" text={data.status === 'rejected' ? m.ed_splitNotLive : m.ed_splitOne} />
	{:else}
		{#if data.second}<Notice tone="info" text={m.ed_splitSecondNote} />{/if}

		<form class={[vertical && 'v']} method="POST" action="?/split" novalidate use:enhance={sent()}>
			<input type="hidden" name="version" value={data.version} />
			{#if errors.form}<Notice tone="error" text={errorText(errors.form)} />{/if}

			<Panels>
				<Panel class="pick">
					<div class="fields">
						<Field
							id="move"
							label={m.ed_moveCyrillic}
							hint={m.ed_moveHint}
							error={errorText(errors.parts)}
							group
						>
							<ul>
								{#each data.base.cyrillic as c (c)}
									<li>
										<Checkbox
											label={c}
											name="move"
											value={c}
											bind:checked={move[c]}
											lang="mn-Cyrl"
										/>
									</li>
								{/each}
							</ul>
						</Field>

						{#if data.base.misspellings}
							<Field id="move-misspellings" label={m.ed_moveMisspellings} optional group>
								<ul>
									{#each data.base.misspellings as s (s.bichig)}
										<li>
											<Checkbox
												label={vertical ? { text: s.bichig, twin: s.roman } : s.roman}
												name="moveMisspelling"
												value={s.bichig}
												bind:checked={moveMs[s.bichig]}
											/>
											{#if !vertical}
												<span class="script" aria-hidden="true"><Spelling text={s.bichig} /></span>
											{/if}
										</li>
									{/each}
								</ul>
							</Field>
						{/if}

						{#if base.kind !== 'name'}
							<Select label={m.ed_splitKind} name="kind" options={wordKinds()} bind:value={kind} />
							{#if kind !== 'proverb'}<PosFields bind:value={pos} />{/if}
						{/if}
					</div>
				</Panel>

				<div class="both">
					<Panel title={m.ed_thisEntry} class="one">
						<DiffView diff={fresh(parts.keep)} fresh skip={['bichig']} />
					</Panel>
					<Panel title={m.ed_newEntry} class="one">
						<DiffView diff={fresh(parts.into)} fresh skip={['bichig']} />
					</Panel>
				</div>

				{#snippet beside()}
					<Panel title={m.ed_reason}>
						<div class="fields given">
							<TextArea
								label={m.ed_reason}
								name="reason"
								value={back?.reason ?? ''}
								hint={m.ed_whyHint}
								titled
								required
								rows={2}
								maxlength={1000}
								error={errorText(errors.words)}
							/>
							<Checkbox
								label={m.ed_splitConfirm}
								name="confirm"
								value="1"
								required
								error={errorText(errors.confirm)}
							/>
							<Button label={m.ed_splitSubmit} type="submit" variant="primary" />
							<noscript>
								<Button
									label={m.ed_splitPreview}
									type="submit"
									formaction="?/preview"
									formnovalidate
								/>
							</noscript>
						</div>
					</Panel>
				{/snippet}
			</Panels>
		</form>
	{/if}
</Page>

<style>
	form,
	.fields {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		min-width: 0;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.75rem;
		margin: 0;
		padding: 0.375rem 0;
		list-style: none;
	}

	li {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
	}

	.script {
		--max: 1.75rem;
		--room: 9rem;
		margin-left: 1.75rem;
	}

	.both {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
		gap: 1.25rem;
		min-width: 0;
	}

	/* On the bichig site each stands among the page's panels. */
	.v .both {
		display: contents;
	}

	.v :global(.pick) {
		--basis: 24rem;
		--share: 2;
	}

	.v :global(.one) {
		--basis: 13rem;
	}
</style>
