<script lang="ts">
	// A word the dictionary does not have: the form of a suggestion with nothing in it. While its
	// spellings are typed, the entries that have one of them already are shown under them.
	import { deserialize } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import type { Proposal } from '#lib/editorial/diff.ts';
	import type { FieldErrors } from '#lib/editorial/errors.ts';
	import type { Posted } from '#lib/editorial/form.ts';
	import type { Duplicate } from '#lib/editorial/types.ts';
	import WordForm from '#lib/editorial/WordForm.svelte';
	import { seoText } from '#lib/editorial/words.ts';
	import Row from '#lib/shelf/Row.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Part from '#lib/ui/Part.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Result = {
		values?: Posted;
		duplicates?: Duplicate[];
		checked?: boolean;
		errors?: FieldErrors;
	};

	const result = $derived(form as Result | null);
	const values = $derived(result?.values);

	// Asked a moment after the typing stops, and only when what is asked about has changed.
	let live = $state<Duplicate[] | null>(null);
	const duplicates = $derived(live ?? (looked(result) ? result?.duplicates : null) ?? null);

	// A form sent empty was looked up under nothing, and nothing is found under that.
	function looked(r: Result | null) {
		const form = r?.values?.form;
		return !form || form.bichig !== '' || form.cyrillic.some((c) => c !== '');
	}

	let asked = '';
	let timer: ReturnType<typeof setTimeout> | undefined;

	function changed(p: Proposal) {
		const ask = [p.bichig, ...p.cyrillic].join('\n');
		if (ask === asked) return;
		clearTimeout(timer);
		timer = setTimeout(() => void check(p, ask), 400);
	}

	async function check(p: Proposal, ask: string) {
		asked = ask;
		if (p.bichig === '' && p.cyrillic.length === 0) {
			live = null;
			return;
		}
		const body = new FormData();
		body.set('bichig', p.bichig);
		for (const c of p.cyrillic) body.append('cyrillic', c);
		body.set('kind', p.kind);
		try {
			const res = await fetch('?/check', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const r = deserialize(await res.text());
			if (r.type === 'success' && asked === ask) {
				live = (r.data as Result | undefined)?.duplicates ?? [];
			}
		} catch {
			// The check is a help; the suggestion still goes through without it.
		}
	}
</script>

<Seo
	title={seoText(m.ed_newTitle)}
	description={seoText(m.ed_newDescription)}
	bgTitle={m.ed_newTitle}
	bgDescription={m.ed_newLead}
	path="/new"
	index={false}
/>

<Page title={m.ed_newTitle} lead={m.ed_newLead} narrow>
	<WordForm
		action="?/send"
		base={null}
		start={values?.form ?? data.start}
		evidence={values?.evidence ?? ''}
		comment={values?.comment ?? ''}
		errors={result?.checked ? {} : (result?.errors ?? {})}
		draft
		submit={m.ed_send}
		onchange={changed}
	>
		{#snippet found()}
			<div aria-live="polite">
				{#if duplicates && duplicates.length > 0}
					<Part title={m.ed_dupTitle} small>
						<Row
							words={duplicates.map((d) => ({
								id: d.id,
								bichig: d.bichig,
								caption: d.cyrillic.join('; ')
							}))}
						/>
						<p><Text of={m.ed_dupText} /></p>
					</Part>
				{:else if duplicates}
					<p><Text of={m.ed_dupNone} /></p>
				{/if}
				<noscript>
					<Button label={m.ed_check} type="submit" formaction="?/check" />
				</noscript>
			</div>
		{/snippet}
	</WordForm>
</Page>

<style>
	/* Close under the spelling, and as tall as a line before anything is said, so that most often
	   nothing under it moves. */
	div {
		min-height: 1.5rem;
		margin-top: -0.75rem;
	}

	p {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.5;
	}

	p :global(.mongol) {
		--down: 11rem;
		--leading: 1.4;
		font-size: 1.0625rem;
	}
</style>
