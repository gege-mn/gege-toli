<script lang="ts">
	import type { Role } from '#lib/session.ts';
	import Badge from '#lib/ui/Badge.svelte';
	import { roleLabel } from '#lib/ui/format.ts';
	import { ROLE_TONE } from '#lib/ui/roles.ts';

	type Props = { role: Role };

	let { role }: Props = $props();
</script>

<Badge label={roleLabel(role)} tone={ROLE_TONE[role]} class="role {role}" />
