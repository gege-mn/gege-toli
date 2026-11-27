<script lang="ts">
	// An editor's own changes to an entry, without a suggestion: edit its words
	// and status, rule it, reject it (perhaps for the entry that replaces it),
	// or split it. Each carries a reason and the version looked at. On a ruled
	// entry, by anyone but the owner, nothing changes at once: the change is
	// filed as accepted by this editor and waits for a second.
	import Confirm from '#lib/admin/Confirm.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumbered } from '#lib/ui/format.ts';
	import PersonName from '#lib/admin/PersonName.svelte';
	import Refusal from '#lib/admin/Refusal.svelte';
	import Section from '#lib/admin/Section.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import { KINDS, POS } from '#lib/words.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Checkbox from '#lib/ui/Checkbox.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Select from '#lib/ui/Select.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const e = $derived(data.entry);
	const w = $derived(e.word);
	const fresh = $derived(data.viewer.passkeyFresh && data.viewer.ready);
	const failed = (name: string) => (form && form.form === name ? form : null);
	const edit = $derived(failed('edit')?.values ?? data.edit);
	const ruled = $derived(w.status === 'ruled');
	const splittable = $derived(w.cyrillic.length >= 2 && w.status !== 'rejected');

	const STATUS_OPTIONS = [
		{ value: 'ruled', label: m.statusRuled },
		{ value: 'proposed', label: m.statusProposed },
		{ value: 'unreviewed', label: m.statusUnreviewed }
	] as const;
	const KIND_LABEL = { stem: m.admin_kindStem, form: m.admin_kindForm } as const;
	const kinds = KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }));
	const POS_LABEL = {
		noun: m.admin_posNoun,
		verb: m.admin_posVerb,
		adjective: m.admin_posAdjective,
		adverb: m.admin_posAdverb,
		pronoun: m.admin_posPronoun,
		numeral: m.admin_posNumeral,
		postposition: m.admin_posPostposition,
		particle: m.admin_posParticle,
		conjunction: m.admin_posConjunction,
		interjection: m.admin_posInterjection
	} as const;
	const poses = [
		{ value: '' as const, label: m.admin_posNone },
		...POS.map((p) => ({ value: p, label: POS_LABEL[p] }))
	];
</script>

<Seo title={m.seo_adminEntryTitle({ id: w.id })} path={`/admin/entry/${w.id}`} index={false} />

