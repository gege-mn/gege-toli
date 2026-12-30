<script lang="ts">
	// What a word means, for anyone to add to or put right: a new meaning, or with `?n=` one that is
	// there, which can also be taken out. An editor does it at once, anyone else suggests it.
	import Confirm from '#lib/admin/Confirm.svelte';
	import MeaningForm from '#lib/editorial/MeaningForm.svelte';
	import { seoText } from '#lib/editorial/words.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { numbered } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Fold from '#lib/ui/Fold.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const headword = $derived(data.word.cyrillic[0]);
	const there = $derived(data.before.length > 0);
	const title = $derived(there ? m.entry_changeMeaning : m.entry_addMeaning);
	const failed = $derived(form?.form !== undefined ? form : null);
	const answer = $derived(form?.form === undefined ? form : null);
	/** The versions the forms were made of, which only `stale` brings to what stands now. */
	const version = $derived(answer?.version ?? data.version);
	const outVersion = $derived(
		failed && failed.code !== 'stale' ? failed.values.version : (version ?? '')
	);
</script>

<Seo
	title={`${seoText(title)}: ${headword} ${numbered(data.id)}`}
	description={seoText(m.ed_suggestDescription)}
	bgTitle={title}
	bgDescription={title}
	path={`/w/${data.id}/meaning`}
	index={false}
/>

<Page title={vertical ? { text: data.word.bichig, twin: headword } : headword} lead={title}>
	{#snippet head()}
		<Act label={m.ed_backToEntry} href={localize(`/w/${data.id}`)} />
	{/snippet}

	<div class={['meaning', vertical ? 'v' : 'h']}>
		{#if data.others.length > 0}
			<Notice tone="info" text={m.ed_meaningShared}>
				<p class="others">
					{#each data.others as { id, bichig, cyrillic } (id)}
						<a href={localize(`/w/${id}`)}>
							{#if vertical}<Bichig text={bichig} twin={cyrillic} size="1em" />
							{:else}<span lang="mn-Cyrl">{cyrillic}</span>{/if}
						</a>
					{/each}
				</p>
			</Notice>
		{/if}
		{#if data.open !== null}
			<Notice tone="info" text={m.ed_yourOpen}>
				<Act label={m.ed_openIt} href={localize(`/suggestions/${data.open}`)} />
			</Notice>
		{/if}

		{#if data.closed}
			<Notice tone="warning" text={m.ed_meaningRejected} />
		{:else if data.open === null || data.direct || form}
			{#if data.passkeyHref}
				<Notice tone="info" text={m.ed_passkeyNeeded}>
					<Act label={m.ed_passkeyCheck} href={data.passkeyHref} />
				</Notice>
			{/if}
			{#key `${data.id} ${data.n}`}
				<MeaningForm
					id={data.id}
					n={data.n}
					{version}
					before={data.before}
					start={answer?.values?.senses ?? data.start}
					why={answer?.values?.why}
					errors={answer?.errors}
					repeats={answer?.repeats}
					direct={data.direct}
				/>
				{#if there}
					<Fold title={m.ed_meaningOut} level={2} id="out-title" open={!!failed}>
						<Confirm
							id="out"
							action="?/out&n={data.n}"
							points={[m.ed_meaningOutHint]}
							submit={data.direct ? m.ed_meaningOut : m.ed_send}
							tone="danger"
							hidden={{ version: outVersion }}
							values={failed?.values}
							failure={failed}
						/>
					</Fold>
				{/if}
			{/key}
		{/if}
	</div>
</Page>

<style>
	.meaning {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		min-width: 0;
	}

	.others {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin: 0;
	}

	a {
		color: var(--color-acc);
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-ink);
	}

	.v .others {
		align-items: flex-start;
		font-size: 1.1875rem;
	}
</style>
