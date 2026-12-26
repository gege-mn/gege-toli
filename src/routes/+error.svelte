<script lang="ts">
	// A page that could not be shown: what happened and a way on. The search field over it is the
	// way on for most, who were looking for a word.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { delocalize, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Gate from '#lib/ui/Gate.svelte';
	import Seo from '#lib/ui/Seo.svelte';

	const text = $derived(
		page.status === 404
			? { seo: m.seoNotFoundTitle, title: m.pageNotFound, hint: m.notFoundHint }
			: page.status === 403
				? { seo: m.seoForbiddenTitle, title: m.pageForbidden, hint: m.forbiddenHint }
				: { seo: m.seoErrorTitle, title: m.pageError, hint: m.errorHint }
	);
	const here = $derived(delocalize(page.url.pathname));
	const signedIn = $derived(Boolean((page.data as { user?: unknown }).user));
</script>

<Seo title={text.seo()} bgTitle={text.title} bgDescription={text.hint} path={here} index={false} />

<Gate title={text.title} lead={text.hint}>
	{#snippet foot()}
		<div class="acts">
			{#if page.status === 403 && !signedIn}
				<Button
					label={m.signIn}
					href={localize(`/signin?redirectTo=${encodeURIComponent(here)}`)}
					variant="primary"
				/>
			{:else if page.status === 403}
				<Button label={m.policyTitle} href={localize('/policy')} />
			{:else if page.status >= 500}
				<Button
					label={m.errorReload}
					href={page.url.pathname + page.url.search}
					variant="primary"
				/>
			{/if}
			<Button label={m.goHome} href={localize('/')} />
		</div>
	{/snippet}
</Gate>

<style>
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
</style>
