<script lang="ts">
	// A change to an entry: the form of a suggestion with the entry in it, to be put right.
	import { m } from '#lib/paraglide/messages.js';
	import type { FieldErrors } from '#lib/editorial/errors.ts';
	import type { Posted } from '#lib/editorial/form.ts';
	import WordForm from '#lib/editorial/WordForm.svelte';
	import { seoText } from '#lib/editorial/words.ts';
	import { numbered } from '#lib/people.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Act from '#lib/ui/Act.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const vertical = isVertical();
	const headword = $derived(data.base.cyrillic[0]);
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

<Page
	title={vertical ? { text: data.base.bichig, twin: headword } : headword}
	lead={m.ed_suggestTitle}
	narrow
>
	{#snippet head()}
		<Act label={m.ed_backToEntry} href={localize(`/w/${data.id}`)} />
	{/snippet}

	{#if data.open !== null}
		<Notice tone="info" text={m.ed_yourOpen}>
			<Act label={m.ed_openIt} href={localize(`/suggestions/${data.open}`)} />
		</Notice>
	{:else}
		{#if data.status === 'checked' || data.status === 'verified'}<Notice
				tone="info"
				text={m.ed_confirmedNote}
			/>{/if}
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
</Page>
