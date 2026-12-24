<script lang="ts">
	// A spelling no entry has: what was asked, and a way to suggest it. The search field over the
	// page is there for another.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';

	const missing = $derived(page.status === 404);
	const spelling = $derived(page.params.spelling ?? '');
</script>

<Seo
	title={missing ? m.seoNotFoundTitle() : m.seoErrorTitle()}
	path={`/s/${encodeURIComponent(spelling)}`}
	index={false}
/>

<Page
	title={missing ? m.spelling_noneTitle : m.pageError}
	lead={missing ? m.spelling_noneHint : m.errorHint}
	narrow
>
	{#if missing}
		<p class="asked" lang="mn">{spelling}</p>
		<div><Button label={m.search_noneNew} href={localize('/new')} variant="primary" /></div>
	{/if}
</Page>

<style>
	.asked {
		margin: 0;
		font-size: 1.5rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
</style>
