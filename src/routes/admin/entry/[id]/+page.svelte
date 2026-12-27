<script lang="ts">
	// What an editor does to an entry without a suggestion. Over it all the entry as it stands, and
	// beside it, on a panel, what is said of the whole of it: that it is right, that it is not (and
	// perhaps which entry replaces it), or that it is two. Under that the form of a suggestion with
	// the entry in it, to be put right at once. Each carries the version looked at. Where another
	// editor has confirmed the entry, nobody but the owner changes it at once: the change is filed
	// as accepted by this editor and waits for a second.
	import Fold from '#lib/ui/Fold.svelte';
	import Confirm from '#lib/admin/Confirm.svelte';
	import PersonName from '#lib/admin/PersonName.svelte';
	import Refusal from '#lib/admin/Refusal.svelte';
	import Rows from '#lib/admin/Rows.svelte';
	import LargeWord from '#lib/editorial/LargeWord.svelte';
	import WordForm from '#lib/editorial/WordForm.svelte';
	import { facts } from '#lib/entry/facts.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayDate, sayNumber, sayNumbered, statusLabel } from '#lib/ui/format.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Panel from '#lib/ui/Panel.svelte';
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
	const edit = $derived(form?.errors ? form : null);
	const failed = (name: 'confirm' | 'reject') => (form?.code && form.form === name ? form : null);
	const confirmable = $derived(w.status !== 'rejected' && !e.mine);
	/** Where a form posts to: an action, with the way back to where the entry was opened from. */
	const post = (action: string) =>
		`?/${action}${data.back ? `&redirectTo=${encodeURIComponent(data.back)}` : ''}`;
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

<LargeWord word={w} level={2} facts={line} wrong={w.status === 'rejected'} compact>
	{#snippet over()}
		<span><Text of={statusLabel(w.status)} /></span>
		<Figure of={sayNumbered(w.id)} />
		<span class={['by', vertical && 'down']}>
			<Text of={m.admin_version} />
			<Figure of={sayNumber(e.version)} />
		</span>
	{/snippet}

	{#snippet aside()}
		<Panel>
			<div class={['whole', vertical && 'v']}>
				{#if confirmable}
					<form method="POST" action={post('confirm')} class="confirm">
						{#if failed('confirm')}
							{@const { code, problems } = failed('confirm')!}
							<Refusal {code} {problems} />
						{/if}
						<input type="hidden" name="version" value={e.version} />
						<p class="hint"><Text of={m.admin_confirmText} /></p>
						<Button label={m.admin_confirm} type="submit" variant="primary" disabled={!fresh} />
					</form>
				{/if}

				<Fold title={m.admin_rejectTitle} level={3} id="reject-title" open={!!failed('reject')}>
					<Confirm
						id="reject"
						action={post('reject')}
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
					<Act label={m.admin_split} href={localize(`/w/${w.id}/split`)} />
				{/if}
			</div>
		</Panel>
	{/snippet}

	<div class={['known', vertical && 'v']}>
		{#each w.reviews ?? [] as review (review.by)}
			<p>
				{@render by(w.status === 'rejected' ? m.admin_rejectedBy : m.admin_confirmedBy, review.by)}
				<Figure of={sayDate(review.date)} />
			</p>
		{/each}
		{#if w.replacedBy !== undefined}
			<p class={['by', vertical && 'down']}>
				<Text of={m.admin_replacedBy} />
				<a href={localize(`/w/${w.replacedBy}`)}><Figure of={sayNumbered(w.replacedBy)} /></a>
			</p>
		{/if}
		<p class="links">
			{#if data.back}<a href={data.back}><Text of={m.review} /></a>{/if}
			<a href={localize(`/w/${w.id}`)}><Text of={m.admin_entryPublic} /></a>
			<a href={localize(`/w/${w.id}/history`)}><Text of={m.admin_entryHistory} /></a>
		</p>
		{#if e.open.length > 0}
			<p class={['by', 'links', vertical && 'down']}>
				<Text of={m.navSuggestions} />
				{#each e.open as n (n)}
					<a href={localize(`/suggestions/${n}`)}><Figure of={sayNumbered(n)} /></a>
				{/each}
			</p>
		{/if}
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

	{#if w.status === 'rejected'}<Notice tone="warning" text={m.ed_rejectedNote} />{/if}
	{#if e.needsSecond}
		<Notice tone="warning" title={m.admin_secondTitle} text={m.admin_secondText} />
	{:else if e.confirmed}
		<Notice tone="info" text={m.admin_secondOwner} />
	{/if}

	{#if e.waiting.length > 0}
		<Part title={m.admin_waitingTitle} level={3} small>
			<p class="hint"><Text of={m.admin_waitingHint} /></p>
			<Rows>
				{#each e.waiting as s (s.id)}
					<li class={['waiting', vertical && 'v']}>
						<a href={localize(`/suggestions/${s.id}`)}><Figure of={sayNumbered(s.id)} /></a>
						{#if s.by !== null}{@render by(m.admin_acceptedBy, s.by)}{/if}
						<span class="dim"><When at={s.at} /></span>
					</li>
				{/each}
			</Rows>
		</Part>
	{/if}
</LargeWord>

<!-- The fields go with the version they were read at, and start again once a change is filed. -->
{#key `${w.id} ${e.version} ${data.suggestion ?? ''}`}
	<WordForm
		base={data.base}
		start={edit?.values.form ?? data.start}
		errors={edit?.errors}
		direct={{
			version: e.version,
			reason: edit?.values.reason ?? '',
			confirm: edit?.values.confirm ?? e.mine,
			locked: !fresh
		}}
		submit={e.needsSecond ? m.admin_fileForSecond : m.admin_save}
		action={post('edit')}
		level={3}
	/>
{/key}

<style>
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
		gap: 0 1.75rem;
	}

	a {
		color: var(--color-ink);
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	.links a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	.hint,
	.dim {
		color: var(--color-dim);
	}

	.whole,
	.confirm {
		display: grid;
		gap: 0.75rem;
	}

	.confirm {
		gap: 1rem;
	}

	/* What else may be said of it stands under a line of its own. */
	.whole:not(.v) > .confirm + :global(.fold) {
		padding-top: 0.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	.v.whole,
	.v .confirm {
		--down: 13rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 1rem;
	}

	.v .confirm {
		flex-wrap: nowrap;
	}

	.v .confirm > :global(.button) {
		align-self: flex-end;
	}

	.v.whole > :global(.fold[open]) {
		width: 100%;
	}

	.v .hint {
		font-size: 1.1875rem;
	}

	.v .hint :global(.mongol) {
		--leading: 1.35;
	}

	.v.known {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
		font-size: 1.1875rem;
	}

	.v.known > p:not(.down),
	.v.waiting {
		align-items: flex-start;
		gap: 0.75rem 1.25rem;
	}

	.v.waiting {
		font-size: 1.1875rem;
	}

	.v .links a {
		align-items: flex-start;
		min-width: 1.75rem;
	}

	.down,
	.v.known > .down {
		flex-flow: column nowrap;
		align-items: center;
		gap: 0.375rem;
	}

	.v:is(.known, .waiting) :global(.mongol) {
		--leading: 1.3;
	}
</style>
