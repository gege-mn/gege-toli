<script lang="ts">
	// The review status of an entry, each in a colour and a shape of its own, so
	// it is told apart without the colour too.
	import { m } from '#lib/paraglide/messages.js';
	import type { Status } from '#lib/words.ts';
	import Badge from './Badge.svelte';
	import type { IconName } from './icons.ts';
	import type { Message } from './words.ts';

	type Props = { status: Status; class?: string };

	let { status, class: className }: Props = $props();

	const LOOK = {
		ruled: { tone: 'ok', look: 'soft', label: m.statusRuled },
		proposed: { tone: 'info', look: 'soft', label: m.statusProposed },
		unreviewed: { tone: 'neutral', look: 'dashed', label: m.statusUnreviewed },
		rejected: { tone: 'danger', look: 'outline', label: m.statusRejected }
	} as const satisfies Record<
		Status,
		{
			tone: 'ok' | 'info' | 'neutral' | 'danger';
			look: 'soft' | 'outline' | 'dashed';
			label: Message;
		}
	>;

	const look = $derived(LOOK[status]);
	const icon = $derived<IconName>(status);
</script>

<Badge
	label={look.label}
	tone={look.tone}
	look={look.look}
	{icon}
	class={['status', status, className].filter(Boolean).join(' ')}
/>
