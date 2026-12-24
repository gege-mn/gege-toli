<script lang="ts">
	// The event log, for the few who check it: what makes it a chain, the check, and every event
	// under its number, the newest first.
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical, localize } from '#lib/shell/locale.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import EventList from '#lib/ui/EventList.svelte';
	import { listed } from '#lib/ui/events.ts';
	import Page from '#lib/ui/Page.svelte';
	import Seo from '#lib/ui/Seo.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import type { PageProps } from './$types';
	import Verify from './Verify.svelte';

	let { data }: PageProps = $props();

	const vertical = isVertical();
	const address = (before?: number | null) => (before ? `/log?before=${before}` : '/log');
	const events = $derived(data.events.map((e) => listed(e, data.people, data.entries)));
</script>

<Seo
	title={m.seo_logTitle()}
	description={m.seo_logDescription()}
	bgTitle={m.log_title}
	bgDescription={m.log_lead}
	path={address(data.before)}
	index={!data.before}
/>

<Page title={m.log_title} lead={m.log_lead}>
	{#if !data.before}<Verify head={data.head} bytes={data.bytes} />{/if}

	{#if events.length === 0}<EmptyState title={m.changes_emptyTitle} />{/if}
	<EventList
		{events}
		label={m.log_title}
		level={2}
		numbered
		older={data.next ? localize(address(data.next)) : undefined}
		newest={data.before ? localize(address()) : undefined}
	/>

	{#if data.head.id > 0}
		<form class={[vertical ? 'v' : 'h']} method="GET" action={localize('/log')}>
			<TextField
				label={m.log_number}
				name="event"
				type="number"
				inputmode="numeric"
				min="1"
				max={data.head.id}
				required
				lang="en"
			/>
			<Button label={m.log_go} type="submit" />
		</form>
	{/if}
</Page>

<style>
	form {
		display: flex;
		align-items: flex-end;
		gap: 0.75rem;
	}

	form :global(.field) {
		max-width: 14rem;
	}

	.v {
		align-items: flex-start;
	}
</style>
