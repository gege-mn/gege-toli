<script lang="ts">
	// The review status of an entry, each in a colour and a shape of its own, so
	// it is told apart without the colour too.
	import type { Status } from '#lib/words.ts';
	import Badge from './Badge.svelte';
	import { statusLabel } from './format.ts';
	import type { IconName } from './icons.ts';

	type Props = { status: Status; class?: string };

	let { status, class: className }: Props = $props();

	const LOOK = {
		ruled: { tone: 'ok', look: 'soft' },
		proposed: { tone: 'info', look: 'soft' },
		unreviewed: { tone: 'neutral', look: 'dashed' },
		rejected: { tone: 'danger', look: 'outline' }
	} as const satisfies Record<
		Status,
		{
			tone: 'ok' | 'info' | 'neutral' | 'danger';
			look: 'soft' | 'outline' | 'dashed';
		}
	>;

	const look = $derived(LOOK[status]);
	const icon = $derived<IconName>(status);
</script>

<Badge
	label={statusLabel(status)}
	tone={look.tone}
	look={look.look}
	{icon}
	class={['status', status, className].filter(Boolean).join(' ')}
/>
