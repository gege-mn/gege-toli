<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import EntrySummary from '#lib/editorial/EntrySummary.svelte';
	import PageHead from '#lib/editorial/PageHead.svelte';
	import WordForm from '#lib/editorial/WordForm.svelte';
	import { seoText } from '#lib/editorial/words.ts';
	import { numbered } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import type { FieldErrors } from '#lib/editorial/errors.ts';
	import type { Posted } from '#lib/editorial/form.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const values = $derived((form as { values?: Posted } | null)?.values);
	const errors = $derived<FieldErrors>(form?.errors ?? {});
</script>

<Seo
	title={`${seoText(m.ed_suggestTitle)} ${numbered(data.id)}`}
	description={seoText(m.ed_suggestDescription)}
	bgTitle={m.ed_suggestTitle}
	bgDescription={m.ed_suggestLead}
	path={`/w/${data.id}/suggest`}
	index={false}
/>

<div class={['page', vertical ? 'v' : 'h']}>
	<PageHead title={m.ed_suggestTitle} lead={m.ed_suggestLead} />

	<Card as="section" tone="wash" class="now">
		<EntrySummary word={data.base} id={data.id} status={data.status} title={m.ed_entryNow} />
		<Button label={m.ed_backToEntry} href={localize(`/w/${data.id}`)} icon="arrow-left" size="sm" />
	</Card>

	{#if data.open !== null}
		<Notice tone="info" text={m.ed_yourOpen}>
			<Button
				label={m.ed_openIt}
				href={localize(`/suggestions/${data.open}`)}
				variant="primary"
				size="sm"
			/>
		</Notice>
	{:else}
		{#if data.status === 'ruled'}<Notice tone="info" text={m.ed_ruledNote} />{/if}
		{#if data.status === 'rejected'}<Notice tone="warning" text={m.ed_rejectedNote} />{/if}
		<WordForm
			base={data.base}
			start={values?.form ?? data.start}
			evidence={values?.evidence ?? ''}
			comment={values?.comment ?? ''}
			{errors}
			submit={m.ed_send}
		/>
	{/if}
</div>

<style>
	.page {
		display: flex;
		gap: 1.5rem;
	}

	.h {
		flex-direction: column;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h > :global(:is(.now, .notice)) {
		max-width: 46rem;
	}

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2rem;
		height: 100%;
	}

	.v :global(.now) {
		height: 100%;
	}
</style>
