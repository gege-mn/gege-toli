<script lang="ts">
	import type { Role } from '#lib/session.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import { ROLE, ROLE_TONE } from './labels.ts';

	type Props = { role: Role };

	let { role }: Props = $props();
</script>

<Badge label={ROLE[role]} tone={ROLE_TONE[role]} class="role {role}" />