<div class={['page', vertical ? 'v' : 'h']}>
	<header class="intro">
		<h1>
			<Bichig text={w.bichig} twin={w.cyrillic.join(', ')} size="xl" />
			<span class="vh"><Text of={m.admin_entryHeading} /></span>
		</h1>
		<p class="forms">
			<span lang="mn-Latn" class="roman">{w.roman}</span>
			{#if !vertical}<span lang="mn-Cyrl">{w.cyrillic.join(', ')}</span>{/if}
		</p>
		<div class="badges">
			<StatusBadge status={w.status} />
			<Badge label={m.admin_version} count={e.version} />
			<span class="upright-number number"><Figure of={sayNumbered(w.id)} /></span>
		</div>
		{#if w.review}
			<p class="line">
				<Text of={m.admin_reviewedBy} />
				<PersonName id={w.review.by} name={e.names[w.review.by]} />
				<span class="upright-number"><Figure of={sayDate(w.review.date)} /></span>
			</p>
		{/if}
		{#if w.replacedBy !== undefined}
			<p class="line">
				<Text of={m.admin_replacedBy} />
				<a class="upright-number" href={localize(`/w/${w.replacedBy}`)}>
					<Figure of={sayNumbered(w.replacedBy)} />
				</a>
			</p>
		{/if}
		<div class="links">
			<Button label={m.admin_entryPublic} href={localize(`/w/${w.id}`)} size="sm" variant="quiet" />
			<Button
				label={m.admin_entryHistory}
				href={localize(`/w/${w.id}/history`)}
				size="sm"
				variant="quiet"
				icon="changes"
			/>
		</div>
	</header>

	{#if data.done === 'applied'}
		<Notice tone="success" text={m.admin_entryApplied} live />
	{:else if data.done === 'pending'}
		<Notice tone="success" text={m.admin_entryPending} live>
			{#if data.suggestion}
				<Button
					label={m.admin_entryOpenSuggestion}
					href={localize(`/suggestions/${data.suggestion}`)}
					size="sm"
				/>
			{/if}
		</Notice>
	{/if}

	{#if ruled && e.needsSecond}
		<Notice tone="warning" title={m.admin_secondTitle} text={m.admin_secondText} />
	{:else if ruled}
		<Notice tone="info" text={m.admin_secondOwner} />
	{/if}

	{#if e.waiting.length > 0}
		<Section
			id="waiting"
			title={m.admin_waitingTitle}
			hint={m.admin_waitingHint}
			count={e.waiting.length}
			tone="accent"
		>
			<ul class="list">
				{#each e.waiting as s (s.id)}
					<li class="row">
						<a class="upright-number" href={localize(`/suggestions/${s.id}`)}>
							<Figure of={sayNumbered(s.id)} />
						</a>
						{#if s.by !== null}
							<span class="line">
								<Text of={m.admin_acceptedBy} /><PersonName id={s.by} name={e.names[s.by]} />
							</span>
						{/if}
						<span class="upright-number dim"><Figure of={sayDate(s.at)} /></span>
						<Button label={m.admin_open} href={localize(`/suggestions/${s.id}`)} size="sm" />
					</li>
				{/each}
			</ul>
		</Section>
	{/if}

	<Section id="edit" title={m.admin_editTitle} hint={m.admin_editHint}>
		{#if failed('edit')}<Refusal
				code={failed('edit')!.code}
				problems={failed('edit')!.problems}
			/>{/if}
		<form method="POST" action="?/edit" class="form">
			<input type="hidden" name="version" value={e.version} />
			<TextField
				label={m.admin_fieldRoman}
				hint={m.admin_fieldRomanHint}
				name="roman"
				value={edit.roman}
				required
				lang="mn-Latn"
				autocomplete="off"
				spellcheck="false"
			/>
			<TextArea
				label={m.admin_fieldCyrillic}
				hint={m.admin_fieldCyrillicHint}
				name="cyrillic"
				value={edit.cyrillic}
				rows={2}
				required
				lang="mn-Cyrl"
			/>
			<Select
				label={m.admin_fieldKind}
				name="kind"
				options={kinds}
				value={edit.kind as (typeof KINDS)[number]}
			/>
			<Select label={m.admin_fieldPos} name="pos" options={poses} value={edit.pos ?? ''} />
			<TextArea
				label={m.admin_fieldMisspellings}
				hint={m.admin_fieldMisspellingsHint}
				name="misspellings"
				value={edit.misspellings}
				rows={2}
				optional
				lang="mn-Latn"
			/>
			<Checkbox
				label={m.admin_fieldUnstableN}
				hint={m.admin_fieldUnstableNHint}
				name="unstableN"
				checked={edit.unstableN === 'on'}
			/>
			<Select
				label={m.admin_fieldStatus}
				name="status"
				options={STATUS_OPTIONS}
				value={edit.status as 'ruled' | 'proposed' | 'unreviewed'}
			/>
			<TextArea
				label={m.admin_reason}
				hint={m.admin_reasonHint}
				name="reason"
				value={edit.reason ?? ''}
				rows={2}
				required
				maxlength={1000}
			/>
			<Button
				label={e.needsSecond ? m.admin_fileForSecond : m.admin_save}
				type="submit"
				variant="primary"
				disabled={!fresh}
			/>
		</form>
	</Section>

	{#if w.status !== 'ruled' && w.status !== 'rejected'}
		<Confirm
			id="rule"
			action="?/rule"
			title={m.admin_ruleTitle}
			points={[m.admin_pointRule]}
			submit={m.admin_rule}
			cancel={localize(`/w/${w.id}`)}
			hidden={{ version: e.version }}
			disabled={!fresh}
			values={failed('rule')?.values}
			failure={failed('rule')}
		/>
	{/if}

	<Confirm
		id="reject"
		action="?/reject"
		title={m.admin_rejectTitle}
		points={[m.admin_pointReject, ...(e.needsSecond ? [m.admin_pointRequest] : [])]}
		submit={e.needsSecond ? m.admin_fileForSecond : m.admin_reject}
		tone="danger"
		cancel={localize(`/w/${w.id}`)}
		hidden={{ version: e.version }}
		disabled={!fresh}
		values={failed('reject')?.values}
		failure={failed('reject')}
	>
		{#snippet fields()}
			<TextField
				label={m.admin_fieldReplacedBy}
				hint={m.admin_fieldReplacedByHint}
				name="replacedBy"
				type="number"
				min="1"
				inputmode="numeric"
				optional
				value={failed('reject')?.values.replacedBy ??
					(w.replacedBy !== undefined ? String(w.replacedBy) : '')}
			/>
		{/snippet}
	</Confirm>

	{#if splittable}
		<Section id="split" title={m.admin_splitTitle} hint={m.admin_splitHint}>
			<Button label={m.admin_split} href={localize(`/w/${w.id}/split`)} />
		</Section>
	{/if}
</div>

<style>
	.page {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2rem);
	}

	.intro {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	h1 {
		margin: 0;
		color: var(--color-acc);
	}

	.forms,
	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.375rem 0.75rem;
		margin: 0;
	}

	.roman,
	.dim,
	.number,
	.line {
		color: var(--color-dim);
	}

	.badges,
	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 36rem;
	}

	.list {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.625rem 0;
		border-top: 1px solid var(--color-hairline);
	}

	.row:first-child {
		border-top: 0;
	}

	.h {
		flex-direction: column;
	}

	/* In columns: the entry, then each form as tall as the canvas. */
	.v {
		flex-direction: row;
		align-items: stretch;
		height: 100%;
	}

	.v .intro,
	.v .badges,
	.v .links,
	.v .form,
	.v .list {
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: flex-start;
		max-height: 100%;
	}

	.v .form {
		max-width: none;
	}

	.v .forms,
	.v .line,
	.v .row,
	.v .badges,
	.v .links {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		max-height: 100%;
	}

	.v .roman {
		writing-mode: vertical-lr;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: calc(100dvh - 6rem);
	}
</style>
