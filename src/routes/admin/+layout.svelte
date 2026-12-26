<script lang="ts">
	// The admin pages under one title: their parts as tabs, the review queue among them since an
	// editor's work starts there, and what an editor must do before any action here: finish the
	// account, and confirm a passkey within 12 hours.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { delocalize, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Page from '#lib/ui/Page.svelte';
	import TabLinks from '#lib/ui/TabLinks.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const PLACES = [
		{ path: '/admin', label: m.admin_navOverview },
		{ path: '/admin/people', label: m.admin_navPeople },
		{ path: '/admin/rollback', label: m.admin_navRollback },
		{ path: '/review', label: m.review }
	];
	const here = $derived(delocalize(page.url.pathname));
	const tabs = $derived(
		PLACES.map(({ path, label }) => ({
			href: localize(path),
			label,
			count: path === '/review' ? data.waiting || undefined : undefined,
			current: path === '/admin' ? here === path : here === path || here.startsWith(path + '/')
		}))
	);
	const gate = $derived(
		!data.viewer.ready
			? {
					title: m.admin_setupTitle,
					text: m.admin_setupText,
					action: m.admin_setupAction,
					href: data.viewer.setupLink
				}
			: !data.viewer.passkeyFresh
				? {
						title: m.admin_passkeyTitle,
						text: m.admin_passkeyText,
						action: m.admin_passkeyAction,
						href: data.viewer.passkeyLink
					}
				: null
	);
</script>

<Page title={m.admin} stacked>
	{#snippet head()}
		<TabLinks label={m.admin_navLabel} {tabs} />
	{/snippet}
	{#if gate}
		<Notice tone="warning" title={gate.title} text={gate.text}>
			<Button label={gate.action} href={gate.href} variant="primary" />
		</Notice>
	{/if}
	{@render children()}
</Page>
