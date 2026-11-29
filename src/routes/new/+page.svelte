<script lang="ts">
	import { onMount } from 'svelte';
	import { deserialize } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import type { Proposal } from '#lib/editorial/diff.ts';
	import type { FieldErrors } from '#lib/editorial/errors.ts';
	import type { Posted } from '#lib/editorial/form.ts';
	import PageHead from '#lib/editorial/PageHead.svelte';
	import type { Duplicate } from '#lib/editorial/types.ts';
	import WordForm from '#lib/editorial/WordForm.svelte';
	import { seoText } from '#lib/editorial/words.ts';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import Bichig from '#lib/ui/Bichig.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Card from '#lib/ui/Card.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumbered } from '#lib/ui/format.ts';
	import { letterLength } from '#lib/ui/length.ts';
	import Seo from '#lib/ui/Seo.svelte';
	import StatusBadge from '#lib/ui/StatusBadge.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Result = {
		values?: Posted;
		duplicates?: Duplicate[];
		checked?: boolean;
		errors?: FieldErrors;
	};

	const vertical = isVertical();
	const result = $derived(form as Result | null);
	const values = $derived(result?.values);
	const errors = $derived<FieldErrors>(result?.errors ?? {});

	let js = $state(false);
	onMount(() => (js = true));

	// As typed: the entries that already have this bichig or Cyrillic, asked a moment after the
	// typing stops, and only when what is asked about has changed.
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

<div class={['page', vertical ? 'v' : 'h']}>
	<PageHead title={m.ed_newTitle} lead={m.ed_newLead} />

	{#if duplicates !== null}
		<section class="dups" aria-live="polite" aria-labelledby="dups-title">
			{#if duplicates.length > 0}
				<Card tone="accent" class="dups-card">
					<h2 id="dups-title"><Text of={m.ed_dupTitle} /></h2>
					<p class="hint"><Text of={m.ed_dupText} /></p>
					<ul class="list">
						{#each duplicates as d (d.id)}
							<li>
								<a class="dup" href={localize(`/w/${d.id}`)}>
									<span class="script" style:--length={letterLength(d.bichig)}>
										<Bichig text={d.bichig} twin={d.cyrillic[0]} size="var(--glyph)" />
									</span>
									<span class="said">
										<span class="words" lang="mn-Cyrl">{d.cyrillic.join(', ')}</span>
										<span class="figure number"><Figure of={sayNumbered(d.id)} /></span>
									</span>
								</a>
								<span class="tags">
									<StatusBadge status={d.status} />
									{#each d.same as same (same)}
										<Badge
											label={same === 'bichig' ? m.ed_dupBichig : m.ed_dupCyrillic}
											tone="warn"
										/>
									{/each}
								</span>
								<Button
									label={m.ed_suggestTitle}
									href={localize(`/w/${d.id}/suggest`)}
									size="sm"
									icon="edit"
								/>
							</li>
						{/each}
					</ul>
				</Card>
			{:else}
				<p id="dups-title" class="none"><Text of={m.ed_dupNone} /></p>
			{/if}
		</section>
	{/if}

	<WordForm
		action="?/send"
		base={null}
		start={values?.form ?? data.start}
		evidence={values?.evidence ?? ''}
		comment={values?.comment ?? ''}
		errors={result?.checked ? {} : errors}
		draft
		submit={m.ed_send}
		onchange={changed}
	>
		{#snippet extra()}
			{#if !js}<Button label={m.ed_check} type="submit" formaction="?/check" icon="search" />{/if}
		{/snippet}
	</WordForm>
</div>

<style>
	.page {
		display: flex;
		gap: 1.5rem;
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-size: 1.0625rem;
		font-weight: 600;
	}

	.hint,
	.none {
		color: var(--color-dim);
	}

	.list {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.dup {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
		color: inherit;
		text-decoration: none;
	}

	.dup:hover .words {
		color: var(--color-acc);
	}

	.script {
		display: flex;
		flex: none;
		justify-content: center;
	}

	.script :global(.bichig) {
		max-height: none;
		line-height: 1.15;
		white-space: nowrap;
	}

	.said {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.125rem 0.75rem;
		min-width: 0;
	}

	.number {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.tags {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}

	.h {
		flex-direction: column;
		padding-block: clamp(1rem, 4vh, 2.5rem);
	}

	.h .dups {
		max-width: 46rem;
	}

	/* Rows of one height, the way to suggest at the end of each. */
	.h .list {
		grid-auto-rows: minmax(6rem, 1fr);
		margin-top: 0.25rem;
	}

	.h .list li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0 0.75rem 0.375rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h .script {
		--glyph: clamp(0.8rem, calc(4.5rem / var(--length)), 1.5rem);
		width: 2rem;
	}

	@media (width < 40rem) {
		.h .list li {
			grid-template-columns: minmax(0, 1fr);
			justify-items: start;
		}

		.h .tags,
		.h .list li > :global(.button) {
			margin-left: 2.75rem;
		}
	}

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 2rem;
		height: 100%;
	}

	.v .dups,
	.v :global(.dups-card) {
		height: 100%;
	}

	.v .hint :global(.mongol) {
		max-height: calc(var(--room) - 3rem);
	}

	/* Columns of one width: the word and its Cyrillic, all as long, so that
	   what is under them stands level. */
	.v .list {
		--tall: 14rem;
		grid-auto-columns: 1fr;
		grid-auto-flow: column;
		height: 100%;
	}

	.v .list li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		padding: 0.25rem 1rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v .dup {
		align-items: flex-start;
		gap: 0.5rem;
		height: var(--tall);
	}

	.v .script {
		--glyph: clamp(0.8rem, calc(var(--tall) / var(--length)), 2rem);
	}

	.v .said {
		flex-direction: column;
		align-items: flex-start;
		flex-wrap: nowrap;
		max-height: 100%;
		writing-mode: vertical-lr;
	}

	.v .tags {
		flex-wrap: nowrap;
		align-items: flex-start;
	}

	@media (height < 34rem) {
		.v .list li {
			flex-direction: row;
			align-items: flex-start;
		}

		.v .dup {
			height: calc(var(--room) - 2.5rem);
		}
	}

	.v .none :global(.mongol) {
		max-height: var(--room);
	}

	/* A phone's first screen is what this is for, in large words; the first
	   field starts whole on the next, not cut by the window's edge. */
	@media (width < 40rem) {
		.v > :global(.head) {
			flex: none;
			min-width: calc(100vw - var(--rail) - var(--space));
		}

		.v > :global(.head h1) {
			font-size: 2.25rem;
		}

		.v > :global(.head .about) {
			font-size: 1.25rem;
		}
	}
</style>
