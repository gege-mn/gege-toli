<script lang="ts">
	// An editor's own changes to an entry, without a suggestion: edit its words and status, rule
	// it, reject it (perhaps for the entry that replaces it), or split it. Each is folded under what
	// it does, and carries a reason and the version looked at. On a ruled entry, by anyone but the
	// owner, nothing changes at once: the change is filed as accepted by this editor and waits for
	// a second.
	import Fold from '#lib/ui/Fold.svelte';
	import Confirm from '#lib/admin/Confirm.svelte';
	import EntryForm from '#lib/admin/EntryForm.svelte';
	import PersonName from '#lib/admin/PersonName.svelte';
	import Rows from '#lib/admin/Rows.svelte';
	import LargeWord from '#lib/editorial/LargeWord.svelte';
	import { facts } from '#lib/entry/facts.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumber, sayNumbered, statusLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import When from '#lib/ui/When.svelte';
	import type { Message } from '#lib/ui/words.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const e = $derived(data.entry);
	const w = $derived(e.word);
	const fresh = $derived(data.viewer.passkeyFresh && data.viewer.ready);
	const failed = (name: string) => (form && form.form === name ? form : null);
	// A box left empty posts nothing, nor does a field the form did not show.
	const edit = $derived(
		failed('edit') ? { ...data.edit, unstableN: '', ...failed('edit')!.values } : data.edit
	);
	const ruled = $derived(w.status === 'ruled');
	const splittable = $derived(w.cyrillic.length >= 2 && w.status !== 'rejected');
	// Letters drawn alike are told apart by the romanization, on the bichig site too.
	const line = $derived([...(vertical ? [{ text: w.roman, lang: 'mn-Latn' }] : []), ...facts(w)]);
</script>

<Seo title={m.seo_adminEntryTitle({ id: w.id })} path={`/admin/entry/${w.id}`} index={false} />

{#snippet by(label: Message, id: number)}
	<span class={['by', vertical && 'down']}>
		<Text of={label} />
		<PersonName {id} name={e.names[id]} />
	</span>
{/snippet}

<LargeWord word={w} level={2} facts={line} wrong={w.status === 'rejected'}>
	{#snippet over()}
		<span><Text of={statusLabel(w.status)} /></span>
		<Figure of={sayNumbered(w.id)} />
		<span class={['by', vertical && 'down']}>
			<Text of={m.admin_version} />
			<Figure of={sayNumber(e.version)} />
		</span>
	{/snippet}

	<div class={['entry', vertical && 'v']}>
		<div class="known">
			{#if w.review}
				<p>
					{@render by(m.admin_reviewedBy, w.review.by)}
					<Figure of={sayDate(w.review.date)} />
				</p>
			{/if}
			{#if w.replacedBy !== undefined}
				<p class={['by', vertical && 'down']}>
					<Text of={m.admin_replacedBy} />
					<a href={localize(`/w/${w.replacedBy}`)}><Figure of={sayNumbered(w.replacedBy)} /></a>
				</p>
			{/if}
			<p class="links">
				<a href={localize(`/w/${w.id}`)}><Text of={m.admin_entryPublic} /></a>
				<a href={localize(`/w/${w.id}/history`)}><Text of={m.admin_entryHistory} /></a>
			</p>
		</div>

		{#if data.done === 'applied'}
			<Notice tone="success" text={m.admin_entryApplied} live />
		{:else if data.done === 'pending'}
			<Notice tone="success" text={m.admin_entryPending} live>
				{#if data.suggestion}
					<Button
						label={m.admin_entryOpenSuggestion}
						href={localize(`/suggestions/${data.suggestion}`)}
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
			<Part title={m.admin_waitingTitle} level={3}>
				<p class="hint"><Text of={m.admin_waitingHint} /></p>
				<Rows>
					{#each e.waiting as s (s.id)}
						<li class="waiting">
							<a href={localize(`/suggestions/${s.id}`)}><Figure of={sayNumbered(s.id)} /></a>
							{#if s.by !== null}{@render by(m.admin_acceptedBy, s.by)}{/if}
							<span class="dim"><When at={s.at} /></span>
						</li>
					{/each}
				</Rows>
			</Part>
		{/if}

		<div class="actions">
			<Fold title={m.admin_editTitle} level={3} id="edit-title" open={!!failed('edit')}>
				<!-- The fields go with the version they were read at. -->
				{#key `${w.id} ${e.version}`}
					<EntryForm
						values={edit}
						version={e.version}
						failure={failed('edit')}
						submit={e.needsSecond ? m.admin_fileForSecond : m.admin_save}
						disabled={!fresh}
						labelledby="edit-title"
					/>
				{/key}
			</Fold>

			{#if w.status !== 'ruled' && w.status !== 'rejected'}
				<Fold title={m.admin_ruleTitle} level={3} id="rule-title" open={!!failed('rule')}>
					<Confirm
						id="rule"
						action="?/rule"
						points={[m.admin_pointRule]}
						submit={m.admin_rule}
						hidden={{ version: e.version }}
						disabled={!fresh}
						values={failed('rule')?.values}
						failure={failed('rule')}
					/>
				</Fold>
			{/if}

			<Fold title={m.admin_rejectTitle} level={3} id="reject-title" open={!!failed('reject')}>
				<Confirm
					id="reject"
					action="?/reject"
					points={[m.admin_pointReject, ...(e.needsSecond ? [m.admin_pointRequest] : [])]}
					submit={e.needsSecond ? m.admin_fileForSecond : m.admin_reject}
					tone="danger"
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
			</Fold>

			{#if splittable}
				<a class="split" href={localize(`/w/${w.id}/split`)}><Text of={m.admin_split} /></a>
			{/if}
		</div>
	</div>
</LargeWord>

<style>
	.entry {
		display: grid;
		gap: 2rem;
	}

	p {
		margin: 0;
	}

	.known {
		display: grid;
		gap: 0.375rem;
	}

	.known > p,
	.waiting,
	.by {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
		color: var(--color-dim);
	}

	.by {
		display: inline-flex;
		gap: 0.375rem;
	}

	.known > .links {
		gap: 0.5rem 1.75rem;
		padding-top: 0.5rem;
	}

	a {
		color: var(--color-ink);
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.links a,
	.split {
		color: var(--color-dim);
		font-weight: 550;
	}

	.hint {
		margin-bottom: 1rem;
	}

	.hint,
	.dim {
		color: var(--color-dim);
	}

	.actions {
		display: grid;
		justify-items: start;
	}

	.actions > :global(.fold[open]) {
		width: 100%;
	}

	.split {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	.split:hover,
	.links a:hover {
		color: var(--color-acc);
	}

	/* In columns: what can be done stands side by side, and what is opened under it all. */
	.v .known {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
		font-size: 1.1875rem;
	}

	.v .known > p:not(.down),
	.v .waiting {
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
	}

	.v .known > .links {
		padding: 0;
	}

	.v .waiting {
		font-size: 1.1875rem;
	}

	.down,
	.v .known > .down {
		flex-flow: column nowrap;
		align-items: center;
		gap: 0.375rem;
	}

	.v .hint {
		--down: 14rem;
		font-size: 1.1875rem;
	}

	.v .actions {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem 1.5rem;
	}

	.v .split {
		align-items: flex-start;
		min-width: 1.75rem;
		font-size: 1.1875rem;
	}

	.v :is(.known, .waiting, .hint, .split) :global(.mongol) {
		--leading: 1.3;
	}
</style>
